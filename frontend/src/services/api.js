/**
 * Cliente HTTP centralizado para consumir las APIs REST de Django (accounts y tickets).
 * Gestiona automáticamente TokenAuthentication (Bearer/Token), manejo de errores y JSON.
 */

const TOKEN_STORAGE_KEY = 'pointecnico_auth_token'

export function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

function extractErrorMessage(data, status) {
  if (!data) return `Error HTTP ${status}`
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  if (data.error) return data.error

  const firstKey = Object.keys(data)[0]
  if (firstKey) {
    const val = data[firstKey]
    if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${val[0]}`
    if (typeof val === 'string') return `${firstKey}: ${val}`
  }
  return `Error en la solicitud (${status})`
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'))
  return match ? decodeURIComponent(match[3]) : null
}

async function apiRequest(url, options = {}) {
  const token = getAuthToken()
  const csrfToken = getCookie('csrftoken')
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  if (token) {
    headers['Authorization'] = `Token ${token}`
  }
  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (response.status === 204) {
    return null
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await response.json()
  }

  if (!response.ok) {
    if (response.status === 401) {
      setAuthToken(null)
    }
    const err = new Error(extractErrorMessage(data, response.status))
    err.status = response.status
    err.data = data
    throw err
  }

  return data
}

export const authService = {
  async login(username, password) {
    const data = await apiRequest('/accounts/api/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    if (data?.token) setAuthToken(data.token)
    return data
  },

  async register(payload) {
    const data = await apiRequest('/accounts/api/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    if (data?.token) setAuthToken(data.token)
    return data
  },

  async logout() {
    try {
      await apiRequest('/accounts/api/logout/', { method: 'POST' })
    } finally {
      setAuthToken(null)
    }
  },

  async getMe() {
    return apiRequest('/accounts/api/me/')
  },

  async getTecnicos() {
    return apiRequest('/accounts/api/tecnicos/')
  },
}

export const categoriasService = {
  async list() {
    const data = await apiRequest('/api/categorias/')
    return data?.results || data || []
  },

  async create(payload) {
    return apiRequest('/api/categorias/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}

export const ticketsService = {
  async list(params = {}) {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== 'TODOS' && value !== 'TODAS') {
        query.set(key, value)
      }
    })
    const qs = query.toString()
    const data = await apiRequest(`/api/tickets/${qs ? `?${qs}` : ''}`)
    return data?.results || data || []
  },

  async retrieve(ticketId) {
    return apiRequest(`/api/tickets/${ticketId}/`)
  },

  async getStats() {
    return apiRequest('/api/tickets/estadisticas/')
  },

  async create(payload) {
    return apiRequest('/api/tickets/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async asignar(ticketId, tecnicoId = null) {
    return apiRequest(`/api/tickets/${ticketId}/asignar/`, {
      method: 'POST',
      body: JSON.stringify(tecnicoId ? { tecnico_id: tecnicoId } : {}),
    })
  },

  async cambiarEstado(ticketId, estado, notaTecnica = '', esInterno = true) {
    return apiRequest(`/api/tickets/${ticketId}/cambiar_estado/`, {
      method: 'POST',
      body: JSON.stringify({
        estado,
        nota_tecnica: notaTecnica,
        es_interno: esInterno,
      }),
    })
  },

  async agregarComentario(ticketId, mensaje, esInterno = false) {
    return apiRequest(`/api/tickets/${ticketId}/agregar_comentario/`, {
      method: 'POST',
      body: JSON.stringify({ mensaje, es_interno: esInterno }),
    })
  },

  async agendarCita(ticketId, payload) {
    return apiRequest(`/api/tickets/${ticketId}/agendar_cita/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async actualizarCita(ticketId, citaId, estado) {
    return apiRequest(`/api/tickets/${ticketId}/actualizar_cita/`, {
      method: 'POST',
      body: JSON.stringify({ cita_id: citaId, estado }),
    })
  },

  async remove(ticketId) {
    return apiRequest(`/api/tickets/${ticketId}/`, {
      method: 'DELETE',
    })
  },

  async bulkRemove(ticketIds) {
    return apiRequest('/api/tickets/eliminar-lote/', {
      method: 'POST',
      body: JSON.stringify({ ticket_ids: ticketIds }),
    })
  },
}
