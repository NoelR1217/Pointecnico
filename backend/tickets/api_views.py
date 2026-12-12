from django.db.models import Q
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Ticket, Categoria, Comentario, CitaTecnica
from .serializers import TicketSerializer, CategoriaSerializer, ComentarioSerializer, CitaTecnicaSerializer
from accounts.models import CustomUser


class IsGestorOrAdmin(permissions.BasePermission):
    """Permiso personalizado: solo Gestores Técnicos o Administradores."""
    message = "Solo los Gestores Técnicos o Administradores tienen autorización para esta operación."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_gestor or request.user.is_admin_rol)
        )


class IsTicketOwnerOrGestorOrAdmin(permissions.BasePermission):
    """
    Seguridad a nivel de objeto (Object-Level Permission):
    - GESTOR / ADMINISTRADOR: acceso completo a todos los tickets.
    - USUARIO: acceso únicamente a los tickets que él mismo creó.
    """
    message = "No tienes permisos para acceder o modificar una incidencia que no te pertenece."

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_gestor or user.is_admin_rol:
            return True
        return obj.usuario_creador_id == user.id


class CategoriaViewSet(viewsets.ModelViewSet):
    """
    API REST CRUD para Categorías de Soporte:
    - GET (list/retrieve): Público / usuarios autenticados (solo activas para no-admin).
    - POST/PUT/PATCH/DELETE: Exclusivo para Gestores y Administradores.
    """
    serializer_class = CategoriaSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and (user.is_gestor or user.is_admin_rol):
            return Categoria.objects.all().order_by('nombre')
        return Categoria.objects.filter(activa=True).order_by('nombre')

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsGestorOrAdmin()]


