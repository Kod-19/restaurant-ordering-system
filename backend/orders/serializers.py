import re
from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusHistory

PHONE_RE = re.compile(r"^\+?[0-9\s\-]{7,20}$")


class OrderItemInputSerializer(serializers.Serializer):
    id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=50)
    note = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")


class OrderCreateSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=120)
    customer_phone = serializers.CharField(max_length=20)
    order_type = serializers.ChoiceField(choices=Order.OrderType.choices)
    delivery_address = serializers.CharField(required=False, allow_blank=True, default="")
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    items = OrderItemInputSerializer(many=True, allow_empty=False)

    def validate_customer_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Customer name is required.")
        return cleaned

    def validate_customer_phone(self, value):
        cleaned = value.strip()
        if not PHONE_RE.match(cleaned):
            raise serializers.ValidationError("Enter a valid phone number.")
        return cleaned

    def validate(self, attrs):
        if attrs["order_type"] == Order.OrderType.DELIVERY:
            if not attrs.get("delivery_address", "").strip():
                raise serializers.ValidationError(
                    {"delivery_address": "Delivery address is required for delivery orders."}
                )
        return attrs


class PublicOrderItemSerializer(serializers.ModelSerializer):
    menu_item_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = OrderItem
        fields = (
            "menu_item_id",
            "name_snapshot",
            "unit_price_pesewas",
            "quantity",
            "note",
        )


class PublicOrderSerializer(serializers.ModelSerializer):
    items = PublicOrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "public_token",
            "customer_name",
            "order_type",
            "delivery_address",
            "delivery_fee_pesewas",
            "subtotal_pesewas",
            "total_pesewas",
            "status",
            "payment_status",
            "notes",
            "created_at",
            "items",
        )


class AdminOrderSerializer(serializers.ModelSerializer):
    items = PublicOrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "public_token",
            "customer_name",
            "customer_phone",
            "order_type",
            "delivery_address",
            "delivery_fee_pesewas",
            "subtotal_pesewas",
            "total_pesewas",
            "status",
            "payment_status",
            "paystack_reference",
            "notes",
            "created_at",
            "items",
        )


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by = serializers.CharField(source="changed_by.username", read_only=True)

    class Meta:
        model = OrderStatusHistory
        fields = ("status", "changed_by", "created_at")


class AdminOrderDetailSerializer(AdminOrderSerializer):
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)

    class Meta(AdminOrderSerializer.Meta):
        fields = AdminOrderSerializer.Meta.fields + ("status_history",)


class AdminOrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ("status",)
