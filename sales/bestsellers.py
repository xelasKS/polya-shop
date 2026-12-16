from django.db.models import OuterRef, Subquery, Sum
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product
from catalog.serializers import ProductSerializer
from .models import OrderLine


class Bestsellers(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        # Отдельная агрегация не умножает продажи при соединении с отзывами и акциями.
        quantities = (OrderLine.objects.filter(product_id=OuterRef("pk"))
                      .values("product_id").annotate(units=Sum("quantity")).values("units"))
        products = Product.objects.priced().annotate(sold=Subquery(quantities))
        leaders = list(products.filter(sold__gt=0).order_by("-sold", "pk")[:6])
        picks = []
        if len(leaders) < 2:
            picks = list(products.filter(sold__isnull=True).order_by("-rating", "pk")[:5])
        return Response({
            "bestsellers": ProductSerializer(leaders, many=True).data,
            "picks": ProductSerializer(picks, many=True).data,
        })
