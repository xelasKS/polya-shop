from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.test import APITestCase

from catalog.models import Category, Product


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class ShopCase(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user("anna", password="garden-123!")
        cls.admin = User.objects.create_user("admin", is_staff=True)
        cls.category = Category.objects.create(name="Paper")
        cls.product = Product.objects.create(name="Notebook", category=cls.category,
                                             price=505, description="A4")
        cls.other = Product.objects.create(name="Journal", category=cls.category,
                                           price=650, description="A5")

    def login(self, admin=False):
        self.client.force_authenticate(self.admin if admin else self.user)

    def call(self, method, path, status=200, **body):
        response = getattr(self.client, method)("/api/" + path, body, format="json")
        self.assertEqual(response.status_code, status, response.content[:500])
        return response.data
