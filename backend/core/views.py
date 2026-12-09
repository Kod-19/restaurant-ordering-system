from rest_framework.permissions import IsAdminUser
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


class AdminSettingsView(APIView):
    permission_classes = [IsAdminUser]

    def _get_or_create_settings(self):
        settings_obj = RestaurantSettings.objects.first()
        if settings_obj is None:
            settings_obj = RestaurantSettings.objects.create(
                name="Mama Esi's Kitchen",
                delivery_fee_pesewas=0,
                is_open=True,
            )
        return settings_obj

    def get(self, request):
        settings_obj = self._get_or_create_settings()
        return Response(PublicSettingsSerializer(settings_obj).data)

    def patch(self, request):
        settings_obj = self._get_or_create_settings()
        serializer = PublicSettingsSerializer(
            settings_obj, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
