from rest_framework import generics, permissions
from rest_framework.response import Response

from .serializers import PasswordChange, Profile, Registration


class Register(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = Registration


class Me(generics.RetrieveAPIView):
    serializer_class = Profile

    def get_object(self):
        return self.request.user


class ChangePassword(generics.GenericAPIView):
    serializer_class = PasswordChange

    def post(self, request):
        form = self.get_serializer(data=request.data)
        form.is_valid(raise_exception=True)
        request.user.set_password(form.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response(status=204)
