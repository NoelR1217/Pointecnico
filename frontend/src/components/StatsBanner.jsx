import React from 'react'
import { useAuth } from '../context/AuthContext'

export default function StatsBanner({ stats }) {
  const { isGestorOrAdmin, user } = useAuth()

  return (
    <div className="spa-banner mb-4">
      <div className="row align-items-center justify-content-between g-3">
        <div className="col-lg-8">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              background: 'rgba(220,38,38,0.12)',
              border: '1px solid rgba(220,38,38,0.3)',
              color: '#f87171',
              padding: '4px 14px',
              borderRadius: '999px',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              marginBottom: '14px',
            }}
          >
            <i className="bi bi-activity"></i>
            {isGestorOrAdmin ? 'Mesa de Soporte y Asignación API' : 'Portal de Mis Incidencias API'}
          </span>

          <h2
            style={{
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 900,
              color: '#fff',
              fontSize: '2rem',
              letterSpacing: '-0.04em',
              marginBottom: '10px',
            }}
          >
            Centro de Gestión y Soporte Técnico
          </h2>

          <p style={{ color: '#cbd5e1', fontSize: '0.96rem', lineHeight: 1.65, margin: 0 }}>
            {isGestorOrAdmin
              ? `Sesión activa como ${user?.first_name || user?.username}. Monitoreo en tiempo real, asignación técnica, notas internas confidenciales y depuración segura vía Django REST Framework.`
              : `Bienvenido ${user?.first_name || user?.username}. Aquí puedes consultar tus solicitudes registradas, crear nuevos reportes y chatear con el técnico asignado.`}
          </p>
        </div>

        <div className="col-lg-4 text-lg-end">
          <div className="banner-stat-box d-inline-flex gap-4">
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.5px' }}>
                Total Tickets
              </div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontSize: '1.8rem', fontWeight: 900, color: '#fff', lineHeight: 1 }}>
                {stats.total}
              </div>
            </div>
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '20px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#fbbf24', letterSpacing: '0.5px' }}>
                Sin Asignar
              </div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontSize: '1.8rem', fontWeight: 900, color: '#fcd34d', lineHeight: 1 }}>
                {stats.sin_asignar}
              </div>
            </div>
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '20px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#34d399', letterSpacing: '0.5px' }}>
                Resueltos
              </div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontSize: '1.8rem', fontWeight: 900, color: '#6ee7b7', lineHeight: 1 }}>
                {stats.resueltos}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
