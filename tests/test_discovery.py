from django.core.management import call_command

from catalog.models import Category, Product
from .base import ShopCase


class DiscoveryTest(ShopCase):
    def test_recommendations(self):
        self.login()
        Product.objects.create(name="Pen", price=505, category=Category.objects.create(name="Ink"))
        self.assertEqual(len(self.call("get", "recommendations/")), 3)
        for _ in range(2):
            self.call("post", "history/", 201, product=self.product.id)
        history = self.call("get", "history/")
        self.assertEqual(history["results"][0]["count"], 2)
        choices = self.call("get", "recommendations/")
        self.assertEqual(choices[0]["id"], self.other.id)
        self.assertNotIn(self.product.id, [p["id"] for p in choices])
        self.login(admin=True)
        self.assertEqual(self.call("get", "history/")["count"], 0)

    def test_demo(self):
        call_command("seed")
        call_command("seed")
        self.assertEqual(Product.objects.count(), 10)
        self.assertContains(self.client.get("/"), "Поля")
        self.assertEqual(self.call("get", "products/?category=&min_price=&promotion=")["count"], 10)
