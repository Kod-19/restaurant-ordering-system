import secrets
from django.contrib.auth.models import User
from django.db import models


def new_token():
    return secrets.token_urlsafe(16)


class Order(models.Model):
    class OrderType(models.TextChoices):
        DELIVERY = "delivery"
        PICKUP = "pickup"

    class Status(models.TextChoices):
        PENDING_PAYMENT = "pending_payment"
        RECEIVED = "received"
        PREPARING = "preparing"
        READY = "ready"
        OUT_FOR_DELIVERY = "out_for_delivery"
        COMPLETED = "completed"
        CANCELLED = "cancelled"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid"
        PAID = "paid"
        FAILED = "failed"

    public_token = models.CharField(
        max_length=40, unique=True, default=new_token, editable=False
    )
    customer_name = models.CharField(max_length=120)
    customer_phone = models.CharField(max_length=20)
    order_type = models.CharField(max_length=10, choices=OrderType.choices)
    delivery_address = models.TextField(blank=True)
    delivery_fee_pesewas = models.PositiveIntegerField(default=0)
    subtotal_pesewas = models.PositiveIntegerField()
    total_pesewas = models.PositiveIntegerField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING_PAYMENT
    )
    payment_status = models.CharField(
        max_length=10, choices=PaymentStatus.choices, default=PaymentStatus.UNPAID
    )
    paystack_reference = models.CharField(
        max_length=80, unique=True, null=True, blank=True
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"Order #{self.pk} ({self.customer_name})"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    menu_item = models.ForeignKey(
        "menu.MenuItem", null=True, on_delete=models.SET_NULL
    )
    name_snapshot = models.CharField(max_length=120)
    unit_price_pesewas = models.PositiveIntegerField()
    quantity = models.PositiveIntegerField()
    note = models.CharField(max_length=200, blank=True)

    def __str__(self):
        return f"{self.quantity}x {self.name_snapshot}"


class OrderStatusHistory(models.Model):
    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name="status_history"
    )
    status = models.CharField(max_length=20, choices=Order.Status.choices)
    changed_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Order #{self.order_id}: {self.status}"
