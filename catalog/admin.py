from django.contrib import admin

from .models import Category, Product, Promotion, Review

admin.site.register(Category)
admin.site.register(Review)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price")
    list_filter = ("category",)
    search_fields = ("name",)


@admin.register(Promotion)
class PromotionAdmin(admin.ModelAdmin):
    list_display = ("title", "percent", "starts_at", "ends_at")
    filter_horizontal = ("products",)
