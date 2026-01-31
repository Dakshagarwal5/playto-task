from django.urls import path
from . import views

urlpatterns = [
    path('csrf/', views.CsrfView.as_view(), name='csrf'),
    path('me/', views.CurrentUserView.as_view(), name='current-user'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('register/', views.RegisterView.as_view(), name='register'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
]
