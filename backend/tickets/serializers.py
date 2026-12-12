from django.utils import timezone
from rest_framework import serializers
from .models import Ticket, Categoria, Comentario, CitaTecnica
from accounts.models import CustomUser


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'rol', 'departamento', 'especialidad']


class CategoriaSerializer(serializers.ModelSerializer):
    total_tickets = serializers.IntegerField(source='tickets.count', read_only=True)

    class Meta:
        model = Categoria
        fields = ['id', 'nombre', 'descripcion', 'activa', 'total_tickets']


class ComentarioSerializer(serializers.ModelSerializer):
    autor = UserSerializer(read_only=True)

    class Meta:
        model = Comentario
        fields = ['id', 'ticket', 'autor', 'mensaje', 'es_interno', 'timestamp']
        read_only_fields = ['id', 'autor', 'timestamp']


class CitaTecnicaSerializer(serializers.ModelSerializer):
    tecnico_detalle = UserSerializer(source='tecnico', read_only=True)
    solicitada_por_detalle = UserSerializer(source='solicitada_por', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)

    class Meta:
        model = CitaTecnica
        fields = [
            'id',
            'ticket',
            'tecnico',
            'tecnico_detalle',
            'solicitada_por',
            'solicitada_por_detalle',
            'fecha_visita',
            'hora_visita',
            'direccion',
            'telefono_contacto',
            'notas',
            'estado',
            'estado_display',
            'fecha_creacion',
        ]
        read_only_fields = ['id', 'ticket', 'solicitada_por', 'fecha_creacion']

    def validate_fecha_visita(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError("La fecha de la visita técnica no puede estar en el pasado.")
        return value

    def validate_direccion(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Por favor ingresa una dirección de domicilio detallada.")
        return cleaned


class TicketSerializer(serializers.ModelSerializer):
    usuario_creador = UserSerializer(read_only=True)
    tecnico_asignado = UserSerializer(read_only=True)
    tecnico_asignado_id = serializers.PrimaryKeyRelatedField(
        queryset=CustomUser.objects.filter(rol__in=['GESTOR', 'ADMINISTRADOR']),
        source='tecnico_asignado',
        write_only=True,
        required=False,
        allow_null=True
    )
    categoria_detalle = CategoriaSerializer(source='categoria', read_only=True)
    comentarios = serializers.SerializerMethodField()
    citas = CitaTecnicaSerializer(many=True, read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    prioridad_display = serializers.CharField(source='get_prioridad_display', read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id',
            'titulo',
            'descripcion',
            'prioridad',
            'prioridad_display',
            'estado',
            'estado_display',
            'fecha_creacion',
            'fecha_actualizacion',
            'usuario_creador',
            'tecnico_asignado',
            'tecnico_asignado_id',
            'categoria',
            'categoria_detalle',
            'comentarios',
            'citas',
        ]
        read_only_fields = ['id', 'fecha_creacion', 'fecha_actualizacion', 'usuario_creador']

    def get_comentarios(self, obj):
        user = self.context.get('request').user if self.context.get('request') else None
        if user and (user.is_authenticated and (user.is_gestor or user.is_admin_rol)):
            comentarios = obj.comentarios.all()
        else:
            comentarios = obj.comentarios.filter(es_interno=False)
        return ComentarioSerializer(comentarios, many=True).data
