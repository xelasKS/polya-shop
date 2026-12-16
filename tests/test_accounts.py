from .base import ShopCase


class AccountsTest(ShopCase):
    def test_registration(self):
        data = dict(username="alex", first_name="Alex", last_name="Kim", is_staff=True)
        self.call("post", "auth/register/", 400, password="123", **data)
        user = self.call("post", "auth/register/", 201, password="Orange66!lime", **data)
        self.assertFalse(user["is_staff"])
        self.assertNotIn("password", user)
        self.call("post", "auth/register/", 400, password="Orange66!lime", **data)

    def test_tokens_and_password(self):
        self.call("get", "auth/me/", 401)
        tokens = self.call("post", "auth/login/", username="anna", password="garden-123!")
        access = self.call("post", "auth/refresh/", refresh=tokens["refresh"])["access"]
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + access)
        self.assertEqual(self.call("get", "auth/me/")["username"], "anna")
        self.call("post", "auth/password/", 400, old_password="wrong", new_password="newPass-877")
        self.call("post", "auth/password/", 204, old_password="garden-123!", new_password="newPass-877")
        self.call("get", "auth/me/", 401)
        self.client.credentials()
        self.call("post", "auth/refresh/", 401, refresh=tokens["refresh"])
        self.call("post", "auth/login/", 401, username="anna", password="garden-123!")
        self.call("post", "auth/login/", username="anna", password="newPass-877")
