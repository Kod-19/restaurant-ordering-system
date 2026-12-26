import csv
from datetime import date
from datetime import timedelta
from io import StringIO
import json
import secrets
from django.core.paginator import EmptyPage, Paginator
from django.db import transaction
from django.db.models import Count, F, Max, Q, Sum
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.exceptions import ParseError, ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import RestaurantSettings
from core.throttles import OrderCreateThrottle
from .models import Order, OrderItem, OrderStatusHistory
from .serializers import (
    AdminOrderDetailSerializer,
    AdminOrderSerializer,
    AdminOrderStatusSerializer,
    OrderCreateSerializer,
    PublicOrderSerializer,
)
from .services.paystack import initialize_transaction, verify_paystack_signature
from .services.pricing import calculate_order_pricing


ACTIVE_STATUSES = [
    Order.Status.RECEIVED,
    Order.Status.PREPARING,
    Order.Status.READY,
    Order.Status.OUT_FOR_DELIVERY,
]


def _parse_date(value, field_name):
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ParseError({field_name: "Use YYYY-MM-DD."}) from exc


def _build_admin_order_queryset(request):
    queryset = Order.objects.prefetch_related("items").all()
    search = request.query_params.get("search", "").strip()
    status_filter = request.query_params.get("status")
    payment_status = request.query_params.get("payment_status")
    order_type = request.query_params.get("order_type")
    reconciliation = request.query_params.get("reconciliation")
    date_from = _parse_date(request.query_params.get("date_from"), "date_from")
    date_to = _parse_date(request.query_params.get("date_to"), "date_to")

    if date_from and date_to and date_from > date_to:
        raise ParseError({"date_from": "date_from cannot be after date_to."})

    if search:
        queryset = queryset.filter(
            Q(id__icontains=search)
            | Q(customer_name__icontains=search)
            | Q(customer_phone__icontains=search)
            | Q(paystack_reference__icontains=search)
        )
    if status_filter:
        queryset = queryset.filter(status=status_filter)
    if payment_status:
        queryset = queryset.filter(payment_status=payment_status)
    if order_type:
        queryset = queryset.filter(order_type=order_type)
    if date_from:
        queryset = queryset.filter(created_at__date__gte=date_from)
    if date_to:
        queryset = queryset.filter(created_at__date__lte=date_to)

    if reconciliation == "needs_attention":
        queryset = queryset.filter(
            Q(
                payment_status=Order.PaymentStatus.PAID,
                status=Order.Status.PENDING_PAYMENT,
            )
            | Q(
                payment_status__in=[
                    Order.PaymentStatus.UNPAID,
                    Order.PaymentStatus.FAILED,
                ],
                status__in=ACTIVE_STATUSES,
            )
        )

    ordering = request.query_params.get("ordering", "-created_at")
    allowed_ordering = {
        "created_at",
        "-created_at",
        "total_pesewas",
        "-total_pesewas",
        "id",
        "-id",
    }
    if ordering not in allowed_ordering:
        raise ParseError({"ordering": "Unsupported ordering value."})

    return queryset.order_by(ordering)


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
            OrderStatusHistory.objects.create(
                order=order,
                status=order.status,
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
                previous_status = order.status
                order.payment_status = Order.PaymentStatus.PAID
                if order.status == Order.Status.PENDING_PAYMENT:
                    order.status = Order.Status.RECEIVED
                order.save(update_fields=["payment_status", "status"])
                if previous_status != order.status:
                    OrderStatusHistory.objects.create(
                        order=order,
                        status=order.status,
                    )

        return HttpResponse(status=200)


class AdminOrderListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Order.objects.prefetch_related("items").all()
        active = request.query_params.get("active")

        if active == "true":
            qs = qs.filter(status__in=ACTIVE_STATUSES)
            return Response(AdminOrderSerializer(qs[:100], many=True).data)

        qs = _build_admin_order_queryset(request)
        page = request.query_params.get("page")
        if page is None:
            return Response(AdminOrderSerializer(qs[:100], many=True).data)

        try:
            page_number = int(page)
            page_size = int(request.query_params.get("page_size", "25"))
        except ValueError as exc:
            raise ParseError({"page": "Page values must be integers."}) from exc

        if page_number < 1 or page_size < 1 or page_size > 100:
            raise ParseError({"page_size": "Use a page size from 1 to 100."})

        paginator = Paginator(qs, page_size)
        try:
            page_obj = paginator.page(page_number)
        except EmptyPage as exc:
            raise ParseError({"page": "Page does not exist."}) from exc

        return Response(
            {
                "count": paginator.count,
                "page": page_number,
                "page_size": page_size,
                "total_pages": paginator.num_pages,
                "results": AdminOrderSerializer(page_obj.object_list, many=True).data,
            }
        )


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        order = get_object_or_404(Order.objects.prefetch_related("items"), pk=pk)
        return Response(AdminOrderDetailSerializer(order).data)

    def patch(self, request, pk):
        order = get_object_or_404(Order.objects.prefetch_related("items"), pk=pk)
        previous_status = order.status
        serializer = AdminOrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        if previous_status != order.status:
            OrderStatusHistory.objects.create(
                order=order,
                status=order.status,
                changed_by=request.user,
            )
        return Response(AdminOrderDetailSerializer(order).data)


class AdminOrderExportView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        queryset = _build_admin_order_queryset(request)
        output = StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "Order",
                "Created",
                "Customer",
                "Phone",
                "Type",
                "Status",
                "Payment",
                "Total (pesewas)",
                "Reference",
                "Address",
                "Notes",
            ]
        )
        for order in queryset:
            writer.writerow(
                [
                    order.id,
                    order.created_at.isoformat(),
                    order.customer_name,
                    order.customer_phone,
                    order.order_type,
                    order.status,
                    order.payment_status,
                    order.total_pesewas,
                    order.paystack_reference or "",
                    order.delivery_address,
                    order.notes,
                ]
            )

        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="order-history.csv"'
        return response


class AdminCustomerMetricsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        phone = request.query_params.get("phone", "").strip()
        if not phone:
            raise ParseError({"phone": "Phone number is required."})

        orders = Order.objects.filter(customer_phone=phone)
        paid_orders = orders.filter(payment_status=Order.PaymentStatus.PAID)
        aggregate = paid_orders.aggregate(
            total_spent_pesewas=Sum("total_pesewas"),
            paid_order_count=Count("id"),
        )
        item_totals = (
            OrderItem.objects.filter(order__customer_phone=phone)
            .values("name_snapshot")
            .annotate(quantity=Sum("quantity"))
            .order_by("-quantity", "name_snapshot")
            .first()
        )
        last_order = orders.order_by("-created_at").first()

        return Response(
            {
                "phone": phone,
                "order_count": orders.count(),
                "paid_order_count": aggregate["paid_order_count"],
                "total_spent_pesewas": aggregate["total_spent_pesewas"] or 0,
                "last_order_at": last_order.created_at if last_order else None,
                "favorite_item": item_totals["name_snapshot"] if item_totals else None,
                "favorite_item_quantity": item_totals["quantity"] if item_totals else 0,
                "recent_orders": [
                    {
                        "id": order.id,
                        "created_at": order.created_at,
                        "status": order.status,
                        "payment_status": order.payment_status,
                        "total_pesewas": order.total_pesewas,
                    }
                    for order in orders.prefetch_related("items")[:5]
                ],
            }
        )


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


class AdminCustomerListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        query = request.query_params.get("q", "").strip()
        orders = Order.objects.all()
        if query:
            orders = orders.filter(
                Q(customer_name__icontains=query) | Q(customer_phone__icontains=query)
            )

        grouped = (
            orders.values("customer_phone")
            .annotate(
                orders_count=Count("id"),
                paid_orders_count=Count(
                    "id", filter=Q(payment_status=Order.PaymentStatus.PAID)
                ),
                total_spent_pesewas=Sum(
                    "total_pesewas", filter=Q(payment_status=Order.PaymentStatus.PAID)
                ),
                last_order_at=Max("created_at"),
                last_order_id=Max("id"),
            )
            .order_by("-last_order_at")[:200]
        )

        last_ids = [row["last_order_id"] for row in grouped if row["last_order_id"]]
        latest_orders = Order.objects.in_bulk(last_ids)

        customers = []
        for row in grouped:
            latest = latest_orders.get(row["last_order_id"])
            customers.append(
                {
                    "customer_phone": row["customer_phone"],
                    "customer_name": latest.customer_name if latest else "",
                    "orders_count": row["orders_count"],
                    "paid_orders_count": row["paid_orders_count"],
                    "total_spent_pesewas": row["total_spent_pesewas"] or 0,
                    "last_order_at": row["last_order_at"],
                    "last_order_id": row["last_order_id"],
                }
            )

        repeat_count = sum(1 for c in customers if c["orders_count"] > 1)
        return Response(
            {
                "count": len(customers),
                "repeat_count": repeat_count,
                "customers": customers,
            }
        )
