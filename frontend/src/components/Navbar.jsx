import React from 'react'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ onOpenCreateModal }) {
  const { user, isAuthenticated, isAdmin, isGestorOrAdmin, logout } = useAuth()

  const roleBadge = () => {
    if (!user) return null
    if (isAdmin) return { label: 'Administrador', bg: 'rgba(220,38,38,0.2)', color: '#fca5a5', border: 'rgba(220,38,38,0.45)' }
    if (isGestorOrAdmin) return { label: 'Gestor Técnico', bg: 'rgba(59,130,246,0.2)', color: '#93c5fd', border: 'rgba(59,130,246,0.45)' }
    return { label: 'Usuario', bg: 'rgba(16,185,129,0.2)', color: '#6ee7b7', border: 'rgba(16,185,129,0.45)' }
  }

  const badge = roleBadge()

  return (
    <nav className="spa-navbar">
      <div className="container d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-3">
          <img
            src="/logo.jpg"
            alt="PoinTécnico Logo"
            style={{
              height: '44px',
              borderRadius: '10px',
              background: 'white',
              padding: '2px',
              border: '1px solid rgba(220,38,38,0.5)',
              boxShadow: '0 0 12px rgba(220,38,38,0.3)',
            }}
          />
          <div>
            <span
              style={{
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 800,
                fontSize: '1.3rem',
                color: '#fff',
                letterSpacing: '-0.03em',
              }}
            >
              Poin<span style={{ color: '#dc2626' }}>técnico</span>
            </span>
            <span
              style={{
                display: 'block',
                fontSize: '0.72rem',
                color: 'rgba(255,255,255,0.45)',
                marginTop: '-2px',
                fontWeight: 600,
              }}
            >
              Gestión y Asignación de Soporte
            </span>
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {isAuthenticated && (
            <>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  padding: '6px 12px',
                }}
              >
                <i className="bi bi-person-circle" style={{ color: '#f87171' }}></i>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff' }}>
                  {user.first_name || user.username}
                </span>
                {badge && (
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: badge.bg,
                      color: badge.color,
                      border: `1px solid ${badge.border}`,
                    }}
                  >
                    {badge.label}
                  </span>
                )}
              </div>

              <button
                type="button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  background: 'linear-gradient(135deg, #dc2626, #991b1b)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '9px 16px',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(220,38,38,0.4)',
                }}
                onClick={onOpenCreateModal}
              >
                <i className="bi bi-plus-lg"></i>
                <span>Reportar Incidencia</span>
              </button>
            </>
          )}

          <a
            href="http://localhost:8000/api/docs/"
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255,255,255,0.05)',
              color: '#e2e8f0',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: '10px',
              padding: '8px 14px',
              fontWeight: 700,
              fontSize: '0.84rem',
              textDecoration: 'none',
            }}
          >
            <i className="bi bi-braces"></i> API Docs
          </a>

          <a
            href="http://localhost:8000"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255,255,255,0.05)',
              color: 'rgba(255,255,255,0.75)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '10px',
              padding: '8px 14px',
              fontWeight: 700,
              fontSize: '0.84rem',
              textDecoration: 'none',
            }}
          >
            <i className="bi bi-box-arrow-up-right"></i> Portal Web
          </a>

          {isAuthenticated && (
            <button
              type="button"
              onClick={logout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(220,38,38,0.12)',
                color: '#fca5a5',
                border: '1px solid rgba(220,38,38,0.35)',
                borderRadius: '10px',
                padding: '8px 13px',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
              title="Cerrar sesión"
            >
              <i className="bi bi-box-arrow-right"></i> Salir
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}
