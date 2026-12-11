from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CustomLoginView,
    CustomLogoutView,
    RegisterView,
)
from .api_views import (
    LoginAPIView,
    RegisterAPIView,
    LogoutAPIView,
    CurrentUserInfoAPIView,
    TecnicosListAPIView,
    UserManagementViewSet,
)

app_name = 'accounts'

accounts_api_router = DefaultRouter()
accounts_api_router.register(r'users', UserManagementViewSet, basename='api_users')

urlpatterns = [
    # Vistas SSR (Django Templates)
    path('login/', CustomLoginView.as_view(), name='login'),
    path('logout/', CustomLogoutView.as_view(), name='logout'),
    path('register/', RegisterView.as_view(), name='register'),

    # API REST de Autenticación y Gestión RBAC (DRF)
    path('api/login/', LoginAPIView.as_view(), name='api_login'),
    path('api/register/', RegisterAPIView.as_view(), name='api_register'),
    path('api/logout/', LogoutAPIView.as_view(), name='api_logout'),
    path('api/me/', CurrentUserInfoAPIView.as_view(), name='api_me'),
    path('api/tecnicos/', TecnicosListAPIView.as_view(), name='api_tecnicos'),
    path('api/', include(accounts_api_router.urls)),
]
