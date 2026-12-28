const apiUrl = (
  import.meta.env.DEV
    ? import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'
    : '/api'
).replace(/\/+$/, '')

class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', payload, timeout = 10000 } = {}) {
  const options = {
    method,
    credentials: 'include',
    signal: AbortSignal.timeout(timeout),
  }

  if (payload !== undefined) {
    if (payload instanceof FormData) {
      options.body = payload
    } else {
      options.headers = { 'Content-Type': 'application/json' }
      options.body = JSON.stringify(payload)
    }
  }

  let response
  try {
    response = await fetch(`${apiUrl}/api/rag${path}`, options)
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error('The RAG service took too long to respond. Please try again.')
    }
    throw error
  }

  if (response.status === 204) {
    return null
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    const detail = Array.isArray(result.detail)
      ? result.detail.map((issue) => issue.msg).join(' ')
      : result.detail
    throw new ApiError(detail || 'The request could not be completed.', response.status)
  }

  return result
}

export function uploadRagDocument(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request('/upload', {
    method: 'POST',
    payload: formData,
    timeout: 120000,
  })
}

export function chatWithDocuments(question, conversationId = null) {
  return request('/chat', {
    method: 'POST',
    payload: { question, conversation_id: conversationId },
    timeout: 120000,
  })
}

export async function getRagConversations() {
  return request('/conversations')
}

export async function getRagConversation(conversationId) {
  return request(`/conversations/${encodeURIComponent(conversationId)}`)
}

export function deleteRagConversation(conversationId) {
  return request(`/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  })
}

export async function getRagDocuments() {
  const result = await request('/documents')
  return result.documents
}

export function deleteRagDocument(documentId) {
  return request(`/documents/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  })
}
