import React, { useState, useEffect, useCallback } from 'react'
import { useAuth } from './context/AuthContext'
import { ticketsService, categoriasService } from './services/api'
import Navbar from './components/Navbar'
import AuthView from './components/AuthView'
import StatsBanner from './components/StatsBanner'
import TicketCard from './components/TicketCard'
import CreateTicketModal from './components/CreateTicketModal'
import TicketDetailModal from './components/TicketDetailModal'

function App() {
  const { user, checkingAuth, isAuthenticated, isGestorOrAdmin } = useAuth()

  const [tickets, setTickets] = useState([])
  const [categorias, setCategorias] = useState([])
  const [stats, setStats] = useState({ total: 0, sin_asignar: 0, resueltos: 0 })
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')

  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [vistaCola, setVistaCola] = useState('todos')
  const [searchTerm, setSearchTerm] = useState('')

  const [selectedIds, setSelectedIds] = useState([])
  const [mostrarModalCrear, setMostrarModalCrear] = useState(false)
  const [ticketDetalle, setTicketDetalle] = useState(null)

  const cargarDatos = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true)
    setApiError('')
    try {
      const [ticketsData, catsData, statsData] = await Promise.all([
        ticketsService.list({
          estado: filtroEstado,
          vista: isGestorOrAdmin ? vistaCola : undefined,
          search: searchTerm.trim(),
        }),
        categoriasService.list(),
        ticketsService.getStats(),
      ])
      setTickets(ticketsData)
      setCategorias(catsData)
      setStats(statsData)
    } catch (err) {
      setApiError(err.message || 'No se pudo conectar con la API de Django REST Framework.')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, isGestorOrAdmin, filtroEstado, vistaCola, searchTerm])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const handleCrearTicket = async (payload) => {
    await ticketsService.create(payload)
    await cargarDatos()
  }

  const handleAutoasignar = async (ticketId) => {
    try {
      const updated = await ticketsService.asignar(ticketId)
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)))
      if (ticketDetalle?.id === ticketId) setTicketDetalle(updated)
      const statsData = await ticketsService.getStats()
      setStats(statsData)
    } catch (err) {
      setApiError(err.message)
    }
  }

  const handleCambiarEstado = async (ticketId, nuevoEstado) => {
    try {
      const updated = await ticketsService.cambiarEstado(
        ticketId,
        nuevoEstado,
        'Estado actualizado desde SPA Vite.js.'
      )
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)))
      if (ticketDetalle?.id === ticketId) setTicketDetalle(updated)
      const statsData = await ticketsService.getStats()
      setStats(statsData)
    } catch (err) {
      setApiError(err.message)
    }
  }

  const handleRefreshTicket = useCallback(async (ticketId) => {
    try {
      const updated = await ticketsService.retrieve(ticketId)
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)))
      setTicketDetalle((prev) => (prev && prev.id === ticketId ? updated : prev))
    } catch (err) {
      // Silenciar errores transitorios del sondeo en segundo plano
    }
  }, [])

  const handleScheduleCita = async (ticketId, payload) => {
    const updated = await ticketsService.agendarCita(ticketId, payload)
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)))
    setTicketDetalle(updated)
    const statsData = await ticketsService.getStats()
    setStats(statsData)
  }

  const handleUpdateCitaStatus = async (ticketId, citaId, estado) => {
    try {
      const updated = await ticketsService.actualizarCita(ticketId, citaId, estado)
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)))
      setTicketDetalle(updated)
    } catch (err) {
      setApiError(err.message)
    }
  }

  const handleAgregarComentario = async (ticketId, mensaje, esInterno) => {
    const newComment = await ticketsService.agregarComentario(ticketId, mensaje, esInterno)
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, comentarios: [...(t.comentarios || []), newComment] }
          : t
      )
    )
    setTicketDetalle((prev) =>
      prev && prev.id === ticketId
        ? { ...prev, comentarios: [...(prev.comentarios || []), newComment] }
        : prev
    )
  }

  const handleEliminarTicket = async (ticketId, titulo) => {
    if (!window.confirm(`¿Eliminar permanentemente el Ticket #${String(ticketId).padStart(4, '0')} ("${titulo}")?`)) {
      return
    }
    try {
      await ticketsService.remove(ticketId)
      setSelectedIds((prev) => prev.filter((id) => id !== ticketId))
      await cargarDatos()
    } catch (err) {
      setApiError(err.message)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    if (!window.confirm(`¿Confirmas eliminar permanentemente ${selectedIds.length} ticket(s) seleccionados?`)) {
      return
    }
    try {
      await ticketsService.bulkRemove(selectedIds)
      setSelectedIds([])
      await cargarDatos()
    } catch (err) {
      setApiError(err.message)
    }
  }

  const toggleSelect = (ticketId) => {
    setSelectedIds((prev) =>
      prev.includes(ticketId) ? prev.filter((id) => id !== ticketId) : [...prev, ticketId]
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0a0a0a' }}>
      <Navbar onOpenCreateModal={() => setMostrarModalCrear(true)} />

      {checkingAuth ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="text-center">
            <div className="spinner-border text-danger" role="status"></div>
            <p className="mt-3 text-secondary">Verificando sesión RBAC...</p>
          </div>
        </div>
      ) : !isAuthenticated ? (
        <AuthView />
      ) : (
        <div className="container py-4" style={{ flex: 1 }}>
          <StatsBanner stats={stats} />

          {apiError && (
            <div
              className="p-3 rounded-3 mb-4 d-flex justify-content-between align-items-center"
              style={{
                background: 'rgba(220,38,38,0.16)',
                border: '1px solid rgba(239,68,68,0.5)',
                color: '#fecaca',
              }}
            >
              <span>
                <i className="bi bi-exclamation-octagon-fill me-2"></i>
                {apiError}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-light"
                onClick={() => setApiError('')}
              >
                Cerrar
              </button>
            </div>
          )}

          {/* Barra de Eliminación en Lote (Solo Gestor / Admin) */}
          {isGestorOrAdmin && selectedIds.length > 0 && (
            <div
              className="p-3 rounded-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2"
              style={{
                background: 'linear-gradient(135deg, rgba(220,38,38,0.2), rgba(24,10,10,0.95))',
                border: '1px solid rgba(220,38,38,0.5)',
              }}
            >
              <div className="d-flex align-items-center gap-2 text-white fw-bold">
                <i className="bi bi-shield-exclamation text-danger fs-5"></i>
                <span>{selectedIds.length} ticket(s) seleccionado(s)</span>
              </div>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light"
                  onClick={() => setSelectedIds([])}
                >
                  Desmarcar
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger fw-bold"
                  onClick={handleBulkDelete}
                >
                  <i className="bi bi-trash3-fill me-1"></i> Eliminar Seleccionados
                </button>
              </div>
            </div>
          )}

          {/* Controles de Cola, Estado y Búsqueda */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
            <div className="d-flex flex-wrap gap-2">
              {isGestorOrAdmin && (
                <div className="filter-segmented">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'sin_asignar', label: 'Sin Asignar' },
                    { id: 'mis_tickets', label: 'Asignados a Mí' },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`filter-segmented-btn ${vistaCola === v.id ? 'active' : ''}`}
                      onClick={() => setVistaCola(v.id)}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="filter-segmented">
                {[
                  { id: 'TODOS', label: 'Todos los Estados' },
                  { id: 'ABIERTO', label: 'Abiertos' },
                  { id: 'EN_PROCESO', label: 'En Diagnóstico' },
                  { id: 'RESUELTO', label: 'Resueltos' },
                  { id: 'CERRADO', label: 'Cerrados' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`filter-segmented-btn ${filtroEstado === item.id ? 'active' : ''}`}
                    onClick={() => setFiltroEstado(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="d-flex align-items-center gap-2 modal-dark">
              <input
                type="search"
                className="form-control form-control-sm"
                placeholder="Buscar incidencia..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ minWidth: '210px' }}
              />
              <span style={{ fontSize: '0.82rem', color: '#94a3b8', fontWeight: 700, whiteSpace: 'nowrap' }}>
                <span style={{ color: '#fff' }}>{tickets.length}</span> ticket(s)
              </span>
            </div>
          </div>

          {/* Grid de Tickets */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: '#94a3b8' }}>
              <div className="spinner-border" role="status" style={{ color: '#dc2626' }}></div>
              <p style={{ marginTop: '16px', fontSize: '0.9rem' }}>Consultando API REST de Django...</p>
            </div>
          ) : (
            <div className="row g-4">
              {tickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  isGestorOrAdmin={isGestorOrAdmin}
                  isSelected={selectedIds.includes(ticket.id)}
                  onToggleSelect={toggleSelect}
                  onAutoasignar={handleAutoasignar}
                  onCambiarEstado={handleCambiarEstado}
                  onEliminar={handleEliminarTicket}
                  onOpenDetail={(t) => setTicketDetalle(t)}
                />
              ))}

              {tickets.length === 0 && (
                <div style={{ padding: '80px 0', textAlign: 'center', color: '#94a3b8' }}>
                  <i className="bi bi-ticket-perforated" style={{ fontSize: '3rem', display: 'block', marginBottom: '16px' }}></i>
                  <h5 style={{ color: '#e2e8f0', fontWeight: 700, marginBottom: '8px' }}>
                    No hay tickets en esta categoría
                  </h5>
                  <p style={{ fontSize: '0.875rem' }}>Prueba otro filtro o reporta una nueva incidencia.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {mostrarModalCrear && (
        <CreateTicketModal
          categorias={categorias}
          onClose={() => setMostrarModalCrear(false)}
          onCreate={handleCrearTicket}
        />
      )}

      {ticketDetalle && (
        <TicketDetailModal
          ticket={ticketDetalle}
          currentUser={user}
          isGestorOrAdmin={isGestorOrAdmin}
          onClose={() => setTicketDetalle(null)}
          onRefreshTicket={handleRefreshTicket}
          onAddComment={handleAgregarComentario}
          onChangeState={handleCambiarEstado}
          onScheduleCita={handleScheduleCita}
          onUpdateCitaStatus={handleUpdateCitaStatus}
        />
      )}

      <footer className="spa-footer">
        PoinTécnico &bull; SPA Vite.js conectada a Django REST Framework (DRF + Token RBAC) &copy; 2026
      </footer>
    </div>
  )
}

export default App