class TicketViewSet(viewsets.ModelViewSet):
    """
    API REST para operaciones CRUD y flujo operativo sobre Tickets con RBAC estricto:
    - Requiere autenticación (Token o Sesión).
    - USUARIO: Lista, crea y comenta únicamente sus propios tickets.
    - GESTOR / ADMINISTRADOR: Lista todos los tickets, filtra colas, asigna, cambia estados y elimina.
    """
    serializer_class = TicketSerializer
    permission_classes = [permissions.IsAuthenticated, IsTicketOwnerOrGestorOrAdmin]

    def get_permissions(self):
        if self.action in ['destroy', 'asignar', 'cambiar_estado', 'eliminar_lote']:
            return [IsGestorOrAdmin()]
        return [permissions.IsAuthenticated(), IsTicketOwnerOrGestorOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = Ticket.objects.select_related(
            'categoria', 'usuario_creador', 'tecnico_asignado'
        ).prefetch_related(
            'comentarios__autor', 'citas__tecnico', 'citas__solicitada_por'
        )

        if not (user.is_gestor or user.is_admin_rol):
            qs = qs.filter(usuario_creador=user)

        # Filtros dinámicos por query params (?estado=, ?prioridad=, ?categoria=, ?vista=, ?search=)
        params = self.request.query_params
        vista = params.get('vista')
        if vista == 'sin_asignar' and (user.is_gestor or user.is_admin_rol):
            qs = qs.filter(tecnico_asignado__isnull=True)
        elif vista == 'mis_tickets' and (user.is_gestor or user.is_admin_rol):
            qs = qs.filter(tecnico_asignado=user)

        estado = params.get('estado')
        if estado and estado != 'TODOS':
            qs = qs.filter(estado=estado)

        prioridad = params.get('prioridad')
        if prioridad and prioridad != 'TODAS':
            qs = qs.filter(prioridad=prioridad)

        categoria = params.get('categoria')
        if categoria:
            qs = qs.filter(categoria_id=categoria)

        search = params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(titulo__icontains=search) |
                Q(descripcion__icontains=search)
            )

        return qs

    def perform_create(self, serializer):
        serializer.save(usuario_creador=self.request.user)

    def perform_update(self, serializer):
        user = self.request.user
        if not (user.is_gestor or user.is_admin_rol):
            # Evitar que un solicitante altere estado o técnico asignado vía PATCH/PUT
            serializer.save(
                estado=serializer.instance.estado,
                tecnico_asignado=serializer.instance.tecnico_asignado
            )
        else:
            serializer.save()

    @action(detail=False, methods=['get'], url_path='estadisticas')
    def estadisticas(self, request):
        """Métricas globales o personales calculadas en tiempo real según rol RBAC."""
        user = request.user
        base_qs = Ticket.objects.all() if (user.is_gestor or user.is_admin_rol) else Ticket.objects.filter(usuario_creador=user)
        return Response({
            'total': base_qs.count(),
            'abiertos': base_qs.filter(estado=Ticket.Estado.ABIERTO).count(),
            'en_proceso': base_qs.filter(estado=Ticket.Estado.EN_PROCESO).count(),
            'resueltos': base_qs.filter(estado=Ticket.Estado.RESUELTO).count(),
            'cerrados': base_qs.filter(estado=Ticket.Estado.CERRADO).count(),
            'sin_asignar': base_qs.filter(tecnico_asignado__isnull=True).count(),
            'mis_asignados': Ticket.objects.filter(tecnico_asignado=user).count() if (user.is_gestor or user.is_admin_rol) else 0,
        })

    @action(detail=False, methods=['post'], url_path='eliminar-lote')
    def eliminar_lote(self, request):
        """Eliminación masiva segura para Gestores y Administradores."""
        ticket_ids = request.data.get('ticket_ids', [])
        if not isinstance(ticket_ids, list) or not ticket_ids:
            return Response(
                {'error': 'Debe proporcionar una lista válida de ticket_ids.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        tickets_qs = Ticket.objects.filter(id__in=ticket_ids)
        eliminados = tickets_qs.count()
        tickets_qs.delete()
        return Response({
            'detail': f'Se eliminaron {eliminados} ticket(s) correctamente.',
            'eliminados': eliminados
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def asignar(self, request, pk=None):
        """Autoasignación o asignación a un técnico por parte de un Gestor/Administrador."""
        ticket = self.get_object()
        tecnico_id = request.data.get('tecnico_id')
        if tecnico_id:
            try:
                tecnico = CustomUser.objects.get(id=tecnico_id, rol__in=['GESTOR', 'ADMINISTRADOR'])
            except CustomUser.DoesNotExist:
                return Response(
                    {'error': 'Técnico no encontrado o no autorizado.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            tecnico = request.user

        ticket.tecnico_asignado = tecnico
        if ticket.estado == Ticket.Estado.ABIERTO:
            ticket.estado = Ticket.Estado.EN_PROCESO
        ticket.save()

        Comentario.objects.create(
            ticket=ticket,
            autor=request.user,
            mensaje=f"📌 Solicitud asignada al técnico: {tecnico.get_full_name() or tecnico.username} vía API REST.",
            es_interno=True
        )
        return Response(TicketSerializer(ticket, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def cambiar_estado(self, request, pk=None):
        """Cambio de estado por parte de un Gestor/Administrador con nota opcional."""
        ticket = self.get_object()
        nuevo_estado = request.data.get('estado')
        nota_tecnica = request.data.get('nota_tecnica', '').strip()
        es_interno = bool(request.data.get('es_interno', True))

        if nuevo_estado not in dict(Ticket.Estado.choices):
            return Response({'error': 'Estado no válido.'}, status=status.HTTP_400_BAD_REQUEST)

        ticket.estado = nuevo_estado
        ticket.save()

        Comentario.objects.create(
            ticket=ticket,
            autor=request.user,
            mensaje=f"🔄 Estado actualizado a: {ticket.get_estado_display()}.\n{nota_tecnica}".strip(),
            es_interno=es_interno
        )

        return Response(TicketSerializer(ticket, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def agregar_comentario(self, request, pk=None):
        """Agrega un comentario al ticket respetando confidencialidad de notas internas."""
        ticket = self.get_object()
        mensaje = request.data.get('mensaje', '').strip()
        if not mensaje:
            return Response({'error': 'El mensaje es requerido.'}, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        es_gestor = user.is_gestor or user.is_admin_rol
        es_interno = bool(request.data.get('es_interno', False)) if es_gestor else False

        comentario = Comentario.objects.create(
            ticket=ticket,
            autor=user,
            mensaje=mensaje,
            es_interno=es_interno
        )
        return Response(ComentarioSerializer(comentario).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def agendar_cita(self, request, pk=None):
        """
        Agenda una visita técnica a domicilio cuando el ticket no puede resolverse en línea.
        - Gestor / Admin: la cita queda CONFIRMADA de inmediato y puede elegir técnico.
        - Usuario (propietario): solicita la cita en estado PENDIENTE indicando su domicilio.
        """
        ticket = self.get_object()
        user = request.user
        es_gestor = user.is_gestor or user.is_admin_rol

        serializer = CitaTecnicaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        tecnico = serializer.validated_data.get('tecnico')
        if not es_gestor:
            tecnico = ticket.tecnico_asignado
        elif not tecnico:
            tecnico = ticket.tecnico_asignado or user

        # Si aún no tenía técnico asignado en el ticket y se asignó uno en la cita, vincularlo
        if tecnico and not ticket.tecnico_asignado:
            ticket.tecnico_asignado = tecnico
        if ticket.estado == Ticket.Estado.ABIERTO:
            ticket.estado = Ticket.Estado.EN_PROCESO
        ticket.save()

        estado_inicial = CitaTecnica.EstadoCita.CONFIRMADA if es_gestor else CitaTecnica.EstadoCita.PENDIENTE
        cita = serializer.save(
            ticket=ticket,
            tecnico=tecnico,
            solicitada_por=user,
            estado=estado_inicial
        )

        tecnico_nombre = (tecnico.get_full_name() or tecnico.username) if tecnico else "Por asignar"
        Comentario.objects.create(
            ticket=ticket,
            autor=user,
            mensaje=(
                f"🏠 Cita técnica a domicilio {'agendada' if es_gestor else 'solicitada'} para el "
                f"{cita.fecha_visita.strftime('%d/%m/%Y')} a las {cita.hora_visita.strftime('%H:%M')}.\n"
                f"📍 Dirección: {cita.direccion}\n"
                f"🔧 Técnico: {tecnico_nombre} | Estado: {cita.get_estado_display()}"
                + (f"\n📝 Notas: {cita.notas}" if cita.notas else "")
            ),
            es_interno=False
        )
        ticket = self.get_queryset().get(pk=ticket.pk)
        return Response(TicketSerializer(ticket, context={'request': request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def actualizar_cita(self, request, pk=None):
        """
        Actualiza el estado de una cita técnica a domicilio (Confirmada, En Camino, Completada o Cancelada).
        """
        ticket = self.get_object()
        user = request.user
        es_gestor = user.is_gestor or user.is_admin_rol

        cita_id = request.data.get('cita_id')
        nuevo_estado = request.data.get('estado')
        if not cita_id or nuevo_estado not in dict(CitaTecnica.EstadoCita.choices):
            return Response({'error': 'Debe indicar cita_id y un estado de cita válido.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            cita = ticket.citas.get(id=cita_id)
        except CitaTecnica.DoesNotExist:
            return Response({'error': 'Cita no encontrada en este ticket.'}, status=status.HTTP_404_NOT_FOUND)

        if not es_gestor and nuevo_estado != CitaTecnica.EstadoCita.CANCELADA:
            return Response(
                {'error': 'Solo los Gestores Técnicos o Administradores pueden confirmar o completar una visita.'},
                status=status.HTTP_403_FORBIDDEN
            )

        cita.estado = nuevo_estado
        if es_gestor and not cita.tecnico:
            cita.tecnico = user
        cita.save()

        Comentario.objects.create(
            ticket=ticket,
            autor=user,
            mensaje=f"📅 Visita técnica #{cita.id} ({cita.fecha_visita.strftime('%d/%m/%Y')}) actualizada a: {cita.get_estado_display()}.",
            es_interno=False
        )
        ticket = self.get_queryset().get(pk=ticket.pk)
        return Response(TicketSerializer(ticket, context={'request': request}).data)


class CitaTecnicaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API REST para consultar la agenda de Citas Técnicas a Domicilio según rol RBAC.
    """
    serializer_class = CitaTecnicaSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = CitaTecnica.objects.select_related('ticket', 'tecnico', 'solicitada_por')
        if user.is_gestor or user.is_admin_rol:
            return qs
        return qs.filter(ticket__usuario_creador=user)
