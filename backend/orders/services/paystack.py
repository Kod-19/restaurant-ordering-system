import hashlib
import hmac
import re
import httpx
from django.conf import settings


PAYSTACK_INITIALIZE_URL = "https://api.paystack.co/transaction/initialize"


def _placeholder_email(phone: str) -> str:
    digits = re.sub(r"[^0-9]", "", phone) or "customer"
    return f"{digits}@orders.mamaesis.demo"


def initialize_transaction(order) -> str | None:
    """
    Initialize a Paystack transaction and return authorization_url.
    Returns None if PAYSTACK_SECRET_KEY is not configured (local demo fallback).
    """
    secret_key = getattr(settings, "PAYSTACK_SECRET_KEY", "")
    if not secret_key:
        return None

    callback_url = f"{settings.FRONTEND_URL.rstrip('/')}/order/{order.public_token}"
    payload = {
        "amount": order.total_pesewas,
        "currency": "GHS",
        "email": _placeholder_email(order.customer_phone),
        "reference": order.paystack_reference,
        "callback_url": callback_url,
        "channels": ["mobile_money", "card"],
        "metadata": {
            "order_id": order.pk,
            "public_token": order.public_token,
            "order_type": order.order_type,
        },
    }
    headers = {
        "Authorization": f"Bearer {secret_key}",
        "Content-Type": "application/json",
    }

    with httpx.Client(timeout=15.0) as client:
        response = client.post(PAYSTACK_INITIALIZE_URL, json=payload, headers=headers)
        response.raise_for_status()
        data = response.json()

    return data["data"]["authorization_url"]


def verify_paystack_signature(raw_body: bytes, signature: str) -> bool:
    """Verify x-paystack-signature using HMAC SHA-512 and constant-time compare."""
    secret_key = getattr(settings, "PAYSTACK_SECRET_KEY", "")
    if not secret_key or not signature:
        return False

    computed = hmac.new(
        secret_key.encode("utf-8"),
        raw_body,
        hashlib.sha512,
    ).hexdigest()
    return hmac.compare_digest(computed, signature)
