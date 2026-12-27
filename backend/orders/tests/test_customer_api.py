import pytest
from rest_framework.test import APIClient

from core.models import RestaurantSettings
from menu.models import Category, MenuItem
from orders.models import Order


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def seed_data(db, settings):
    settings.PAYSTACK_SECRET_KEY = ""
    restaurant_settings = RestaurantSettings.objects.create(
        name="Mama Esi's Kitchen",
        phone="+233200000000",
        whatsapp_number="233200000000",
        delivery_fee_pesewas=2000,
        is_open=True,
    )
    rice = Category.objects.create(name="Rice Dishes", sort_order=1)
    jollof = MenuItem.objects.create(
        category=rice,
        name="Jollof Rice & Chicken",
        price_pesewas=6500,
        is_available=True,
        is_popular=True,
        sort_order=1,
    )
    sold_out = MenuItem.objects.create(
        category=rice,
        name="Waakye Special",
        price_pesewas=5500,
        is_available=False,
        sort_order=2,
    )
    return {"settings": restaurant_settings, "jollof": jollof, "sold_out": sold_out}


@pytest.mark.django_db
def test_public_menu_keeps_sold_out_items(api_client, seed_data):
    response = api_client.get("/api/menu/")
    assert response.status_code == 200
    assert len(response.data) == 1
    items = response.data[0]["items"]
    assert len(items) == 2
    assert items[0]["name"] == "Jollof Rice & Chicken"
    assert items[0]["is_available"] is True
    assert items[0]["is_popular"] is True
    assert items[1]["name"] == "Waakye Special"
    assert items[1]["is_available"] is False


@pytest.mark.django_db
def test_public_settings(api_client, seed_data):
    response = api_client.get("/api/settings/")
    assert response.status_code == 200
    assert response.data["name"] == "Mama Esi's Kitchen"
    assert response.data["delivery_fee_pesewas"] == 2000
    assert response.data["is_open"] is True


@pytest.mark.django_db
def test_create_delivery_order_computes_server_pricing(api_client, seed_data):
    jollof = seed_data["jollof"]
    payload = {
        "customer_name": "Kwame Mensah",
        "customer_phone": "+233241234567",
        "order_type": "delivery",
        "delivery_address": "14 Oxford Street, Osu",
        "total_pesewas": 1,  # malicious client override must be ignored
        "items": [{"id": jollof.id, "quantity": 2, "note": "No pepper"}],
    }
    response = api_client.post("/api/orders/", payload, format="json")
    assert response.status_code == 201
    assert response.data["subtotal_pesewas"] == 13000
    assert response.data["delivery_fee_pesewas"] == 2000
    assert response.data["total_pesewas"] == 15000
    assert response.data["status"] == Order.Status.PENDING_PAYMENT
    assert response.data["payment_status"] == Order.PaymentStatus.UNPAID
    assert "paystack_reference" not in response.data
    assert "customer_phone" not in response.data

    order = Order.objects.get(public_token=response.data["public_token"])
    assert order.paystack_reference is not None
    assert order.items.count() == 1
    assert order.items.first().unit_price_pesewas == 6500


@pytest.mark.django_db
def test_create_pickup_order_has_zero_delivery_fee(api_client, seed_data):
    jollof = seed_data["jollof"]
    payload = {
        "customer_name": "Ama Boateng",
        "customer_phone": "0241234567",
        "order_type": "pickup",
        "items": [{"id": jollof.id, "quantity": 1}],
    }
    response = api_client.post("/api/orders/", payload, format="json")
    assert response.status_code == 201
    assert response.data["delivery_fee_pesewas"] == 0
    assert response.data["total_pesewas"] == 6500


@pytest.mark.django_db
def test_create_order_rejects_sold_out_item(api_client, seed_data):
    sold_out = seed_data["sold_out"]
    payload = {
        "customer_name": "Kofi",
        "customer_phone": "0241234567",
        "order_type": "pickup",
        "items": [{"id": sold_out.id, "quantity": 1}],
    }
    response = api_client.post("/api/orders/", payload, format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_create_delivery_order_requires_address(api_client, seed_data):
    jollof = seed_data["jollof"]
    payload = {
        "customer_name": "Kofi",
        "customer_phone": "0241234567",
        "order_type": "delivery",
        "delivery_address": "",
        "items": [{"id": jollof.id, "quantity": 1}],
    }
    response = api_client.post("/api/orders/", payload, format="json")
    assert response.status_code == 400
    assert "delivery_address" in response.data


@pytest.mark.django_db
def test_create_order_rejected_when_closed(api_client, seed_data):
    seed_data["settings"].is_open = False
    seed_data["settings"].save()
    jollof = seed_data["jollof"]
    payload = {
        "customer_name": "Kofi",
        "customer_phone": "0241234567",
        "order_type": "pickup",
        "items": [{"id": jollof.id, "quantity": 1}],
    }
    response = api_client.post("/api/orders/", payload, format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_get_order_by_public_token(api_client, seed_data):
    jollof = seed_data["jollof"]
    create_resp = api_client.post(
        "/api/orders/",
        {
            "customer_name": "Esi",
            "customer_phone": "0241234567",
            "order_type": "pickup",
            "items": [{"id": jollof.id, "quantity": 1}],
        },
        format="json",
    )
    token = create_resp.data["public_token"]

    get_resp = api_client.get(f"/api/orders/{token}/")
    assert get_resp.status_code == 200
    assert get_resp.data["customer_name"] == "Esi"
    assert get_resp.data["items"][0]["menu_item_id"] == jollof.id

    missing_resp = api_client.get("/api/orders/does-not-exist/")
    assert missing_resp.status_code == 404
