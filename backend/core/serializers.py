from rest_framework import serializers
from .models import RestaurantSettings


class PublicSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantSettings
        fields = (
            "name",
            "phone",
            "whatsapp_number",
            "delivery_fee_pesewas",
            "is_open",
        )
