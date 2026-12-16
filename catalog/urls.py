from rest_framework.routers import SimpleRouter

from .views import Categories, Products, Promotions, Reviews

router = SimpleRouter()
router.register("categories", Categories)
router.register("products", Products)
router.register("promotions", Promotions)
router.register("reviews", Reviews)
urlpatterns = router.urls
