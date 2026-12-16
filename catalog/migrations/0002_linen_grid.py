from django.db import migrations


def correct_description(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    Product.objects.using(schema_editor.connection.alias).filter(
        name="Тетрадь «Лён»",
        description="64 листа в точку, хлопковая обложка. Формат A5.",
    ).update(description="64 листа в клетку, хлопковая обложка. Формат A5.")


class Migration(migrations.Migration):
    dependencies = [("catalog", "0001_initial")]
    operations = [migrations.RunPython(correct_description, migrations.RunPython.noop)]
