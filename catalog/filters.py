from django_filters import rest_framework as filters

from .models import Product


class ProductFilter(filters.FilterSet):
    min_price = filters.NumberFilter(field_name="final_price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="final_price", lookup_expr="lte")
    min_rating = filters.NumberFilter(field_name="rating", lookup_expr="gte")
    search = filters.CharFilter(field_name="name", lookup_expr="icontains")
    promotion = filters.NumberFilter(field_name="promotions__id")

    class Meta:
        model = Product
        fields = ["category"]
