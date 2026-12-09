from django.contrib import admin
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("menu_item", "name_snapshot", "unit_price_pesewas", "quantity", "note")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "customer_name",
        "customer_phone",
        "order_type",
        "total_pesewas",
        "status",
        "payment_status",
        "created_at",
    )
    list_filter = ("status", "payment_status", "order_type")
    search_fields = ("customer_name", "customer_phone", "paystack_reference", "public_token")
    readonly_fields = ("public_token", "created_at")
    inlines = [OrderItemInline]
