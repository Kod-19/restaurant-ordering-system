from django.contrib import admin
from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.views import PublicSettingsView
from menu.views import PublicMenuView
from orders.views import OrderCreateView, OrderDetailView, PaystackWebhookView

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/settings/", PublicSettingsView.as_view(), name="public-settings"),
    path("api/menu/", PublicMenuView.as_view(), name="public-menu"),
    path("api/orders/", OrderCreateView.as_view(), name="order-create"),
    path("api/orders/<str:public_token>/", OrderDetailView.as_view(), name="order-detail"),
    path("api/paystack/webhook/", PaystackWebhookView.as_view(), name="paystack-webhook"),
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]
