 from django.contrib.auth import authenticate
from rest_framework import permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CustomUser
from .serializers import UserProfileSerializer, RegisterAPISerializer


class IsAdminRol(permissions.BasePermission):
    """Permite acceso exclusivamente a usuarios con rol ADMINISTRADOR."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_admin_rol


class LoginAPIView(APIView):
    """
    Endpoint REST de autenticación segura.
    Valida credenciales y entrega un Token DRF + perfil RBAC sin requerir CSRF de sesión previa.
    """
    authentication_classes = []
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'login'

    def post(self, request):
        username_or_email = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        if not username_or_email or not password:
            return Response(
                {'detail': 'Debe ingresar usuario/correo y contraseña.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Permitir autenticación por username o correo electrónico
        username = username_or_email
        if '@' in username_or_email:
            matched_user = CustomUser.objects.filter(email__iexact=username_or_email).first()
            if matched_user:
                username = matched_user.username

        user = authenticate(request, username=username, password=password)
        if not user:
            return Response(
                {'detail': 'Credenciales inválidas. Verifica tu usuario y contraseña.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {'detail': 'Esta cuenta se encuentra desactivada.'},
                status=status.HTTP_403_FORBIDDEN
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': UserProfileSerializer(user).data
        }, status=status.HTTP_200_OK)


class RegisterAPIView(APIView):
    """
    Endpoint REST para registro público de solicitantes (rol USUARIO).
    """
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterAPISerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': UserProfileSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class LogoutAPIView(APIView):
    """
    Revoca el Token DRF activo del usuario autenticado.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'detail': 'Sesión cerrada correctamente.'}, status=status.HTTP_200_OK)


class CurrentUserInfoAPIView(APIView):
    """
    Endpoint DRF para obtener el perfil y rol del usuario autenticado.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserProfileSerializer(request.user).data)


class TecnicosListAPIView(APIView):
    """
    Lista técnicos disponibles (GESTOR y ADMINISTRADOR) para asignación de tickets.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        tecnicos = CustomUser.objects.filter(
            rol__in=[CustomUser.Rol.GESTOR, CustomUser.Rol.ADMINISTRADOR],
            is_active=True
        ).order_by('first_name', 'username')
        return Response(UserProfileSerializer(tecnicos, many=True).data)


class UserManagementViewSet(viewsets.ModelViewSet):
    """
    API REST administrativa para consultar y gestionar cuentas RBAC.
    Restringida únicamente a usuarios con rol ADMINISTRADOR.
    """
    queryset = CustomUser.objects.all().order_by('username')
    serializer_class = UserProfileSerializer
    permission_classes = [IsAdminRol]
