# API магазина

Базовый путь /api/. Тела запросов и ответы в JSON. Для приватных запросов передайте заголовок `Authorization: Bearer <access>`. При ошибке данных сервер возвращает 400, без авторизации 401, при нехватке прав 403, при отсутствии записи 404.

| Путь | Методы | Назначение |
|---|---|---|
| auth/register/ | POST | first_name, last_name, username, password |
| auth/login/ | POST | username, password → access (20 минут), refresh (7 дней) |
| auth/refresh/ | POST | refresh → access |
| auth/me/ | GET | Свой профиль |
| auth/password/ | POST | old_password, new_password. Войти повторно |
| categories/ | GET, POST | Список и создание по name |
| products/ | GET, POST | Список и создание по name, category (ID), description, price |
| products/{id}/ | GET, PUT, PATCH, DELETE | Карточка, замена, изменение и удаление |
| promotions/ | GET, POST | title, products (массив ID), percent (1–99), starts_at, ends_at в ISO 8601. Фильтр active=1 |
| promotions/{id}/ | GET, PUT, PATCH, DELETE | Управление акцией |
| reviews/ | GET, POST | Фильтр product. Для создания нужны product, text, stars (1–5). Один отзыв на товар от пользователя |
| cart/ | GET, POST | product, quantity (1–99). Повторное добавление суммирует количество |
| cart/{id}/ | GET, PUT, PATCH, DELETE | ID строки корзины. PATCH меняет quantity |
| orders/ | GET, POST | Свои заказы. POST принимает recipient, phone, address и оформляет всю корзину |
| orders/{id}/ | GET | Заказ со строками lines |
| history/ | GET, POST | История. Витрина отправляет product при открытии карточки авторизованным пользователем |
| recommendations/ | GET | Массив до 8 товаров |

Чтение каталога, категорий, акций и отзывов публичное. Товары, категории и акции меняет администратор. Для отправки отзывов, корзины, заказов и истории требуется вход. Данные владельца определяются по токену.

Списки, кроме рекомендаций, возвращают count, next, previous, results. Параметры page и page_size (12 по умолчанию, максимум 100). В корзине total относится ко всей корзине до фильтрации и пагинации. Фильтры корзины — product, product__category, quantity__gte, quantity__lte.

Пример фильтра каталога — `GET /api/products/?category=1&min_price=100&max_price=900&min_rating=3&page=1&page_size=6`. Также доступны search и promotion. Цены в целых рублях. Фильтрация по итоговой цене. Берётся максимальная действующая скидка, сумма скидки округляется вниз до рубля. Рейтинг равен средней оценке, без отзывов равен нулю.

## Пример покупки в PowerShell

После загрузки демокаталога в пустую базу зарегистрируйтесь через витрину. Подставьте свой логин и пароль.

```powershell
$api = 'http://127.0.0.1:8000/api'
$login = @{username='buyer'; password='your-password'} | ConvertTo-Json
$tokens = Invoke-RestMethod "$api/auth/login/" -Method Post -ContentType application/json -Body $login
$headers = @{Authorization="Bearer $($tokens.access)"}
Invoke-RestMethod "$api/cart/" -Headers $headers -Method Post -ContentType application/json -Body '{"product":1,"quantity":2}'
Invoke-RestMethod "$api/orders/" -Headers $headers -Method Post -ContentType application/json -Body '{"recipient":"Anna","phone":"+79991234567","address":"Moscow"}'
```

## Рейтинг продаж

Публичный GET /api/bestsellers/ возвращает два массива товаров. В bestsellers входят до шести лидеров по сумме количества единиц во всех оформленных заказах. При равенстве выше идёт товар с меньшим ID. Если лидеров меньше двух, picks содержит до пяти других товаров по рейтингу. Данные покупателей и объёмы продаж не раскрываются.

Миграция sales.0002 связывает старые строки заказа с товаром только при одном точном совпадении по названию. Удаление товара оставляет цену и название в истории, но исключает его из витрины.
