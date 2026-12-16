from collections import Counter
from math import log1p

from catalog.models import Product
from .models import Visit


def recommend(user, limit=8):
    """Content-based ranking using category affinity and price similarity."""
    visits = Visit.objects.filter(user=user).select_related("product").order_by("-viewed_at")
    recent = list(visits[:30])
    candidates = Product.objects.priced().exclude(id__in=visits.values("product_id"))
    if not recent:
        return candidates.order_by("-rating", "-discount", "id")[:limit]

    weights = Counter()
    spend = Counter()
    for index, visit in enumerate(recent):
        weight = log1p(visit.count) / (1 + index / 5)
        category = visit.product.category_id
        weights[category] += weight
        spend[category] += weight * visit.product.price

    def score(product):
        category = product.category_id
        affinity = weights[category]
        similarity = 0
        if affinity:
            target = spend[category] / affinity
            similarity = min(target, product.price) / max(target, product.price)
        return (affinity * (1 + similarity), product.rating, product.discount, -product.pk)

    return sorted(candidates, key=score, reverse=True)[:limit]
