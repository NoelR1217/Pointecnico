from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import CustomUser


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializador de lectura para exponer el perfil y permisos RBAC del usuario autenticado.
    """
    rol_display = serializers.CharField(source='get_rol_display', read_only=True)
    is_gestor = serializers.BooleanField(read_only=True)
    is_usuario = serializers.BooleanField(read_only=True)
    is_admin = serializers.BooleanField(source='is_admin_rol', read_only=True)

    class Meta:
        model = CustomUser
        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'rol',
            'rol_display',
            'telefono',
            'departamento',
            'especialidad',
            'is_gestor',
            'is_usuario',
            'is_admin',
        ]
        read_only_fields = ['id', 'rol', 'is_gestor', 'is_usuario', 'is_admin']


class RegisterAPISerializer(serializers.ModelSerializer):
    """
    Serializador de registro público vía API REST.
    - Exige dominios @gmail.com o @hotmail.com.
    - Valida fortaleza de contraseña.
    - Fuerza el rol USUARIO para prevenir escalación de privilegios.
    """
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = CustomUser
        fields = [
            'username',
            'first_name',
            'last_name',
            'email',
            'telefono',
            'departamento',
            'password',
            'password_confirm',
        ]

    def validate_email(self, value):
        email = value.strip().lower()
        if '@' not in email:
            raise serializers.ValidationError("Introduce un correo electrónico válido.")
        domain = email.split('@')[-1]
        if domain not in ['gmail.com', 'hotmail.com']:
            raise serializers.ValidationError(
                "Solo se permiten registros con correos @gmail.com o @hotmail.com."
            )
        if CustomUser.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("Este correo electrónico ya está registrado.")
        return email

    def validate(self, attrs):
        if attrs.get('password') != attrs.get('password_confirm'):
            raise serializers.ValidationError({'password_confirm': "Las contraseñas no coinciden."})
        validate_password(attrs['password'])
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        # Seguridad RBAC: todo registro público inicia estrictamente como USUARIO
        user = CustomUser.objects.create_user(
            password=password,
            rol=CustomUser.Rol.USUARIO,
            **validated_data
        )
        return user
