import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from core.models import RestaurantSettings
from menu.models import Category, MenuItem
from orders.models import Order, OrderItem, OrderStatusHistory


@pytest.fixture
def admin_client(db):
    User.objects.create_user(
        username="owner", password="secret123", is_staff=True, is_superuser=True
    )
    client = APIClient()
    token_resp = client.post(
        "/api/auth/token/",
        {"username": "owner", "password": "secret123"},
        format="json",
    )
    assert token_resp.status_code == 200
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token_resp.data['access']}")
    return client


@pytest.mark.django_db
def test_admin_endpoints_require_staff_auth():
    anon = APIClient()
    assert anon.get("/api/admin/orders/").status_code == 401
    assert anon.get("/api/admin/sales/summary/").status_code == 401
    assert anon.get("/api/admin/menu-items/").status_code == 401

    User.objects.create_user(username="customer", password="secret123", is_staff=False)
    regular = APIClient()
    token = regular.post(
        "/api/auth/token/",
        {"username": "customer", "password": "secret123"},
        format="json",
    ).data["access"]
    regular.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    assert regular.get("/api/admin/orders/").status_code == 403


@pytest.mark.django_db
def test_admin_orders_board_and_status_update(admin_client):
    active_order = Order.objects.create(
        customer_name="Kwame",
        customer_phone="0241234567",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        status=Order.Status.RECEIVED,
        payment_status=Order.PaymentStatus.PAID,
    )
    Order.objects.create(
        customer_name="Unpaid User",
        customer_phone="0240000000",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        status=Order.Status.PENDING_PAYMENT,
        payment_status=Order.PaymentStatus.UNPAID,
    )

    resp = admin_client.get("/api/admin/orders/?active=true")
    assert resp.status_code == 200
    assert len(resp.data) == 1
    assert resp.data[0]["id"] == active_order.id

    patch_resp = admin_client.patch(
        f"/api/admin/orders/{active_order.id}/",
        {"status": Order.Status.PREPARING},
        format="json",
    )
    assert patch_resp.status_code == 200
    assert patch_resp.data["status"] == Order.Status.PREPARING
    assert patch_resp.data["status_history"][-1]["status"] == Order.Status.PREPARING
    assert OrderStatusHistory.objects.filter(
        order=active_order,
        status=Order.Status.PREPARING,
    ).exists()


@pytest.mark.django_db
def test_admin_order_history_filters_pagination_export_and_metrics(admin_client):
    first = Order.objects.create(
        customer_name="Ama Mensah",
        customer_phone="0241111111",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        status=Order.Status.COMPLETED,
        payment_status=Order.PaymentStatus.PAID,
        paystack_reference="MEK-FIRST",
    )
    second = Order.objects.create(
        customer_name="Kwame Mensah",
        customer_phone="0242222222",
        order_type=Order.OrderType.DELIVERY,
        subtotal_pesewas=8500,
        total_pesewas=10500,
        status=Order.Status.PENDING_PAYMENT,
        payment_status=Order.PaymentStatus.PAID,
        paystack_reference="MEK-SECOND",
    )
    OrderItem.objects.create(
        order=first,
        name_snapshot="Jollof",
        unit_price_pesewas=6500,
        quantity=1,
    )
    OrderItem.objects.create(
        order=second,
        name_snapshot="Jollof",
        unit_price_pesewas=8500,
        quantity=1,
    )

    history_resp = admin_client.get(
        "/api/admin/orders/?page=1&page_size=1&search=Ama&ordering=-created_at"
    )
    assert history_resp.status_code == 200
    assert history_resp.data["count"] == 1
    assert history_resp.data["results"][0]["id"] == first.id

    attention_resp = admin_client.get(
        "/api/admin/orders/?page=1&reconciliation=needs_attention"
    )
    assert attention_resp.status_code == 200
    assert [item["id"] for item in attention_resp.data["results"]] == [second.id]

    export_resp = admin_client.get(
        "/api/admin/orders/export/?search=Kwame&status=pending_payment"
    )
    assert export_resp.status_code == 200
    assert export_resp["Content-Type"] == "text/csv"
    assert "Kwame Mensah" in export_resp.content.decode("utf-8")

    metrics_resp = admin_client.get(
        "/api/admin/orders/customer-metrics/?phone=0241111111"
    )
    assert metrics_resp.status_code == 200
    assert metrics_resp.data["order_count"] == 1
    assert metrics_resp.data["paid_order_count"] == 1
    assert metrics_resp.data["total_spent_pesewas"] == 6500
    assert metrics_resp.data["favorite_item"] == "Jollof"


