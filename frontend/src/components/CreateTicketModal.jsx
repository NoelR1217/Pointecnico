import React, { useState } from 'react'

export default function CreateTicketModal({ categorias, onClose, onCreate }) {
  const [form, setForm] = useState({
    titulo: '',
    categoria: '',
    prioridad: 'MEDIA',
    descripcion: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.titulo.trim() || !form.descripcion.trim() || !form.categoria) return
    setSubmitting(true)
    setError('')
    try {
      await onCreate({
        titulo: form.titulo.trim(),
        categoria: parseInt(form.categoria, 10),
        prioridad: form.prioridad,
        descripcion: form.descripcion.trim(),
      })
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo registrar la incidencia.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="modal show d-block modal-dark"
      style={{ backgroundColor: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(6px)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <div>
              <h5
                style={{
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 800,
                  color: '#fff',
                  marginBottom: '2px',
                }}
              >
                Reportar Incidencia Técnica
              </h5>
              <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: 0 }}>
                Describe el problema para enviarlo al backend Django REST Framework
              </p>
            </div>
            <button
              type="button"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#cbd5e1',
                borderRadius: '8px',
                padding: '6px 10px',
                cursor: 'pointer',
                fontSize: '1rem',
                lineHeight: 1,
              }}
              onClick={onClose}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              {error && (
                <div className="alert alert-danger py-2 small mb-3">{error}</div>
              )}

              <div className="mb-3">
                <label className="form-label">Título Resumido *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ej: Impresora contable no responde en red"
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-6">
                  <label className="form-label">Categoría *</label>
                  <select
                    className="form-select"
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    required
                  >
                    <option value="">Seleccione...</option>
                    {categorias.map((cat) => (
                      <option key={cat.id} value={cat.id} style={{ background: '#1a1a1a', color: '#fff' }}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-6">
                  <label className="form-label">Nivel de Prioridad *</label>
                  <select
                    className="form-select"
                    value={form.prioridad}
                    onChange={(e) => setForm({ ...form, prioridad: e.target.value })}
                  >
                    <option value="BAJA" style={{ background: '#1a1a1a', color: '#fff' }}>Baja</option>
                    <option value="MEDIA" style={{ background: '#1a1a1a', color: '#fff' }}>Media</option>
                    <option value="ALTA" style={{ background: '#1a1a1a', color: '#fff' }}>Alta</option>
                    <option value="CRITICA" style={{ background: '#1a1a1a', color: '#fff' }}>Crítica</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Descripción Detallada *</label>
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Indica síntomas del fallo, equipo afectado y mensajes de error..."
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  required
                ></textarea>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#cbd5e1',
                  padding: '9px 20px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                onClick={onClose}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  background: 'linear-gradient(135deg, #dc2626, #991b1b)',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 24px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(220,38,38,0.4)',
                }}
              >
                <i className="bi bi-send-fill me-2"></i>
                {submitting ? 'Enviando...' : 'Registrar Incidencia'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
