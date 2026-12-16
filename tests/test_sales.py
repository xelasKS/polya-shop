from .base import ShopCase


class SalesTest(ShopCase):
    details = dict(recipient="Anna Lee", phone="+79991234567", address="Moscow")

    def test_cart(self):
        self.call("get", "cart/", 401)
        self.login()
        item = self.call("post", "cart/", 201, product=self.product.id)
        path = f"cart/{item['id']}/"
        self.call("post", "cart/", product=self.product.id)
        self.assertEqual(self.call("get", path)["subtotal"], 1010)
        self.call("put", path, product=self.product.id, quantity=3)
        self.call("patch", path, 400, quantity=0)
        self.call("patch", path, quantity=4)
        self.call("post", "cart/", 400, product=self.product.id, quantity=99)
        self.call("post", "cart/", 201, product=self.other.id)
        self.assertEqual(self.call("get", "cart/", page_size=1)["total"], 2670)
        self.assertEqual(self.call("get", "cart/", quantity__gte=2)["count"], 1)
        self.login(admin=True)
        self.call("delete", path, 404)
        self.login()
        self.call("delete", path, 204)

    def test_checkout(self):
        self.login()
        self.call("post", "orders/", 400, **self.details)
        self.call("post", "cart/", 201, product=self.product.id, quantity=2)
        self.call("post", "orders/", 400, phone="abc")
        order = self.call("post", "orders/", 201, total=1, **self.details)
        self.assertEqual(order["total"], 1010)
        self.assertEqual(self.call("get", "cart/")["count"], 0)
        self.product.delete()
        path = f"orders/{order['id']}/"
        self.assertEqual(self.call("get", path)["lines"][0]["unit_price"], 505)
        self.login(admin=True)
        self.call("get", path, 404)
        self.assertEqual(self.call("get", "orders/")["count"], 0)

    def test_bestsellers(self):
        initial = self.call("get", "bestsellers/")
        self.assertFalse(initial["bestsellers"])
        self.assertEqual(len(initial["picks"]), 2)
        self.login()
        for product, quantity in [(self.product, 2), (self.other, 3), (self.product, 2)]:
            self.call("post", "cart/", 201, product=product.pk, quantity=quantity)
            self.call("post", "orders/", 201, **self.details)
        self.product.name = "Renamed"
        self.product.save()
        result = self.call("get", "bestsellers/")
        self.assertEqual([p["id"] for p in result["bestsellers"]], [self.product.pk, self.other.pk])
        self.assertFalse(result["picks"])
        self.product.delete()
        self.assertEqual(len(self.call("get", "bestsellers/")["bestsellers"]), 1)
