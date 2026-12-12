import React, { useState, useEffect } from 'react'
import { authService } from '../services/api'

const CITA_BADGE_STYLES = {
  PENDIENTE: { bg: 'rgba(245,158,11,0.16)', color: '#fcd34d', border: 'rgba(245,158,11,0.4)' },
  CONFIRMADA: { bg: 'rgba(16,185,129,0.16)', color: '#6ee7b7', border: 'rgba(16,185,129,0.4)' },
  EN_CAMINO: { bg: 'rgba(59,130,246,0.18)', color: '#93c5fd', border: 'rgba(59,130,246,0.45)' },
  COMPLETADA: { bg: 'rgba(16,185,129,0.25)', color: '#a7f3d0', border: 'rgba(16,185,129,0.5)' },
  CANCELADA: { bg: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: 'rgba(239,68,68,0.4)' },
}

export default function TicketDetailModal({
  ticket,
  currentUser,
  isGestorOrAdmin,
  onClose,
  onRefreshTicket,
  onAddComment,
  onChangeState,
  onScheduleCita,
  onUpdateCitaStatus,
}) {
  const [activeTab, setActiveTab] = useState('chat')
  const [mensaje, setMensaje] = useState('')
  const [esInterno, setEsInterno] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const [tecnicos, setTecnicos] = useState([])
  const today = new Date().toISOString().split('T')[0]
  const [citaForm, setCitaForm] = useState({
    fecha_visita: today,
    hora_visita: '10:00',
    direccion: '',
    telefono_contacto: currentUser?.telefono || '',
    tecnico: '',
    notas: '',
  })
  const [savingCita, setSavingCita] = useState(false)
  const [citaMsg, setCitaMsg] = useState('')

  // Refresco automático en vivo del chat y citas cada 4 segundos mientras el modal esté abierto
  useEffect(() => {
    if (!ticket?.id) return
    onRefreshTicket(ticket.id)
    const intervalId = setInterval(() => {
      onRefreshTicket(ticket.id)
    }, 4000)
    return () => clearInterval(intervalId)
  }, [ticket?.id, onRefreshTicket])

  useEffect(() => {
    if (isGestorOrAdmin) {
      authService.getTecnicos().then(setTecnicos).catch(() => {})
    }
  }, [isGestorOrAdmin])

  if (!ticket) return null

  const handleSendComment = async (e) => {
    e.preventDefault()
    if (!mensaje.trim()) return
    setSending(true)
    setError('')
    try {
      await onAddComment(ticket.id, mensaje.trim(), isGestorOrAdmin ? esInterno : false)
      setMensaje('')
      setEsInterno(false)
    } catch (err) {
      setError(err.message || 'Error al enviar el mensaje.')
    } finally {
      setSending(false)
    }
  }

  const handleCreateCita = async (e) => {
    e.preventDefault()
    setSavingCita(true)
    setError('')
    setCitaMsg('')
    try {
      const payload = {
        fecha_visita: citaForm.fecha_visita,
        hora_visita: citaForm.hora_visita,
        direccion: citaForm.direccion.trim(),
        telefono_contacto: citaForm.telefono_contacto.trim(),
        notas: citaForm.notas.trim(),
      }
      if (isGestorOrAdmin && citaForm.tecnico) {
        payload.tecnico = parseInt(citaForm.tecnico, 10)
      }
      await onScheduleCita(ticket.id, payload)
      setCitaMsg(
        isGestorOrAdmin
          ? 'Visita técnica a domicilio agendada y confirmada en el historial del ticket.'
          : 'Solicitud de visita a domicilio enviada al equipo técnico.'
      )
      setCitaForm((prev) => ({ ...prev, direccion: '', notas: '' }))
    } catch (err) {
      setError(err.message || 'No se pudo programar la cita.')
    } finally {
      setSavingCita(false)
    }
  }

  const roleTag = (autor) => {
    if (!autor) return 'Usuario'
    if (autor.rol === 'ADMINISTRADOR') return 'Admin'
    if (autor.rol === 'GESTOR') return 'Técnico'
    return 'Cliente'
  }

  const citas = ticket.citas || []

  return (
    <div
      className="modal show d-block modal-dark"
      style={{ backgroundColor: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)' }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <div style={{ minWidth: 0 }}>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span className="ticket-id-pill">#{String(ticket.id).padStart(4, '0')}</span>
                <span className={`pill-priority pill-priority-${ticket.prioridad.toLowerCase()}`}>
                  {ticket.prioridad}
                </span>
                <span className={`pill-status pill-status-${ticket.estado.toLowerCase()}`}>
                  {ticket.estado_display || ticket.estado}
                </span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: '#6ee7b7',
                    background: 'rgba(16,185,129,0.12)',
                    border: '1px solid rgba(16,185,129,0.3)',
                    padding: '2px 8px',
                    borderRadius: '999px',
                  }}
                >
                  ● Chat en vivo
                </span>
              </div>
              <h5 style={{ fontWeight: 800, color: '#fff', margin: 0 }}>{ticket.titulo}</h5>
            </div>

            <button
              type="button"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#cbd5e1',
                borderRadius: '8px',
                padding: '6px 10px',
                cursor: 'pointer',
              }}
              onClick={onClose}
            >
              ✕
            </button>
          </div>

          <div className="modal-body p-4">
            {/* Resumen breve y participantes */}
            <div
              className="p-3 rounded-3 mb-3"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <div className="d-flex flex-wrap justify-content-between gap-2 mb-2" style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                <span>
                  <strong style={{ color: '#e2e8f0' }}>Solicitante:</strong>{' '}
                  {ticket.usuario_creador?.first_name || ticket.usuario_creador?.username}
                </span>
                <span>
                  <strong style={{ color: '#e2e8f0' }}>Técnico asignado:</strong>{' '}
                  {ticket.tecnico_asignado
                    ? ticket.tecnico_asignado.first_name || ticket.tecnico_asignado.username
                    : 'Sin asignar'}
                </span>
              </div>
              <p style={{ color: '#e2e8f0', margin: 0, fontSize: '0.88rem', lineHeight: 1.55 }}>
                {ticket.descripcion}
              </p>
            </div>

            {isGestorOrAdmin && (
              <div
                className="p-3 rounded-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
                style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)' }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fca5a5' }}>
                  <i className="bi bi-sliders me-1"></i> Estado del Ticket:
                </span>
                <div className="d-flex flex-wrap gap-2">
                  {['ABIERTO', 'EN_PROCESO', 'RESUELTO', 'CERRADO'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={ticket.estado === st}
                      onClick={() => onChangeState(ticket.id, st)}
                      className="btn btn-sm"
                      style={{
                        background: ticket.estado === st ? '#dc2626' : 'rgba(255,255,255,0.07)',
                        color: '#fff',
                        border: '1px solid rgba(255,255,255,0.15)',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                      }}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tabs Chat <-> Visita Técnica a Domicilio */}
            <div className="filter-segmented mb-3 w-100">
              <button
                type="button"
                className={`filter-segmented-btn flex-fill ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}
              >
                <i className="bi bi-chat-dots-fill me-1"></i>
                Chat con {isGestorOrAdmin ? 'el Cliente' : 'el Técnico'} ({ticket.comentarios?.length || 0})
              </button>
              <button
                type="button"
                className={`filter-segmented-btn flex-fill ${activeTab === 'cita' ? 'active' : ''}`}
                onClick={() => setActiveTab('cita')}
              >
                <i className="bi bi-house-gear-fill me-1"></i>
                Visita Técnica a Domicilio ({citas.length})
              </button>
            </div>

            {error && <div className="alert alert-danger py-2 small mb-3">{error}</div>}
            {citaMsg && <div className="alert alert-success py-2 small mb-3">{citaMsg}</div>}

            {activeTab === 'chat' ? (
              <>
                <div
                  className="p-3 rounded-3 mb-3 d-flex flex-column gap-2"
                  style={{
                    background: 'rgba(0,0,0,0.35)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    maxHeight: '280px',
                    overflowY: 'auto',
                  }}
                >
                  {(!ticket.comentarios || ticket.comentarios.length === 0) ? (
                    <div className="text-center py-4" style={{ color: '#94a3b8', fontSize: '0.86rem' }}>
                      <i className="bi bi-chat-square-text d-block fs-3 mb-2"></i>
                      Aún no hay mensajes. Inicia la conversación entre el técnico y el cliente aquí abajo.
                    </div>
                  ) : (
                    ticket.comentarios.map((com) => {
                      const isMine = currentUser && com.autor?.id === currentUser.id
                      return (
                        <div
                          key={com.id}
                          style={{
                            alignSelf: isMine ? 'flex-end' : 'flex-start',
                            maxWidth: '85%',
                            padding: '10px 14px',
                            borderRadius: isMine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                            background: com.es_interno
                              ? 'rgba(245,158,11,0.14)'
                              : isMine
                                ? 'rgba(220,38,38,0.24)'
                                : 'rgba(255,255,255,0.07)',
                            border: com.es_interno
                              ? '1px solid rgba(245,158,11,0.45)'
                              : isMine
                                ? '1px solid rgba(220,38,38,0.45)'
                                : '1px solid rgba(255,255,255,0.1)',
                          }}
                        >
                          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                            <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#fff' }}>
                              {isMine ? 'Tú' : com.autor?.first_name || com.autor?.username}{' '}
                              <span
                                style={{
                                  fontSize: '0.66rem',
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  background: 'rgba(255,255,255,0.1)',
                                  color: '#cbd5e1',
                                }}
                              >
                                {roleTag(com.autor)}
                              </span>
                              {com.es_interno && (
                                <span
                                  className="ms-1"
                                  style={{
                                    fontSize: '0.66rem',
                                    background: 'rgba(245,158,11,0.25)',
                                    color: '#fde047',
                                    padding: '1px 6px',
                                    borderRadius: '999px',
                                  }}
                                >
                                  Nota Interna
                                </span>
                              )}
                            </span>
                            <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                              {new Date(com.timestamp).toLocaleString('es-ES', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.86rem', color: '#f1f5f9', whiteSpace: 'pre-line' }}>
                            {com.mensaje}
                          </p>
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Aviso rápido para escalar a visita presencial */}
                <div
                  className="p-2 px-3 rounded-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
                  style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.25)', fontSize: '0.8rem' }}
                >
                  <span style={{ color: '#bfdbfe' }}>
                    <i className="bi bi-info-circle me-1"></i>
                    ¿No se logra solucionar en línea por el chat?
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-info fw-bold"
                    style={{ fontSize: '0.75rem' }}
                    onClick={() => setActiveTab('cita')}
                  >
                    <i className="bi bi-calendar-plus me-1"></i>
                    {isGestorOrAdmin ? 'Apartar Cita a Domicilio' : 'Solicitar Visita a Casa'}
                  </button>
                </div>

                <form onSubmit={handleSendComment}>
                  <div className="mb-2">
                    <textarea
                      className="form-control"
                      rows="2"
                      placeholder={
                        isGestorOrAdmin
                          ? 'Escribe indicaciones al cliente o responde su consulta...'
                          : 'Responde al técnico encargado de tu caso...'
                      }
                      value={mensaje}
                      onChange={(e) => setMensaje(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    {isGestorOrAdmin ? (
                      <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem', color: '#fcd34d', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={esInterno}
                          onChange={(e) => setEsInterno(e.target.checked)}
                          style={{ accentColor: '#f59e0b' }}
                        />
                        Nota Técnica Interna (solo visible para técnicos)
                      </label>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                        Tu respuesta le llegará al técnico en tiempo real.
                      </span>
                    )}

                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRefreshTicket(ticket.id)}
                        className="btn btn-sm btn-outline-secondary text-light"
                        title="Refrescar mensajes"
                      >
                        <i className="bi bi-arrow-clockwise"></i>
                      </button>
                      <button
                        type="submit"
                        disabled={sending}
                        style={{
                          background: 'linear-gradient(135deg, #dc2626, #991b1b)',
                          color: '#fff',
                          border: 'none',
                          padding: '8px 18px',
                          borderRadius: '10px',
                          fontWeight: 800,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                        }}
                      >
                        <i className="bi bi-send-fill me-1"></i>
                        {sending ? 'Enviando...' : 'Enviar Mensaje'}
                      </button>
                    </div>
                  </div>
                </form>
              </>
            ) : (
              <div>
                {/* Lista de citas programadas */}
                {citas.length > 0 && (
                  <div className="d-flex flex-column gap-2 mb-4">
                    {citas.map((cita) => {
                      const st = CITA_BADGE_STYLES[cita.estado] || CITA_BADGE_STYLES.PENDIENTE
                      return (
                        <div
                          key={cita.id}
                          className="p-3 rounded-3"
                          style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.1)',
                          }}
                        >
                          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                            <span style={{ fontWeight: 800, color: '#fff', fontSize: '0.9rem' }}>
                              <i className="bi bi-calendar-event text-danger me-2"></i>
                              Visita el {cita.fecha_visita} a las {String(cita.hora_visita).slice(0, 5)}
                            </span>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '3px 10px',
                                borderRadius: '999px',
                                background: st.bg,
                                color: st.color,
                                border: `1px solid ${st.border}`,
                              }}
                            >
                              {cita.estado_display}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.83rem', color: '#cbd5e1', lineHeight: 1.55 }}>
                            <div>
                              <strong>Dirección:</strong> {cita.direccion}
                            </div>
                            {cita.telefono_contacto && (
                              <div>
                                <strong>Teléfono:</strong> {cita.telefono_contacto}
                              </div>
                            )}
                            <div>
                              <strong>Técnico asignado:</strong>{' '}
                              {cita.tecnico_detalle
                                ? cita.tecnico_detalle.first_name || cita.tecnico_detalle.username
                                : 'Por confirmar'}
                            </div>
                            {cita.notas && (
                              <div>
                                <strong>Indicaciones:</strong> {cita.notas}
                              </div>
                            )}
                          </div>

                          <div className="d-flex flex-wrap gap-2 mt-3">
                            {isGestorOrAdmin && (
                              <>
                                {['CONFIRMADA', 'EN_CAMINO', 'COMPLETADA', 'CANCELADA'].map((est) => (
                                  <button
                                    key={est}
                                    type="button"
                                    disabled={cita.estado === est}
                                    onClick={() => onUpdateCitaStatus(ticket.id, cita.id, est)}
                                    className="btn btn-sm btn-outline-light"
                                    style={{ fontSize: '0.74rem' }}
                                  >
                                    {est.replace('_', ' ')}
                                  </button>
                                ))}
                              </>
                            )}
                            {!isGestorOrAdmin && !['CANCELADA', 'COMPLETADA'].includes(cita.estado) && (
                              <button
                                type="button"
                                onClick={() => onUpdateCitaStatus(ticket.id, cita.id, 'CANCELADA')}
                                className="btn btn-sm btn-outline-danger"
                                style={{ fontSize: '0.74rem' }}
                              >
                                Cancelar Cita
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Formulario para apartar nueva cita presencial */}
                <div
                  className="p-3 rounded-3"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <h6 style={{ fontWeight: 800, color: '#fff', marginBottom: '12px' }}>
                    <i className="bi bi-house-add-fill text-danger me-2"></i>
                    {isGestorOrAdmin
                      ? 'Apartar Cita para Visita Técnica a Domicilio'
                      : 'Solicitar Visita Técnica a tu Domicilio'}
                  </h6>

                  <form onSubmit={handleCreateCita}>
                    <div className="row g-2 mb-2">
                      <div className="col-6">
                        <label className="form-label">Día de la Visita *</label>
                        <input
                          type="date"
                          className="form-control"
                          min={today}
                          value={citaForm.fecha_visita}
                          onChange={(e) => setCitaForm({ ...citaForm, fecha_visita: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Hora Estimada *</label>
                        <input
                          type="time"
                          className="form-control"
                          value={citaForm.hora_visita}
                          onChange={(e) => setCitaForm({ ...citaForm, hora_visita: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-2">
                      <label className="form-label">Dirección Exacta de Domicilio *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Ej: Av. Bolívar, Edif. Centro, Piso 2, Apto 4"
                        value={citaForm.direccion}
                        onChange={(e) => setCitaForm({ ...citaForm, direccion: e.target.value })}
                        required
                      />
                    </div>

                    <div className="row g-2 mb-2">
                      <div className={isGestorOrAdmin ? 'col-6' : 'col-12'}>
                        <label className="form-label">Teléfono de Contacto</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="+58 412-0000000"
                          value={citaForm.telefono_contacto}
                          onChange={(e) => setCitaForm({ ...citaForm, telefono_contacto: e.target.value })}
                        />
                      </div>

                      {isGestorOrAdmin && (
                        <div className="col-6">
                          <label className="form-label">Técnico que Visitará</label>
                          <select
                            className="form-select"
                            value={citaForm.tecnico}
                            onChange={(e) => setCitaForm({ ...citaForm, tecnico: e.target.value })}
                          >
                            <option value="" style={{ background: '#1a1a1a', color: '#fff' }}>
                              Técnico actual ({currentUser?.username})
                            </option>
                            {tecnicos.map((tec) => (
                              <option key={tec.id} value={tec.id} style={{ background: '#1a1a1a', color: '#fff' }}>
                                {tec.first_name || tec.username} ({tec.especialidad || tec.rol})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Motivo / Herramientas o Referencias</label>
                      <textarea
                        className="form-control"
                        rows="2"
                        placeholder="Ej: No se resolvió en línea; técnico revisará cableado y router presencialmente."
                        value={citaForm.notas}
                        onChange={(e) => setCitaForm({ ...citaForm, notas: e.target.value })}
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={savingCita}
                      className="w-100"
                      style={{
                        background: 'linear-gradient(135deg, #dc2626, #991b1b)',
                        color: '#fff',
                        border: 'none',
                        padding: '10px',
                        borderRadius: '10px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      <i className="bi bi-calendar2-check-fill me-2"></i>
                      {savingCita
                        ? 'Programando cita...'
                        : isGestorOrAdmin
                          ? 'Confirmar y Apartar Cita Presencial'
                          : 'Enviar Solicitud de Cita a Domicilio'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
