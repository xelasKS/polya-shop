from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .serializers import CheckedRefresh
from .views import ChangePassword, Me, Register

urlpatterns = [
    path("register/", Register.as_view()),
    path("login/", TokenObtainPairView.as_view()),
    path("refresh/", TokenRefreshView.as_view(serializer_class=CheckedRefresh)),
    path("password/", ChangePassword.as_view()),
    path("me/", Me.as_view()),
]
