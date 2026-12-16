from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Avg, F, Max, Q, Value
from django.db.models.functions import Coalesce
from django.utils import timezone


class Category(models.Model):
    name = models.CharField(max_length=80, unique=True)

    def __str__(self):
        return self.name


class ProductQuerySet(models.QuerySet):
    def priced(self):
        now = timezone.now()
        active = Q(promotions__starts_at__lte=now, promotions__ends_at__gt=now)
        return self.select_related("category").annotate(
            rating=Coalesce(Avg("reviews__stars"), 0.0),
            discount=Coalesce(Max("promotions__percent", filter=active), Value(0)),
        ).annotate(final_price=F("price") - F("price") * F("discount") / 100)


class Product(models.Model):
    name = models.CharField(max_length=120)
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    description = models.TextField()
    price = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    objects = ProductQuerySet.as_manager()

    def __str__(self):
        return self.name


class Promotion(models.Model):
    title = models.CharField(max_length=120)
    products = models.ManyToManyField(Product, related_name="promotions")
    percent = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(99)])
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()

    class Meta:
        constraints = [models.CheckConstraint(condition=Q(ends_at__gt=F("starts_at")), name="valid_dates")]


class Review(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    product = models.ForeignKey(Product, related_name="reviews", on_delete=models.CASCADE)
    stars = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    text = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "product"], name="one_review")]
