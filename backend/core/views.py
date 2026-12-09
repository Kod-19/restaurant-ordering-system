from rest_framework.response import Response
from rest_framework.views import APIView

from .models import RestaurantSettings
from .serializers import PublicSettingsSerializer


class PublicSettingsView(APIView):
    def get(self, request):
        settings_obj = RestaurantSettings.objects.first()
        if settings_obj is None:
            return Response(
                {
                    "name": "Mama Esi's Kitchen",
                    "phone": "",
                    "whatsapp_number": "",
                    "delivery_fee_pesewas": 0,
                    "is_open": True,
                }
            )
        return Response(PublicSettingsSerializer(settings_obj).data)
