from django.db import transaction
from rest_framework import mixins, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import CartItem, Order
from .serializers import CartSerializer, OrderSerializer
from .services import cart_for, total


class Cart(viewsets.ModelViewSet):
    serializer_class = CartSerializer
    filterset_fields = {"product": ["exact"], "product__category": ["exact"],
                        "quantity": ["gte", "lte"]}

    def get_queryset(self):
        return cart_for(self.request.user)

    def list(self, request, *args, **kwargs):
        items = self.get_queryset()
        response = super().list(request, *args, **kwargs)
        response.data["total"] = total(items)
        return response

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        form = self.get_serializer(data=request.data)
        form.is_valid(raise_exception=True)
        data = form.validated_data
        item, created = CartItem.objects.get_or_create(
            user=request.user, product=data["product"], defaults={"quantity": 0}
        )
        item.quantity += data.get("quantity", 1)
        if item.quantity > 99:
            raise ValidationError("Максимум 99 штук.")
        item.save()
        return Response(self.get_serializer(self.get_queryset().get(pk=item.pk)).data,
                        status=201 if created else 200)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        item = self.get_object()
        form = self.get_serializer(item, data=request.data, partial=kwargs.get("partial", False))
        form.is_valid(raise_exception=True)
        form.save()
        return Response(self.get_serializer(self.get_queryset().get(pk=item.pk)).data)


class Orders(mixins.CreateModelMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("lines").order_by("-id")
