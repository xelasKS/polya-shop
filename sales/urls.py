from django.urls import path
from rest_framework.routers import SimpleRouter

from .bestsellers import Bestsellers
from .views import Cart, Orders

router = SimpleRouter()
router.register("cart", Cart, basename="cart")
router.register("orders", Orders, basename="order")
urlpatterns = [path("bestsellers/", Bestsellers.as_view()), *router.urls]
