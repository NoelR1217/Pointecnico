from django.http import HttpResponse
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView


class OpenAPISchemaAPIView(APIView):
    """
    Documentación formal OpenAPI 3.0.3 para las APIs REST de PoinTécnico (Apps: accounts y tickets).
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        schema = {
            "openapi": "3.0.3",
            "info": {
                "title": "PoinTécnico REST API",
                "version": "1.0.0",
                "description": (
                    "Documentación oficial de los servicios RESTful desarrollados con Django REST Framework "
                    "para las aplicaciones modulares `accounts` (Autenticación, Token y RBAC) y `tickets` "
                    "(Gestión CRUD de Incidencias, Categorías, Comentarios y Métricas)."
                ),
            },
            "servers": [
                {"url": "http://localhost:8000", "description": "Backend Django (Docker / Local)"},
                {"url": "http://localhost:5173", "description": "Proxy Frontend Vite.js"},
            ],
            "tags": [
                {"name": "Accounts - Autenticación y RBAC", "description": "Registro, Login con Token, Perfil y Técnicos"},
                {"name": "Tickets - CRUD e Incidencias", "description": "Operaciones CRUD, estadísticas y flujos técnicos"},
                {"name": "Categorías", "description": "Catálogo de clasificación de incidencias"},
            ],
            "components": {
                "securitySchemes": {
                    "TokenAuth": {
                        "type": "apiKey",
                        "in": "header",
                        "name": "Authorization",
                        "description": "Formato: `Token <tu_token_drf>` obtenido en /accounts/api/login/"
                    },
                    "SessionAuth": {
                        "type": "apiKey",
                        "in": "cookie",
                        "name": "sessionid"
                    }
                },
                "schemas": {
                    "LoginRequest": {
                        "type": "object",
                        "required": ["username", "password"],
                        "properties": {
                            "username": {"type": "string", "example": "tecnico_carlos"},
                            "password": {"type": "string", "example": "admin1234"}
                        }
                    },
                    "RegisterRequest": {
                        "type": "object",
                        "required": ["username", "email", "password", "password_confirm"],
                        "properties": {
                            "username": {"type": "string", "example": "nuevo_usuario"},
                            "first_name": {"type": "string", "example": "María"},
                            "last_name": {"type": "string", "example": "Pérez"},
                            "email": {"type": "string", "format": "email", "example": "maria.perez@gmail.com"},
                            "telefono": {"type": "string", "example": "+58 412-5550101"},
                            "departamento": {"type": "string", "example": "Contabilidad"},
                            "password": {"type": "string", "example": "Segura2026*"},
                            "password_confirm": {"type": "string", "example": "Segura2026*"}
                        }
                    },
                    "TicketCreateRequest": {
                        "type": "object",
                        "required": ["titulo", "descripcion", "categoria"],
                        "properties": {
                            "titulo": {"type": "string", "example": "Error al conectar VPN corporativa"},
                            "descripcion": {"type": "string", "example": "Fallo TLS handshake al iniciar cliente OpenVPN."},
                            "prioridad": {"type": "string", "enum": ["BAJA", "MEDIA", "ALTA", "CRITICA"], "example": "ALTA"},
                            "categoria": {"type": "integer", "example": 2}
                        }
                    },
                    "CambiarEstadoRequest": {
                        "type": "object",
                        "required": ["estado"],
                        "properties": {
                            "estado": {"type": "string", "enum": ["ABIERTO", "EN_PROCESO", "RESUELTO", "CERRADO"]},
                            "nota_tecnica": {"type": "string", "example": "Se renovó certificado SSL del cliente."},
                            "es_interno": {"type": "boolean", "default": True}
                        }
                    },
                    "ComentarioRequest": {
                        "type": "object",
                        "required": ["mensaje"],
                        "properties": {
                            "mensaje": {"type": "string", "example": "Por favor reiniciar el router y confirmar."},
                            "es_interno": {"type": "boolean", "default": False}
                        }
                    }
                }
            },
            "paths": {
                "/accounts/api/login/": {
                    "post": {
                        "tags": ["Accounts - Autenticación y RBAC"],
                        "summary": "Iniciar sesión y obtener Token DRF",
                        "description": "Autentica por username o correo (@gmail.com/@hotmail.com) y devuelve Token + perfil RBAC. Protegido con ScopedRateThrottle (15 req/min).",
                        "requestBody": {"required": True, "content": {"application/json": {"schema": {"$ref": "#/components/schemas/LoginRequest"}}}},
                        "responses": {
                            "200": {"description": "Autenticación exitosa con Token y datos del usuario"},
                            "401": {"description": "Credenciales inválidas"}
                        }
                    }
                },
                "/accounts/api/register/": {
                    "post": {
                        "tags": ["Accounts - Autenticación y RBAC"],
                        "summary": "Registrar nuevo solicitante (Rol USUARIO)",
                        "description": "Valida dominio obligatorio @gmail.com o @hotmail.com, valida fortaleza de clave y asigna rol USUARIO estrictamente.",
                        "requestBody": {"required": True, "content": {"application/json": {"schema": {"$ref": "#/components/schemas/RegisterRequest"}}}},
                        "responses": {
                            "201": {"description": "Usuario creado y autenticado con Token"},
                            "400": {"description": "Error de validación de dominio o contraseña"}
                        }
                    }
                },
                "/accounts/api/logout/": {
                    "post": {
                        "tags": ["Accounts - Autenticación y RBAC"],
                        "summary": "Cerrar sesión y revocar Token",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Token eliminado y sesión cerrada"}}
                    }
                },
                "/accounts/api/me/": {
                    "get": {
                        "tags": ["Accounts - Autenticación y RBAC"],
                        "summary": "Obtener perfil y rol RBAC actual",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Perfil del usuario autenticado"}, "401": {"description": "No autenticado"}}
                    }
                },
                "/accounts/api/tecnicos/": {
                    "get": {
                        "tags": ["Accounts - Autenticación y RBAC"],
                        "summary": "Listar técnicos (Gestores y Administradores)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Lista de técnicos activos"}}
                    }
                },
                "/accounts/api/users/": {
                    "get": {
                        "tags": ["Accounts - Autenticación y RBAC"],
                        "summary": "CRUD administrativo de usuarios (Solo ADMINISTRADOR)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Listado de usuarios"}, "403": {"description": "Requiere rol ADMINISTRADOR"}}
                    }
                },
                "/api/tickets/": {
                    "get": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Listar tickets según rol RBAC",
                        "description": "Soporta paginación (15 ítems) y filtros: ?estado=, ?prioridad=, ?categoria=, ?vista=sin_asignar|mis_tickets, ?search=.",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Listado paginado de tickets"}, "401": {"description": "Autenticación requerida"}}
                    },
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Crear una nueva incidencia",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "requestBody": {"required": True, "content": {"application/json": {"schema": {"$ref": "#/components/schemas/TicketCreateRequest"}}}},
                        "responses": {"201": {"description": "Ticket creado"}}
                    }
                },
                "/api/tickets/{id}/": {
                    "get": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Obtener detalle de un ticket",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "responses": {"200": {"description": "Detalle del ticket"}, "403": {"description": "Sin acceso a ticket ajeno"}}
                    },
                    "patch": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Actualizar campos del ticket",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "responses": {"200": {"description": "Ticket actualizado"}}
                    },
                    "delete": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Eliminar ticket (Solo GESTOR o ADMINISTRADOR)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "responses": {"204": {"description": "Ticket eliminado"}, "403": {"description": "Acceso denegado"}}
                    }
                },
                "/api/tickets/estadisticas/": {
                    "get": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Métricas en tiempo real del panel",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Totales por estado y asignación"}}
                    }
                },
                "/api/tickets/eliminar-lote/": {
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Eliminación masiva en lote (Solo GESTOR/ADMIN)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Tickets eliminados en lote"}, "403": {"description": "Acceso denegado"}}
                    }
                },
                "/api/tickets/{id}/asignar/": {
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Autoasignarse o asignar técnico (Solo GESTOR/ADMIN)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "responses": {"200": {"description": "Técnico asignado y paso a EN_PROCESO"}, "403": {"description": "Solo Gestor/Admin"}}
                    }
                },
                "/api/tickets/{id}/cambiar_estado/": {
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Cambiar estado de incidencia (Solo GESTOR/ADMIN)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "requestBody": {"required": True, "content": {"application/json": {"schema": {"$ref": "#/components/schemas/CambiarEstadoRequest"}}}},
                        "responses": {"200": {"description": "Estado actualizado"}}
                    }
                },
                "/api/tickets/{id}/agregar_comentario/": {
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Agregar comentario o nota técnica interna",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "requestBody": {"required": True, "content": {"application/json": {"schema": {"$ref": "#/components/schemas/ComentarioRequest"}}}},
                        "responses": {"201": {"description": "Comentario registrado"}}
                    }
                },
                "/api/tickets/{id}/agendar_cita/": {
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Agendar visita técnica a domicilio (si no se resuelve en línea)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "responses": {"201": {"description": "Cita técnica programada"}}
                    }
                },
                "/api/tickets/{id}/actualizar_cita/": {
                    "post": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Actualizar estado de cita presencial (Confirmada, En Camino, Completada, Cancelada)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "parameters": [{"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                        "responses": {"200": {"description": "Estado de cita actualizado"}}
                    }
                },
                "/api/citas/": {
                    "get": {
                        "tags": ["Tickets - CRUD e Incidencias"],
                        "summary": "Consultar agenda de citas técnicas a domicilio según RBAC",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"200": {"description": "Listado de citas técnicas"}}
                    }
                },
                "/api/categorias/": {
                    "get": {
                        "tags": ["Categorías"],
                        "summary": "Listar categorías activas de soporte",
                        "responses": {"200": {"description": "Lista de categorías"}}
                    },
                    "post": {
                        "tags": ["Categorías"],
                        "summary": "Crear categoría (Solo GESTOR/ADMIN)",
                        "security": [{"TokenAuth": []}, {"SessionAuth": []}],
                        "responses": {"201": {"description": "Categoría creada"}, "403": {"description": "Acceso denegado"}}
                    }
                }
            }
        }
        return Response(schema)


class SwaggerUIView(APIView):
    """
    Interfaz interactiva Swagger UI / OpenAPI 3 para probar las APIs REST de PoinTécnico.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        html = """<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PoinTécnico | Documentación API REST (OpenAPI / Swagger)</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
  <style>
    body { margin: 0; background: #0b0b0b; font-family: system-ui, -apple-system, sans-serif; }
    .pt-doc-header {
      background: linear-gradient(135deg, #111111 0%, #1c0b0b 100%);
      border-bottom: 2px solid #dc2626;
      padding: 16px 28px;
      color: #ffffff;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .pt-doc-header h1 { margin: 0; font-size: 1.2rem; font-weight: 800; }
    .pt-doc-header span.red { color: #ef4444; }
    .pt-doc-actions a {
      color: #fff; text-decoration: none; font-size: 0.85rem; font-weight: 700;
      padding: 7px 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2);
      margin-left: 8px; display: inline-block;
    }
    .pt-doc-actions a.primary { background: #dc2626; border-color: #dc2626; }
    .swagger-ui { background: #ffffff; max-width: 1280px; margin: 24px auto; border-radius: 14px; padding: 16px; box-shadow: 0 12px 40px rgba(0,0,0,0.45); }
  </style>
</head>
<body>
  <div class="pt-doc-header">
    <div>
      <h1>Poin<span class="red">Técnico</span> &bull; Documentación Oficial de APIs REST (DRF + OpenAPI 3.0)</h1>
      <div style="font-size: 0.82rem; color: #cbd5e1; margin-top: 4px;">
        Esquema JSON disponible en <code>/api/schema/</code> &bull; Seguridad: TokenAuth &amp; SessionAuth + RBAC
      </div>
    </div>
    <div class="pt-doc-actions">
      <a href="/api/schema/" target="_blank">Ver JSON OpenAPI</a>
      <a href="http://localhost:5173" class="primary">Abrir Frontend Vite.js</a>
    </div>
  </div>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function() {
      SwaggerUIBundle({
        url: '/api/schema/',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis]
      });
    };
  </script>
</body>
</html>"""
        return HttpResponse(html)
