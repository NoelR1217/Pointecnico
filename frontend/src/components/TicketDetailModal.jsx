import React, { useState } from 'react'

export default function TicketDetailModal({
  ticket,
  isGestorOrAdmin,
  onClose,
  onAddComment,
  onChangeState,
}) {
  const [mensaje, setMensaje] = useState('')
  const [esInterno, setEsInterno] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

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
      setError(err.message || 'Error al registrar el comentario.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      className="modal show d-block modal-dark"
      style={{ backgroundColor: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)' }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="ticket-id-pill">#{String(ticket.id).padStart(4, '0')}</span>
                <span className={`pill-priority pill-priority-${ticket.prioridad.toLowerCase()}`}>
                  {ticket.prioridad}
                </span>
                <span className={`pill-status pill-status-${ticket.estado.toLowerCase()}`}>
                  {ticket.estado_display || ticket.estado}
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
            <div
              className="p-3 rounded-3 mb-4"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 700, marginBottom: '6px' }}>
                DESCRIPCIÓN DEL REPORTE
              </div>
              <p style={{ color: '#e2e8f0', margin: 0, lineHeight: 1.6 }}>{ticket.descripcion}</p>
            </div>

            {isGestorOrAdmin && (
              <div
                className="p-3 rounded-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2"
                style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)' }}
              >
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fca5a5' }}>
                  <i className="bi bi-sliders me-1"></i> Cambiar Estado Operativo:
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
                      }}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <h6 style={{ fontWeight: 800, color: '#fff', marginBottom: '12px' }}>
              <i className="bi bi-chat-left-text-fill text-danger me-2"></i>
              Historial de Intervenciones ({ticket.comentarios?.length || 0})
            </h6>

            <div className="d-flex flex-column gap-2 mb-4" style={{ maxHeight: '240px', overflowY: 'auto' }}>
              {(!ticket.comentarios || ticket.comentarios.length === 0) ? (
                <div style={{ color: '#94a3b8', fontSize: '0.85rem', padding: '12px 0' }}>
                  Aún no hay comentarios registrados en este ticket.
                </div>
              ) : (
                ticket.comentarios.map((com) => (
                  <div
                    key={com.id}
                    className="p-3 rounded-3"
                    style={{
                      background: com.es_interno ? 'rgba(245,158,11,0.08)' : 'rgba(255,255,255,0.04)',
                      border: com.es_interno
                        ? '1px solid rgba(245,158,11,0.35)'
                        : '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#fff' }}>
                        {com.autor?.first_name || com.autor?.username}
                        {com.es_interno && (
                          <span
                            className="ms-2"
                            style={{
                              fontSize: '0.68rem',
                              background: 'rgba(245,158,11,0.2)',
                              color: '#fde047',
                              padding: '2px 7px',
                              borderRadius: '999px',
                            }}
                          >
                            Nota Interna Confidencial
                          </span>
                        )}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                        {new Date(com.timestamp).toLocaleString('es-ES')}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: '#e2e8f0', whiteSpace: 'pre-line' }}>
                      {com.mensaje}
                    </p>
                  </div>
                ))
              )}
            </div>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSendComment}>
              <div className="mb-2">
                <label className="form-label">Agregar Comentario</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Escribe una respuesta o diagnóstico técnico..."
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  required
                ></textarea>
              </div>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                {isGestorOrAdmin ? (
                  <label className="d-flex align-items-center gap-2" style={{ fontSize: '0.82rem', color: '#fcd34d', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={esInterno}
                      onChange={(e) => setEsInterno(e.target.checked)}
                      style={{ accentColor: '#f59e0b' }}
                    />
                    Marcar como Nota Técnica Interna (invisible al usuario)
                  </label>
                ) : (
                  <span />
                )}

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
                  {sending ? 'Enviando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
