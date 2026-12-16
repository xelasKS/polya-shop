from rest_framework.routers import SimpleRouter

from .views import Cart, Orders

router = SimpleRouter()
router.register("cart", Cart, basename="cart")
router.register("orders", Orders, basename="order")
urlpatterns = router.urls
