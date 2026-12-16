from django.urls import path

from .views import History, Recommendations

urlpatterns = [
    path("history/", History.as_view()),
    path("recommendations/", Recommendations.as_view()),
]
