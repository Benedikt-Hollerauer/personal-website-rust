/**
 * Utility functions for making authenticated API requests to Loco.rs backend
 */

/**
 * Get the stored auth token
 */
export function getAuthToken(): string | null {
  return localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

/**
 * Make an authenticated API request with JWT token
 */
export async function fetchAuthenticated(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getAuthToken()

  if (!token) {
    throw new Error('No authentication token found')
  }

  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${token}`)

  // do not override Content-Type when sending FormData so the browser
  // can set the correct boundary
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  return fetch(url, {
    ...options,
    headers,
  })
}

/**
 * Save the display order of `items` (1-based, in array order) via
 * PATCH `${base}/${id}`. Throws if any request fails.
 */
export async function saveOrder(base: string, items: { id: number }[]): Promise<void> {
  const res = await Promise.all(
    items.map((it, i) =>
      fetchAuthenticated(`${base}/${it.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ order: i + 1 }),
      })
    )
  )
  if (res.some((r) => !r.ok)) throw new Error('Failed to save order')
}

/**
 * Upload a file to the backend storage service. The `category` is used to
 * partition files on disk (e.g. "skills" or "resources"). The returned
 * object contains a `url` which can be stored in the database and later used
 * by clients to fetch the file.
 */
export async function uploadFile(
  category: string,
  file: File
): Promise<{ url: string }> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetchAuthenticated(`/api/upload?category=${encodeURIComponent(
    category
  )}`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error('File upload failed')
  }

  return response.json()
}

/** A project's key points in order. The API sorts their keys as text (point_1, point_10, point_2). */
export function keyPointList(keyPoints: Record<string, string> | null): string[] {
  return Object.entries(keyPoints ?? {})
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([, point]) => point)
}
