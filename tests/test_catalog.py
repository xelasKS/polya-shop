from datetime import timedelta

from django.utils import timezone

from .base import ShopCase


class CatalogTest(ShopCase):
    def test_products(self):
        self.assertEqual(self.call("get", "categories/")["count"], 1)
        self.login()
        self.call("post", "products/", 403)
        self.login(admin=True)
        cat = self.call("post", "categories/", 201, name="Pens")
        data = dict(name="Red", category=cat["id"], price=99, description="Ballpoint")
        item = self.call("post", "products/", 201, **data)
        path = f"products/{item['id']}/"
        self.assertEqual(self.call("get", path)["final_price"], 99)
        self.call("put", path, **data)
        self.call("patch", path, 400, price=-1)
        self.call("patch", path, price=100)
        result = self.call("get", "products/", category=cat["id"], min_price=100, max_price=100)
        self.assertEqual(result["count"], 1)
        self.assertTrue(self.call("get", "products/", page_size=1)["next"])
        self.call("delete", path, 204)
        self.call("get", path, 404)

    def test_reviews(self):
        form = dict(product=self.product.id, text="Good", stars=4)
        self.call("post", "reviews/", 401, **form)
        self.login()
        self.call("post", "reviews/", 400, **dict(form, stars=6))
        self.call("post", "reviews/", 201, **form)
        self.call("post", "reviews/", 400, **form)
        self.assertEqual(self.call("get", "reviews/", product=self.product.id)["count"], 1)
        self.assertEqual(self.call("get", "products/", min_rating=4)["count"], 1)

    def test_promotions(self):
        now = timezone.now()
        data = dict(title="Sale", products=[self.product.id], percent=20,
                    starts_at=now-timedelta(days=1), ends_at=now+timedelta(days=1))
        self.login()
        self.call("post", "promotions/", 403, **data)
        self.login(admin=True)
        promo = self.call("post", "promotions/", 201, **data)
        path = f"promotions/{promo['id']}/"
        self.call("get", path)
        self.call("put", path, **data)
        self.call("patch", path, 400, ends_at=now-timedelta(days=2))
        self.call("post", "promotions/", 201, **dict(data, percent=10))
        self.assertEqual(self.call("get", "products/", max_price=404)["count"], 1)
        self.call("patch", path, ends_at=now)
        self.assertEqual(self.call("get", "promotions/", active=1)["count"], 1)
        self.call("delete", path, 204)
