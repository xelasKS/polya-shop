from rest_framework import serializers

from .models import Category, Product, Promotion, Review


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name")


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Review
        fields = ("id", "product", "author", "stars", "text", "created_at")
        validators = []


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    rating = serializers.FloatField(read_only=True)
    discount = serializers.IntegerField(read_only=True)
    final_price = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = ("id", "name", "category", "category_name", "description",
                  "price", "rating", "discount", "final_price")

    def to_representation(self, instance):
        if not hasattr(instance, "rating"):
            instance = Product.objects.priced().get(pk=instance.pk)
        return super().to_representation(instance)


class PromotionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Promotion
        fields = ("id", "title", "products", "percent", "starts_at", "ends_at")

    def validate(self, attrs):
        start = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        end = attrs.get("ends_at", getattr(self.instance, "ends_at", None))
        if start >= end:
            raise serializers.ValidationError("Проверьте даты акции.")
        return attrs
