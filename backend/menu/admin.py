from django.contrib import admin
from .models import Category, MenuItem


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "sort_order")
    ordering = ("sort_order", "name")


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "category",
        "price_pesewas",
        "is_available",
        "is_popular",
        "sort_order",
    )
    list_filter = ("category", "is_available", "is_popular")
    search_fields = ("name", "description")
    list_editable = ("is_available", "is_popular", "sort_order")
