from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import mixins, permissions, viewsets
from rest_framework.exceptions import ValidationError

from .filters import ProductFilter
from .models import Category, Product, Promotion, Review
from .serializers import (
    CategorySerializer, ProductSerializer, PromotionSerializer, ReviewSerializer,
)


class StaffWrite(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or request.user.is_staff


class Categories(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    permission_classes = [StaffWrite]
    queryset = Category.objects.order_by("name")
    serializer_class = CategorySerializer


class Products(viewsets.ModelViewSet):
    permission_classes = [StaffWrite]
    serializer_class = ProductSerializer
    filterset_class = ProductFilter
    queryset = Product.objects.all()

    def get_queryset(self):
        return Product.objects.priced().order_by("id")


class Promotions(viewsets.ModelViewSet):
    permission_classes = [StaffWrite]
    serializer_class = PromotionSerializer
    queryset = Promotion.objects.prefetch_related("products").order_by("-percent", "id")

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.query_params.get("active") == "1":
            now = timezone.now()
            return qs.filter(starts_at__lte=now, ends_at__gt=now)
        return qs


class Reviews(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    queryset = Review.objects.select_related("user").order_by("-id")
    serializer_class = ReviewSerializer
    filterset_fields = ["product"]

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                serializer.save(user=self.request.user)
        except IntegrityError:
            raise ValidationError("Вы уже оставили отзыв об этом товаре.")
