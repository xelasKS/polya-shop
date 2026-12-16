from django.db import transaction
from django.db.models import Prefetch
from rest_framework.exceptions import ValidationError

from catalog.models import Product
from .models import CartItem, Order, OrderLine


def cart_for(user):
    return CartItem.objects.filter(user=user).order_by("id").prefetch_related(
        Prefetch("product", queryset=Product.objects.priced())
    )


def total(items):
    return sum(item.quantity * item.product.final_price for item in items)


@transaction.atomic
def checkout(user, details):
    items = list(cart_for(user))
    if not items:
        raise ValidationError("Корзина пуста.")
    order = Order.objects.create(user=user, total=total(items), **details)
    OrderLine.objects.bulk_create([
        OrderLine(order=order, product=item.product, name=item.product.name,
                  unit_price=item.product.final_price, quantity=item.quantity)
        for item in items
    ])
    CartItem.objects.filter(user=user).delete()
    return order
