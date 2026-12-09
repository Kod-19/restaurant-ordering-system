import hashlib
import hmac
import json
import pytest
from rest_framework.test import APIClient

from orders.models import Order


def sign_payload(body: bytes, secret: str) -> str:
    return hmac.new(secret.encode("utf-8"), body, hashlib.sha512).hexdigest()


@pytest.mark.django_db
def test_paystack_webhook_marks_order_paid_and_is_idempotent(settings):
    settings.PAYSTACK_SECRET_KEY = "sk_test_secret"
    order = Order.objects.create(
        customer_name="Kwame",
        customer_phone="0241234567",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        paystack_reference="MEK-1-testref",
    )

    body = json.dumps(
        {
            "event": "charge.success",
            "data": {
                "reference": "MEK-1-testref",
                "amount": 6500,
                "currency": "GHS",
            },
        }
    ).encode("utf-8")
    sig = sign_payload(body, "sk_test_secret")

    client = APIClient()
    resp1 = client.post(
        "/api/paystack/webhook/",
        data=body,
        content_type="application/json",
        HTTP_X_PAYSTACK_SIGNATURE=sig,
    )
    assert resp1.status_code == 200

    order.refresh_from_db()
    assert order.payment_status == Order.PaymentStatus.PAID
    assert order.status == Order.Status.RECEIVED

    # Simulate status already moved to preparing, then duplicate webhook arrives
    order.status = Order.Status.PREPARING
    order.save(update_fields=["status"])

    resp2 = client.post(
        "/api/paystack/webhook/",
        data=body,
        content_type="application/json",
        HTTP_X_PAYSTACK_SIGNATURE=sig,
    )
    assert resp2.status_code == 200
    order.refresh_from_db()
    assert order.status == Order.Status.PREPARING


@pytest.mark.django_db
def test_paystack_webhook_rejects_invalid_signature(settings):
    settings.PAYSTACK_SECRET_KEY = "sk_test_secret"
    client = APIClient()
    resp = client.post(
        "/api/paystack/webhook/",
        data=b'{"event":"charge.success"}',
        content_type="application/json",
        HTTP_X_PAYSTACK_SIGNATURE="bad-signature",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_paystack_webhook_rejects_amount_mismatch(settings):
    settings.PAYSTACK_SECRET_KEY = "sk_test_secret"
    Order.objects.create(
        customer_name="Kwame",
        customer_phone="0241234567",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        paystack_reference="MEK-2-testref",
    )
    body = json.dumps(
        {
            "event": "charge.success",
            "data": {
                "reference": "MEK-2-testref",
                "amount": 100,
                "currency": "GHS",
            },
        }
    ).encode("utf-8")
    sig = sign_payload(body, "sk_test_secret")

    client = APIClient()
    resp = client.post(
        "/api/paystack/webhook/",
        data=body,
        content_type="application/json",
        HTTP_X_PAYSTACK_SIGNATURE=sig,
    )
    assert resp.status_code == 400
