from dataclasses import dataclass
from rest_framework.exceptions import ValidationError

from core.models import RestaurantSettings
from menu.models import MenuItem
from orders.models import Order


@dataclass(frozen=True)
class PricedLine:
    menu_item: MenuItem
    quantity: int
    note: str

    @property
    def line_total_pesewas(self) -> int:
        return self.menu_item.price_pesewas * self.quantity


@dataclass(frozen=True)
class PricingResult:
    lines: list[PricedLine]
    subtotal_pesewas: int
    delivery_fee_pesewas: int
    total_pesewas: int


def calculate_order_pricing(
    raw_items: list[dict], order_type: str
) -> PricingResult:
    """Validate items against the database and compute totals in pesewas."""
    if not raw_items:
        raise ValidationError({"items": "Order must contain at least one item."})

    item_ids = [entry["id"] for entry in raw_items]
    menu_items = MenuItem.objects.in_bulk(item_ids)

    lines: list[PricedLine] = []
    subtotal_pesewas = 0

    for entry in raw_items:
        item_id = entry["id"]
        quantity = entry["quantity"]
        note = entry.get("note", "").strip()

        menu_item = menu_items.get(item_id)
        if menu_item is None:
            raise ValidationError({"items": f"Menu item {item_id} does not exist."})
        if not menu_item.is_available:
            raise ValidationError(
                {"items": f"'{menu_item.name}' is currently sold out."}
            )

        line = PricedLine(menu_item=menu_item, quantity=quantity, note=note)
        lines.append(line)
        subtotal_pesewas += line.line_total_pesewas

    delivery_fee_pesewas = 0
    if order_type == Order.OrderType.DELIVERY:
        settings_obj = RestaurantSettings.objects.first()
        if settings_obj is not None:
            delivery_fee_pesewas = settings_obj.delivery_fee_pesewas

    total_pesewas = subtotal_pesewas + delivery_fee_pesewas
    return PricingResult(
        lines=lines,
        subtotal_pesewas=subtotal_pesewas,
        delivery_fee_pesewas=delivery_fee_pesewas,
        total_pesewas=total_pesewas,
    )
