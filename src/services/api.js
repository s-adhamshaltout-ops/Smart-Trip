const API_URL = '/api'

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (response.status === 204) {
    return null
  }

  const data = await response.json()

  if (!response.ok) {
    const error = new Error(
      data.message || `Request failed with status ${response.status}`,
    )

    error.status = response.status
    error.data = data

    throw error
  }

  return data
}

export const api = {
  getTrip() {
    return request('/trip')
  },

  saveMutation(mutation) {
    return request('/trip/mutations', {
      method: 'POST',
      body: JSON.stringify(mutation),
    })
  },

  syncMutations(mutations) {
    return request('/trip/sync', {
      method: 'POST',
      body: JSON.stringify({ mutations }),
    })
  },
}