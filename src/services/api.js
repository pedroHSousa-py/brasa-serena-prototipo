const base = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '')
const requests = new Map()
const statusMessage = {
  401: 'Sessão expirada ou credenciais inválidas. Entre novamente.',
  403: 'Você não tem permissão para esta operação.',
  404: 'Recurso indisponível nesta versão do servidor de homologação.',
  500: 'O servidor encontrou um erro inesperado.',
  502: 'Servidor de homologação temporariamente indisponível.',
  503: 'Servidor de homologação temporariamente indisponível.',
}
function errorDetail(detail, status) {
  const message = typeof detail === 'string' ? detail : detail?.message
  return message && !/^(Not Found|Unauthorized|Forbidden|Internal Server Error|Bad Gateway|Service Unavailable)$/i.test(message)
    ? message : statusMessage[status]
}
const native = import.meta.env.MODE === 'operations' && window.__TAURI_INTERNALS__
export const nativeOperations = Boolean(native)
export const invokeOperation = (command, data) => native.invoke(command, data)

async function nativeRequest(path, method, body, headers) {
  if (path === '/manager/auth/login' && method === 'POST') return invokeOperation('login', body)
  if (path === '/manager/auth/verify' && method === 'POST') return invokeOperation('verify_staff', body)
  if (path === '/manager/workforce/invites/accept' && method === 'POST') return invokeOperation('accept_staff_invite', body)
  if (path === '/manager/auth/logout' && method === 'POST') return invokeOperation('logout')
  const binary = body instanceof Blob
  const result = await invokeOperation('operations_request', {
    path, method, body: binary || body === undefined ? null : body,
    binary: binary ? Array.from(new Uint8Array(await body.arrayBuffer())) : null,
    idempotencyKey: headers?.['Idempotency-Key'] ?? null,
  })
  if (result.status >= 200 && result.status < 300) return result.body
  const detail = result.body?.detail
  throw new ApiError(errorDetail(detail, result.status) || 'Não foi possível concluir a operação.', result.status, detail)
}

export class ApiError extends Error {
  constructor(message, status = 0, detail = null) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

async function send(path, { method, body, headers }) {
  if (native) {
    try { return await nativeRequest(path, method, body, headers) }
    catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError(typeof error === 'string' ? error : 'Conexão nativa indisponível.')
    }
  }
  const controller = new AbortController()
  const binary = body instanceof Blob
  const timeout = setTimeout(() => controller.abort(), binary ? 30000 : 8000)
  try {
    const response = await fetch(base + path, {
      method, credentials: 'include', signal: controller.signal,
      headers: { ...(body === undefined ? {} : { 'Content-Type': binary ? 'application/octet-stream' : 'application/json' }), ...headers },
      body: binary || body === undefined ? body : JSON.stringify(body),
    })
    if (response.status === 204) return null
    const result = await response.json().catch(() => null)
    if (!response.ok) {
      const detail = result?.detail
      const specific = path.startsWith('/manager/') ? errorDetail(detail, response.status)
        : typeof detail === 'string' ? detail : detail?.message
      const message = response.status === 422 ? 'Confira os dados informados e tente novamente.'
        : 'Não foi possível concluir a operação.'
      throw new ApiError(specific || message, response.status, detail)
    }
    if (result === null && path !== '/tables/session') throw new ApiError('Resposta inválida do servidor.')
    return result
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error.name === 'AbortError') throw new ApiError('O servidor demorou para responder. Tente novamente.')
    throw new ApiError('O servidor está indisponível. Tente novamente em instantes.')
  } finally {
    clearTimeout(timeout)
  }
}

export function api(path, { method = 'GET', body, headers, deduplicate = method === 'GET' } = {}) {
  if (!deduplicate) return send(path, { method, body, headers })
  const key = JSON.stringify([method, path, body])
  if (!requests.has(key)) {
    requests.set(key, send(path, { method, body, headers }).finally(() => requests.delete(key)))
  }
  return requests.get(key)
}

function socketUrl(path) {
  const url = new URL(base + path, window.location.origin)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.href
}

export const productPhotoUrl = (token) => (native ? window.brasaOperationsOrigin + '/api/v1' : base) + '/product-photos/' + encodeURIComponent(token) + '.webp'

export const orderSocketUrl = (id) => socketUrl('/ws/my-orders/' + encodeURIComponent(id))
export const managerSocketUrl = (scope) => socketUrl('/manager/ws/orders' + (scope === 'kitchen' ? '?scope=kitchen' : ''))

