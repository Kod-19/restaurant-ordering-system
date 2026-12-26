from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.views import AdminSettingsView, PublicSettingsView
from menu.views import AdminCategoryViewSet, AdminMenuItemViewSet, PublicMenuView
from orders.views import (
    AdminCustomerListView,
    AdminCustomerMetricsView,
    AdminOrderExportView,
    AdminOrderDetailView,
    AdminOrderListView,
    AdminSalesSummaryView,
    OrderCreateView,
    OrderDetailView,
    PaystackWebhookView,
)

admin_router = DefaultRouter()
admin_router.register(r"categories", AdminCategoryViewSet, basename="admin-categories")
admin_router.register(r"menu-items", AdminMenuItemViewSet, basename="admin-menu-items")

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/settings/", PublicSettingsView.as_view(), name="public-settings"),
    path("api/menu/", PublicMenuView.as_view(), name="public-menu"),
    path("api/orders/", OrderCreateView.as_view(), name="order-create"),
    path("api/orders/<str:public_token>/", OrderDetailView.as_view(), name="order-detail"),
    path("api/paystack/webhook/", PaystackWebhookView.as_view(), name="paystack-webhook"),
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/admin/settings/", AdminSettingsView.as_view(), name="admin-settings"),
    path("api/admin/orders/", AdminOrderListView.as_view(), name="admin-orders-list"),
    path(
        "api/admin/orders/export/",
        AdminOrderExportView.as_view(),
        name="admin-orders-export",
    ),
    path(
        "api/admin/orders/customer-metrics/",
        AdminCustomerMetricsView.as_view(),
        name="admin-customer-metrics",
    ),
    path("api/admin/orders/<int:pk>/", AdminOrderDetailView.as_view(), name="admin-orders-detail"),
    path("api/admin/sales/summary/", AdminSalesSummaryView.as_view(), name="admin-sales-summary"),
    path("api/admin/customers/", AdminCustomerListView.as_view(), name="admin-customers"),
    path("api/admin/", include(admin_router.urls)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
