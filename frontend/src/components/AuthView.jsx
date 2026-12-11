import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const DEMO_ACCOUNTS = [
  { label: 'Admin', username: 'admin', password: 'admin123', roleColor: '#dc2626', hint: 'Control Global' },
  { label: 'Gestor Carlos', username: 'tecnico_carlos', password: 'gestor123', roleColor: '#2563eb', hint: 'Soporte Redes' },
  { label: 'Gestor Laura', username: 'tecnica_laura', password: 'gestor123', roleColor: '#2563eb', hint: 'Soporte Software' },
  { label: 'Usuario Ana', username: 'empleado_ana', password: 'usuario123', roleColor: '#059669', hint: 'Solicitante' },
]

export default function AuthView() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [loginForm, setLoginForm] = useState({ username: '', password: '' })
  const [regForm, setRegForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    departamento: '',
    telefono: '',
    password: '',
    password_confirm: '',
  })

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(loginForm.username, loginForm.password)
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickDemoLogin = async (username, password) => {
    setError('')
    setLoading(true)
    try {
      await login(username, password)
    } catch (err) {
      setError(err.message || 'Error al conectar con la API de autenticación.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const email = regForm.email.trim().toLowerCase()
    const domain = email.split('@')[1] || ''
    if (!['gmail.com', 'hotmail.com'].includes(domain)) {
      setError('Solo se permiten correos institucionales o personales con dominio @gmail.com o @hotmail.com.')
      return
    }
    if (regForm.password !== regForm.password_confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    try {
      await register(regForm)
    } catch (err) {
      setError(err.message || 'No se pudo completar el registro.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container py-5" style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
      <div className="row g-4 align-items-center w-100 justify-content-center">
        {/* Columna izquierda: Presentación y consejos */}
        <div className="col-lg-5">
          <div className="spa-banner p-4">
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(220,38,38,0.14)',
                border: '1px solid rgba(220,38,38,0.35)',
                color: '#fca5a5',
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                marginBottom: '14px',
              }}
            >
              <i className="bi bi-shield-lock-fill"></i> Acceso Seguro API REST (Token + RBAC)
            </span>

            <h2
              style={{
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 900,
                color: '#fff',
                fontSize: '1.9rem',
                lineHeight: 1.2,
                marginBottom: '12px',
              }}
            >
              Soporte Técnico <span style={{ color: '#ef4444' }}>Centralizado</span>
            </h2>

            <p style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.65, marginBottom: '20px' }}>
              Esta interfaz en Vite.js + React consume directamente los servicios RESTful protegidos de
              Django REST Framework mediante autenticación por Token y control de acceso basado en roles.
            </p>

            <div className="d-flex flex-column gap-2" style={{ fontSize: '0.84rem', color: '#e2e8f0' }}>
              <div className="d-flex align-items-start gap-2">
                <i className="bi bi-check-circle-fill text-danger mt-1"></i>
                <span>Reporta incidencias por prioridad y sigue cada cambio de estado en vivo.</span>
              </div>
              <div className="d-flex align-items-start gap-2">
                <i className="bi bi-check-circle-fill text-danger mt-1"></i>
                <span>Registro estricto validado para correos <strong>@gmail.com</strong> y <strong>@hotmail.com</strong>.</span>
              </div>
              <div className="d-flex align-items-start gap-2">
                <i className="bi bi-check-circle-fill text-danger mt-1"></i>
                <span>Notas técnicas internas visibles únicamente para Gestores y Administradores.</span>
              </div>
            </div>

            <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px' }}>
                Acceso Rápido para Pruebas (Demo RBAC)
              </div>
              <div className="d-flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemoLogin(acc.username, acc.password)}
                    style={{
                      background: 'rgba(255,255,255,0.04)',
                      border: `1px solid ${acc.roleColor}`,
                      color: '#f8fafc',
                      borderRadius: '10px',
                      padding: '6px 12px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                    title={`Iniciar como ${acc.username} / ${acc.password} (${acc.hint})`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha: Formulario Login / Registro */}
        <div className="col-lg-5">
          <div className="ticket-card-modern p-4">
            <div className="filter-segmented mb-4 w-100 justify-content-center">
              <button
                type="button"
                className={`filter-segmented-btn flex-fill ${mode === 'login' ? 'active' : ''}`}
                onClick={() => { setMode('login'); setError('') }}
              >
                <i className="bi bi-box-arrow-in-right me-1"></i> Iniciar Sesión
              </button>
              <button
                type="button"
                className={`filter-segmented-btn flex-fill ${mode === 'register' ? 'active' : ''}`}
                onClick={() => { setMode('register'); setError('') }}
              >
                <i className="bi bi-person-plus-fill me-1"></i> Crear Cuenta
              </button>
            </div>

            {error && (
              <div
                className="p-3 rounded-3 mb-3"
                style={{
                  background: 'rgba(220,38,38,0.16)',
                  border: '1px solid rgba(239,68,68,0.5)',
                  color: '#fecaca',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                }}
              >
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                {error}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="modal-dark">
                <div className="mb-3">
                  <label className="form-label">Usuario o Correo Electrónico *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: tecnico_carlos o carlos.soporte@gmail.com"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label">Contraseña *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="••••••••"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-100"
                  style={{
                    background: 'linear-gradient(135deg, #dc2626, #991b1b)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 4px 16px rgba(220,38,38,0.4)',
                  }}
                >
                  {loading ? 'Autenticando...' : 'Ingresar al Sistema'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="modal-dark">
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label">Nombre</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nombre"
                      value={regForm.first_name}
                      onChange={(e) => setRegForm({ ...regForm, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Apellido</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Apellido"
                      value={regForm.last_name}
                      onChange={(e) => setRegForm({ ...regForm, last_name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label">Usuario *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="usuario.soporte"
                      value={regForm.username}
                      onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Departamento</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej: Finanzas"
                      value={regForm.departamento}
                      onChange={(e) => setRegForm({ ...regForm, departamento: e.target.value })}
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">Correo (@gmail.com o @hotmail.com) *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="tu.correo@gmail.com"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label">Contraseña *</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Mínimo 6 caracteres"
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Confirmar *</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Repite contraseña"
                      value={regForm.password_confirm}
                      onChange={(e) => setRegForm({ ...regForm, password_confirm: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-100"
                  style={{
                    background: 'linear-gradient(135deg, #dc2626, #991b1b)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 4px 16px rgba(220,38,38,0.4)',
                  }}
                >
                  {loading ? 'Creando cuenta...' : 'Registrarme y Entrar'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
