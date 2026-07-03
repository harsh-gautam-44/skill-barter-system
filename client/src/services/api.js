const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

let isRefreshing = false
let refreshSubscribers = []

const subscribeTokenRefresh = (callback) => {
  refreshSubscribers.push(callback)
}

const onTokenRefreshed = (newToken) => {
  refreshSubscribers.forEach((callback) => callback(newToken))
  refreshSubscribers = []
}

const refreshAccessToken = async () => {
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // send refresh token cookie
    })

    if (!res.ok) {
      throw new Error('Token refresh failed')
    }

    const data = await res.json()
    const newToken = data.data?.accessToken || data.accessToken

    if (!newToken) {
      throw new Error('No access token in refresh response')
    }

    localStorage.setItem('accessToken', newToken)
    return newToken
  } catch (error) {
    // Refresh failed - clear token but DON'T redirect (let components handle it)
    localStorage.removeItem('accessToken')
    throw error
  }
}

export const apiFetch = async (endpoint, options = {}, isRetry = false) => {
  const token = localStorage.getItem('accessToken')

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    credentials: 'include',   // always send cookies (refresh token)
    signal: options.signal,   // support AbortController for timeouts
    ...options,
  })

  // Handle 401 Unauthorized - token expired
  if (res.status === 401 && !isRetry && endpoint !== '/auth/refresh') {
    // Only attempt refresh if we had a token in the first place
    const hadToken = Boolean(token)
    
    if (!hadToken) {
      // No token to refresh - just throw the error
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message || 'Not authenticated')
    }
    
    if (!isRefreshing) {
      isRefreshing = true

      try {
        const newToken = await refreshAccessToken()
        isRefreshing = false
        onTokenRefreshed(newToken)

        // Retry the original request with new token
        return apiFetch(endpoint, options, true)
      } catch (error) {
        isRefreshing = false
        throw error
      }
    } else {
      // Another request is already refreshing the token
      // Wait for it to complete and retry with the new token
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((newToken) => {
          apiFetch(endpoint, options, true)
            .then(resolve)
            .catch(reject)
        })
      })
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Request failed')
  }

  return res.json()
}

// For Multer file uploads — does NOT set Content-Type (browser sets multipart boundary)
export const apiUpload = async (endpoint, formData, isRetry = false) => {
  const token = localStorage.getItem('accessToken')

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: { ...(token && { Authorization: `Bearer ${token}` }) },
    credentials: 'include',
    body: formData,
  })

  // Handle 401 Unauthorized - token expired
  if (res.status === 401 && !isRetry) {
    // Only attempt refresh if we had a token in the first place
    const hadToken = Boolean(token)
    
    if (!hadToken) {
      // No token to refresh - just throw the error
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message || 'Not authenticated')
    }
    
    if (!isRefreshing) {
      isRefreshing = true

      try {
        const newToken = await refreshAccessToken()
        isRefreshing = false
        onTokenRefreshed(newToken)

        // Retry the original upload with new token
        return apiUpload(endpoint, formData, true)
      } catch (error) {
        isRefreshing = false
        throw error
      }
    } else {
      // Another request is already refreshing the token
      // Wait for it to complete and retry with the new token
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((newToken) => {
          apiUpload(endpoint, formData, true)
            .then(resolve)
            .catch(reject)
        })
      })
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Upload failed')
  }

  return res.json()
}
