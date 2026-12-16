from django.db import transaction
from django.db.models import Prefetch
from rest_framework import generics, serializers
from rest_framework.response import Response

from catalog.models import Product
from catalog.serializers import ProductSerializer
from .models import Visit
from .ranking import recommend


class VisitSerializer(serializers.ModelSerializer):
    details = ProductSerializer(source="product", read_only=True)

    class Meta:
        model = Visit
        fields = ("product", "details", "viewed_at", "count")
        read_only_fields = ("count",)
        validators = []


class History(generics.ListCreateAPIView):
    serializer_class = VisitSerializer

    def get_queryset(self):
        return Visit.objects.filter(user=self.request.user).prefetch_related(
            Prefetch("product", queryset=Product.objects.priced())
        ).order_by("-viewed_at")

    @transaction.atomic
    def perform_create(self, serializer):
        visit, created = Visit.objects.get_or_create(
            user=self.request.user, product=serializer.validated_data["product"]
        )
        if not created:
            visit.count += 1
            visit.save()
        serializer.instance = visit


class Recommendations(generics.GenericAPIView):
    serializer_class = ProductSerializer

    def get(self, request):
        return Response(self.get_serializer(recommend(request.user), many=True).data)
