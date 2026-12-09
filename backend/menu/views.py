from django.db.models import Prefetch
from rest_framework import viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, MenuItem
from .serializers import (
    AdminCategorySerializer,
    AdminMenuItemSerializer,
    PublicCategorySerializer,
)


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


class AdminCategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    queryset = Category.objects.all().order_by("sort_order", "name")
    serializer_class = AdminCategorySerializer


class AdminMenuItemViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    queryset = MenuItem.objects.select_related("category").all().order_by(
        "category__sort_order", "sort_order", "name"
    )
    serializer_class = AdminMenuItemSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
