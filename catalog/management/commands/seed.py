from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from catalog.models import Category, Product, Promotion

ITEMS = [
    ("Блокноты", "Тетрадь «Лён»", 490, "64 листа в клетку, хлопковая обложка. Формат A5."),
    ("Письмо", "Карандаши «Лес»", 320, "Три графитовых карандаша HB в корпусе из кедра."),
    ("Аксессуары", "Пенал «Индиго»", 1190, "Плотная саржа и латунная молния. Размер 20 × 7 см."),
    ("Блокноты", "Скетчбук «Терра»", 890, "Бумага 160 г/м² для туши и карандаша. 48 листов."),
    ("Письмо", "Карандаши «Песок»", 390, "Набор из трёх мягких карандашей 2B для набросков."),
    ("Аксессуары", "Пенал «Мох»", 990, "Мягкий пенал из канваса на подкладке. Вмещает до 12 ручек."),
    ("Блокноты", "Ежедневник «Ночь»", 1290, "Недатированный планер на 52 недели с двумя закладками."),
    ("Письмо", "Карандаши «Мак»", 450, "Красные карандаши для разметки и правок, 3 шт."),
]


class Command(BaseCommand):
    help = "Добавляет демонстрационные товары и акцию"

    @transaction.atomic
    def handle(self, *args, **options):
        for section, name, price, description in ITEMS:
            category, _ = Category.objects.get_or_create(name=section)
            Product.objects.get_or_create(name=name, defaults={
                "category": category, "price": price, "description": description,
            })
        now = timezone.now()
        promo, created = Promotion.objects.get_or_create(title="Неделя блокнотов", defaults={
            "percent": 20, "starts_at": now, "ends_at": now + timedelta(days=7),
        })
        if created:
            promo.products.set(Product.objects.filter(category__name="Блокноты"))
        self.stdout.write("Демокаталог готов.")
