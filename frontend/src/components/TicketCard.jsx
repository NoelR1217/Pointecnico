import React from 'react'

function estadoLabel(estado) {
  if (estado === 'EN_PROCESO') return 'En Diagnóstico'
  if (estado === 'ABIERTO') return 'Abierto'
  if (estado === 'RESUELTO') return 'Resuelto'
  return 'Cerrado'
}

export default function TicketCard({
  ticket,
  isGestorOrAdmin,
  isSelected,
  onToggleSelect,
  onAutoasignar,
  onCambiarEstado,
  onEliminar,
  onOpenDetail,
}) {
  return (
    <div className="col-lg-6">
      <div
        className="ticket-card-modern p-4 h-100"
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderColor: isSelected ? 'rgba(220,38,38,0.65)' : undefined,
        }}
      >
        {/* Header: Checkbox (Gestor/Admin) + ID + fecha + badges */}
        <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
          <div className="d-flex align-items-center gap-2">
            {isGestorOrAdmin && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleSelect(ticket.id)}
                title="Seleccionar ticket para acción en lote"
                style={{ width: '17px', height: '17px', accentColor: '#dc2626', cursor: 'pointer' }}
              />
            )}
            <span className="ticket-id-pill">#{String(ticket.id).padStart(4, '0')}</span>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <i className="bi bi-calendar3"></i>
              {new Date(ticket.fecha_creacion).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
            </span>
          </div>

          <div className="d-flex align-items-center gap-1">
            <span className={`pill-priority pill-priority-${ticket.prioridad.toLowerCase()}`}>
              {ticket.prioridad}
            </span>
            <span className={`pill-status pill-status-${ticket.estado.toLowerCase()}`}>
              <span
                style={{
                  display: 'inline-block',
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background:
                    ticket.estado === 'ABIERTO'
                      ? '#60a5fa'
                      : ticket.estado === 'EN_PROCESO'
                        ? '#fbbf24'
                        : ticket.estado === 'RESUELTO'
                          ? '#34d399'
                          : '#9ca3af',
                }}
              ></span>
              {estadoLabel(ticket.estado)}
            </span>
          </div>
        </div>

        {/* Título y descripción */}
        <h5
          onClick={() => onOpenDetail(ticket)}
          style={{
            fontWeight: 800,
            color: '#f8fafc',
            fontSize: '1.05rem',
            lineHeight: 1.35,
            marginBottom: '10px',
            cursor: 'pointer',
          }}
        >
          {ticket.titulo}
        </h5>

        <p style={{ color: '#cbd5e1', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '16px', flexGrow: 1 }}>
          {ticket.descripcion}
        </p>

        {/* Metadata */}
        <div className="card-meta-row mb-3" style={{ color: '#cbd5e1' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <i className="bi bi-tag-fill" style={{ color: '#dc2626' }}></i>
            <span>{ticket.categoria_detalle?.nombre || 'General'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <i className="bi bi-person-circle" style={{ color: '#94a3b8' }}></i>
            <span>{ticket.usuario_creador?.first_name || ticket.usuario_creador?.username}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <i className="bi bi-tools" style={{ color: '#94a3b8' }}></i>
            {ticket.tecnico_asignado ? (
              <span style={{ color: '#93c5fd', fontWeight: 700 }}>
                {ticket.tecnico_asignado?.first_name || ticket.tecnico_asignado?.username}
              </span>
            ) : (
              <span style={{ color: '#fde047', fontWeight: 700 }}>Sin Asignar</span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
            <i className="bi bi-chat-dots" style={{ color: '#94a3b8' }}></i>
            <span>{ticket.comentarios?.length || 0}</span>
          </div>
        </div>

        {ticket.citas?.some((c) => !['CANCELADA', 'COMPLETADA'].includes(c.estado)) && (
          <div
            className="mb-3 px-3 py-2 rounded-3 d-flex align-items-center justify-content-between"
            style={{
              background: 'rgba(16,185,129,0.1)',
              border: '1px solid rgba(16,185,129,0.35)',
              fontSize: '0.78rem',
              color: '#6ee7b7',
              fontWeight: 700,
            }}
          >
            <span>
              <i className="bi bi-house-check-fill me-2"></i>
              Visita programada:{' '}
              {ticket.citas.find((c) => !['CANCELADA', 'COMPLETADA'].includes(c.estado))?.fecha_visita}
            </span>
            <span style={{ color: '#a7f3d0' }}>
              {ticket.citas.find((c) => !['CANCELADA', 'COMPLETADA'].includes(c.estado))?.estado_display}
            </span>
          </div>
        )}

        {/* Botones de acción según RBAC */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            paddingTop: '12px',
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <button
            type="button"
            className="btn-action-modern"
            style={{
              background: 'rgba(255,255,255,0.06)',
              color: '#f8fafc',
              borderColor: 'rgba(255,255,255,0.16)',
            }}
            onClick={() => onOpenDetail(ticket)}
          >
            <i className="bi bi-chat-dots-fill"></i>
            <span>Chat / Cita</span>
          </button>

          {isGestorOrAdmin && !ticket.tecnico_asignado && (
            <button
              type="button"
              className="btn-action-modern btn-action-assign"
              onClick={() => onAutoasignar(ticket.id)}
            >
              <i className="bi bi-person-check-fill"></i>
              <span>Asignarme</span>
            </button>
          )}

          {isGestorOrAdmin && ticket.estado === 'ABIERTO' && (
            <button
              type="button"
              className="btn-action-modern btn-action-diagnose"
              onClick={() => onCambiarEstado(ticket.id, 'EN_PROCESO')}
            >
              <i className="bi bi-gear-fill"></i>
              <span>Iniciar Diagnóstico</span>
            </button>
          )}

          {isGestorOrAdmin && ticket.estado !== 'RESUELTO' && ticket.estado !== 'CERRADO' && (
            <button
              type="button"
              className="btn-action-modern btn-action-resolve"
              onClick={() => onCambiarEstado(ticket.id, 'RESUELTO')}
            >
              <i className="bi bi-check2-circle"></i>
              <span>Marcar Resuelto</span>
            </button>
          )}

          {isGestorOrAdmin && (
            <button
              type="button"
              className="btn-action-modern btn-action-delete-spa"
              onClick={() => onEliminar(ticket.id, ticket.titulo)}
              title="Eliminar ticket permanentemente"
            >
              <i className="bi bi-trash3-fill"></i>
              <span>Eliminar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
