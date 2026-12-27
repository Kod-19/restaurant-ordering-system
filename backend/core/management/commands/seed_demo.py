from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import RestaurantSettings
from menu.models import Category, MenuItem

DEMO_MENU = [
    (
        "Rice Dishes",
        1,
        [
            ("Jollof Rice & Grilled Chicken", "Smoky party jollof served with spiced grilled chicken and coleslaw.", 6500, 1),
            ("Waakye Special", "Traditional waakye with stew, gari, spaghetti, boiled egg, and beef.", 5500, 2),
            ("Fried Rice & Crispy Chicken", "Wok-tossed vegetable fried rice with crispy fried chicken and shito.", 6500, 3),
        ],
    ),
    (
        "Swallows & Soups",
        2,
        [
            ("Banku & Grilled Tilapia", "Freshly prepared banku with whole spiced tilapia and pepper sauce.", 8500, 1),
            ("Fufu & Goat Light Soup", "Soft pounded fufu in rich aromatic goat light soup.", 7500, 2),
            ("Omo Tuo & Groundnut Soup", "Mashed rice balls served with creamy chicken groundnut soup.", 6500, 3),
        ],
    ),
    (
        "Grills & Sides",
        3,
        [
            ("Kelewele", "Crispy spiced ripe plantain cubes with roasted groundnuts.", 2500, 1),
            ("Yam Chips & Grilled Wings", "Golden fried yam chips with 4 glazed spicy chicken wings.", 5000, 2),
        ],
    ),
    (
        "Drinks",
        4,
        [
            ("Chilled Sobolo", "House-brewed hibiscus drink infused with ginger and cloves.", 1500, 1),
            ("Fresh Pineapple Juice", "100% cold-pressed Ghanaian sugarloaf pineapple juice.", 2000, 2),
            ("Bottled Water", "500ml chilled mineral water.", 800, 3),
        ],
    ),
]


class Command(BaseCommand):
    help = "Seed demo restaurant settings, categories, and menu items for Mama Esi's Kitchen."

    @transaction.atomic
    def handle(self, *args, **options):
        if not RestaurantSettings.objects.exists():
            RestaurantSettings.objects.create(
                name="Mama Esi's Kitchen",
                phone="+233200000000",
                whatsapp_number="233200000000",
                delivery_fee_pesewas=2000,
                is_open=True,
            )
            self.stdout.write(self.style.SUCCESS("Created RestaurantSettings."))
        else:
            self.stdout.write("RestaurantSettings already exists; skipped.")

        created_categories = 0
        created_items = 0

        for cat_name, cat_order, items in DEMO_MENU:
            category, cat_created = Category.objects.update_or_create(
                name=cat_name,
                defaults={"sort_order": cat_order},
            )
            if cat_created:
                created_categories += 1

            for item_name, description, price_pesewas, item_order in items:
                _, item_created = MenuItem.objects.update_or_create(
                    name=item_name,
                    defaults={
                        "category": category,
                        "description": description,
                        "price_pesewas": price_pesewas,
                        "sort_order": item_order,
                        "is_available": True,
                        "is_popular": item_order <= 4,
                    },
                )
                if item_created:
                    created_items += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete: {created_categories} categories created, {created_items} menu items created."
            )
        )
