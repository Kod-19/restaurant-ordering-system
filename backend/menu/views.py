from django.db.models import Prefetch
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, MenuItem
from .serializers import PublicCategorySerializer


class PublicMenuView(APIView):
    def get(self, request):
        available_items = MenuItem.objects.filter(is_available=True).order_by(
            "sort_order", "name"
        )
        categories = Category.objects.prefetch_related(
            Prefetch("items", queryset=available_items)
        ).order_by("sort_order", "name")
        serializer = PublicCategorySerializer(
            categories, many=True, context={"request": request}
        )
        return Response(serializer.data)