@pytest.mark.django_db
def test_admin_menu_item_crud_and_settings(admin_client):
    cat = Category.objects.create(name="Rice", sort_order=1)
    create_resp = admin_client.post(
        "/api/admin/menu-items/",
        {
            "category": cat.id,
            "name": "Banku & Tilapia",
            "description": "Fresh tilapia",
            "price_pesewas": 8500,
            "is_available": True,
            "is_popular": True,
        },
        format="json",
    )
    assert create_resp.status_code == 201
    item_id = create_resp.data["id"]

    toggle_resp = admin_client.patch(
        f"/api/admin/menu-items/{item_id}/",
        {"is_available": False},
        format="json",
    )
    assert toggle_resp.status_code == 200
    assert toggle_resp.data["is_available"] is False
    assert toggle_resp.data["is_popular"] is True

    RestaurantSettings.objects.create(name="Mama Esi's Kitchen", is_open=True)
    settings_resp = admin_client.patch(
        "/api/admin/settings/",
        {"is_open": False, "delivery_fee_pesewas": 2500},
        format="json",
    )
    assert settings_resp.status_code == 200
    assert settings_resp.data["is_open"] is False
    assert settings_resp.data["delivery_fee_pesewas"] == 2500


@pytest.mark.django_db
def test_admin_sales_summary(admin_client):
    item = MenuItem.objects.create(name="Jollof", price_pesewas=6500)
    paid_order = Order.objects.create(
        customer_name="Ama",
        customer_phone="0241111111",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=13000,
        total_pesewas=13000,
        status=Order.Status.COMPLETED,
        payment_status=Order.PaymentStatus.PAID,
    )
    OrderItem.objects.create(
        order=paid_order,
        menu_item=item,
        name_snapshot="Jollof",
        unit_price_pesewas=6500,
        quantity=2,
    )
    # Unpaid order should not count toward revenue
    Order.objects.create(
        customer_name="Unpaid",
        customer_phone="0242222222",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        status=Order.Status.PENDING_PAYMENT,
        payment_status=Order.PaymentStatus.UNPAID,
    )

    resp = admin_client.get("/api/admin/sales/summary/")
    assert resp.status_code == 200
    assert resp.data["today"]["orders_count"] == 1
    assert resp.data["today"]["revenue_pesewas"] == 13000
    assert resp.data["top_items"][0]["name"] == "Jollof"
    assert resp.data["top_items"][0]["quantity_sold"] == 2


@pytest.mark.django_db
def test_admin_customers_list_and_search(admin_client):
    Order.objects.create(
        customer_name="Kwame Mensah",
        customer_phone="0241111111",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=6500,
        total_pesewas=6500,
        status=Order.Status.COMPLETED,
        payment_status=Order.PaymentStatus.PAID,
    )
    latest_kwame = Order.objects.create(
        customer_name="Kwame M.",
        customer_phone="0241111111",
        order_type=Order.OrderType.DELIVERY,
        delivery_address="Osu",
        subtotal_pesewas=8500,
        total_pesewas=8500,
        status=Order.Status.PENDING_PAYMENT,
        payment_status=Order.PaymentStatus.UNPAID,
    )
    Order.objects.create(
        customer_name="Ama Boateng",
        customer_phone="0242222222",
        order_type=Order.OrderType.PICKUP,
        subtotal_pesewas=5500,
        total_pesewas=5500,
        status=Order.Status.RECEIVED,
        payment_status=Order.PaymentStatus.PAID,
    )

    resp = admin_client.get("/api/admin/customers/")
    assert resp.status_code == 200
    assert resp.data["count"] == 2
    assert resp.data["repeat_count"] == 1

    kwame = next(c for c in resp.data["customers"] if c["customer_phone"] == "0241111111")
    assert kwame["customer_name"] == "Kwame M."
    assert kwame["orders_count"] == 2
    assert kwame["paid_orders_count"] == 1
    assert kwame["total_spent_pesewas"] == 6500
    assert kwame["last_order_id"] == latest_kwame.id

    filtered = admin_client.get("/api/admin/customers/?q=Ama")
    assert filtered.status_code == 200
    assert filtered.data["count"] == 1
    assert filtered.data["customers"][0]["customer_phone"] == "0242222222"
