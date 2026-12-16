from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers


class Profile(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "first_name", "last_name", "is_staff")
        read_only_fields = ("is_staff",)


class Registration(Profile):
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta(Profile.Meta):
        fields = Profile.Meta.fields + ("password",)
        extra_kwargs = {"first_name": {"required": True, "allow_blank": False},
                        "last_name": {"required": True, "allow_blank": False}}

    def validate(self, attrs):
        validate_password(attrs["password"], User(**attrs))
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class PasswordChange(serializers.Serializer):
    old_password = serializers.CharField(trim_whitespace=False)
    new_password = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["old_password"]):
            raise serializers.ValidationError("Неверный текущий пароль.")
        validate_password(attrs["new_password"], user)
        return attrs
