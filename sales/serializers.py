from rest_framework import serializers

from catalog.serializers import ProductSerializer
from .models import CartItem, Order, OrderLine
from .services import checkout


class CartSerializer(serializers.ModelSerializer):
    details = ProductSerializer(source="product", read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ("id", "product", "details", "quantity", "subtotal")
        validators = []

    def get_subtotal(self, item):
        return item.quantity * item.product.final_price

    def validate(self, attrs):
        if self.instance and attrs.get("product", self.instance.product) != self.instance.product:
            raise serializers.ValidationError("Можно менять только количество.")
        return attrs


class LineSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderLine
        fields = ("name", "unit_price", "quantity")


class OrderSerializer(serializers.ModelSerializer):
    lines = LineSerializer(many=True, read_only=True)
    phone = serializers.RegexField(r"^\+?[\d ()-]{7,30}$")

    class Meta:
        model = Order
        fields = ("id", "recipient", "phone", "address", "created_at", "total", "lines")
        read_only_fields = ("total",)

    def validate_phone(self, value):
        if not 7 <= sum(c.isdigit() for c in value) <= 15:
            raise serializers.ValidationError("Проверьте номер телефона.")
        return value

    def create(self, validated_data):
        return checkout(self.context["request"].user, validated_data)
