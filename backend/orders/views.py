from datetime import timedelta
import json
import secrets
from django.db import transaction
from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import RestaurantSettings
from core.throttles import OrderCreateThrottle
from .models import Order, OrderItem
from .serializers import (
    AdminOrderSerializer,
    AdminOrderStatusSerializer,
    OrderCreateSerializer,
    PublicOrderSerializer,
)
from .services.paystack import initialize_transaction, verify_paystack_signature
from .services.pricing import calculate_order_pricing


class OrderCreateView(APIView):
    throttle_classes = [OrderCreateThrottle]

    def post(self, request):
        settings_obj = RestaurantSettings.objects.first()
        if settings_obj is not None and not settings_obj.is_open:
            raise ValidationError(
                {"detail": "The restaurant is currently closed for orders."}
            )

        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        pricing = calculate_order_pricing(data["items"], data["order_type"])

        with transaction.atomic():
            order = Order.objects.create(
                customer_name=data["customer_name"],
                customer_phone=data["customer_phone"],
                order_type=data["order_type"],
                delivery_address=data["delivery_address"].strip(),
                delivery_fee_pesewas=pricing.delivery_fee_pesewas,
                subtotal_pesewas=pricing.subtotal_pesewas,
                total_pesewas=pricing.total_pesewas,
                notes=data["notes"].strip(),
            )
            order.paystack_reference = f"MEK-{order.pk}-{secrets.token_hex(4)}"
            order.save(update_fields=["paystack_reference"])

            OrderItem.objects.bulk_create(
                [
                    OrderItem(
                        order=order,
                        menu_item=line.menu_item,
                        name_snapshot=line.menu_item.name,
                        unit_price_pesewas=line.menu_item.price_pesewas,
                        quantity=line.quantity,
                        note=line.note,
                    )
                    for line in pricing.lines
                ]
            )

        authorization_url = initialize_transaction(order)
        response_data = PublicOrderSerializer(order).data
        response_data["authorization_url"] = authorization_url

        return Response(response_data, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    def get(self, request, public_token):
        order = get_object_or_404(
            Order.objects.prefetch_related("items"),
            public_token=public_token,
        )
        return Response(PublicOrderSerializer(order).data)


@method_decorator(csrf_exempt, name="dispatch")
class PaystackWebhookView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        signature = request.headers.get("x-paystack-signature", "")
        if not verify_paystack_signature(request.body, signature):
            return HttpResponse(status=400)

        try:
            payload = json.loads(request.body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return HttpResponse(status=400)

        if payload.get("event") != "charge.success":
            return HttpResponse(status=200)

        data = payload.get("data") or {}
        reference = data.get("reference")
        amount = data.get("amount")
        currency = data.get("currency")

        if not reference or currency != "GHS":
            return HttpResponse(status=200)

        with transaction.atomic():
            order = (
                Order.objects.select_for_update()
                .filter(paystack_reference=reference)
                .first()
            )
            if order is None:
                return HttpResponse(status=200)

            if amount != order.total_pesewas:
                return HttpResponse(status=400)

            if order.payment_status != Order.PaymentStatus.PAID:
                order.payment_status = Order.PaymentStatus.PAID
                if order.status == Order.Status.PENDING_PAYMENT:
                    order.status = Order.Status.RECEIVED
                order.save(update_fields=["payment_status", "status"])

        return HttpResponse(status=200)


class AdminOrderListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Order.objects.prefetch_related("items").all()
        active = request.query_params.get("active")
        status_filter = request.query_params.get("status")

        if active == "true":
            qs = qs.filter(
                status__in=[
                    Order.Status.RECEIVED,
                    Order.Status.PREPARING,
                    Order.Status.READY,
                    Order.Status.OUT_FOR_DELIVERY,
                ]
            )
        elif status_filter:
            qs = qs.filter(status=status_filter)

        return Response(AdminOrderSerializer(qs[:100], many=True).data)


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        order = get_object_or_404(Order.objects.prefetch_related("items"), pk=pk)
        return Response(AdminOrderSerializer(order).data)

    def patch(self, request, pk):
        order = get_object_or_404(Order.objects.prefetch_related("items"), pk=pk)
        serializer = AdminOrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(AdminOrderSerializer(order).data)


class AdminSalesSummaryView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        today = timezone.localdate()
        seven_days_ago = today - timedelta(days=6)

        paid_orders = Order.objects.filter(payment_status=Order.PaymentStatus.PAID)

        today_agg = paid_orders.filter(created_at__date=today).aggregate(
            orders_count=Count("id"),
            revenue_pesewas=Sum("total_pesewas"),
        )

        daily_qs = (
            paid_orders.filter(created_at__date__gte=seven_days_ago)
            .annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(
                orders_count=Count("id"),
                revenue_pesewas=Sum("total_pesewas"),
            )
            .order_by("-date")
        )

        top_items_qs = (
            OrderItem.objects.filter(
                order__payment_status=Order.PaymentStatus.PAID,
                order__created_at__date__gte=seven_days_ago,
            )
            .values("name_snapshot")
            .annotate(
                quantity_sold=Sum("quantity"),
                revenue_pesewas=Sum(F("unit_price_pesewas") * F("quantity")),
            )
            .order_by("-quantity_sold")[:5]
        )

        return Response(
            {
                "today": {
                    "date": str(today),
                    "orders_count": today_agg["orders_count"] or 0,
                    "revenue_pesewas": today_agg["revenue_pesewas"] or 0,
                },
                "daily": [
                    {
                        "date": str(row["date"]),
                        "orders_count": row["orders_count"],
                        "revenue_pesewas": row["revenue_pesewas"] or 0,
                    }
                    for row in daily_qs
                ],
                "top_items": [
                    {
                        "name": row["name_snapshot"],
                        "quantity_sold": row["quantity_sold"] or 0,
                        "revenue_pesewas": row["revenue_pesewas"] or 0,
                    }
                    for row in top_items_qs
                ],
            }
        )
