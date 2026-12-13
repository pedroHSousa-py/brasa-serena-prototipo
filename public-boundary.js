const uuid = '[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}'
const publicReads = new RegExp('^/api/v1/(?:categories|products(?:/' + uuid
  + ')?|settings/public|orders(?:/' + uuid + ')?|tables/session|tabs/' + uuid
  + '|product-photos/[a-zA-Z0-9_-]+\\.webp|club(?:/account)?)$')
const publicWrites = new RegExp('^/api/v1/(?:orders(?:/session|/quote)?|tables/session|tabs/' + uuid
  + '/requests|beta/feedback|club/(?:register|login|logout|password|erase|rewards/' + uuid + '/redeem))$')
export const publicSocket = '^/api/v1/ws/my-orders/' + uuid + '(?:\\?|$)'
const internalPage = /^\/(?:manager|cozinha|operations\.html)(?:\/|$)/i
const socketRoute = new RegExp(publicSocket)

function isInternalPage(path) {
  try { return internalPage.test(decodeURIComponent(path)) }
  catch { return true }
}

export function publicBoundary() {
  return {
    name: 'brasa-public-boundary',
    configurePreviewServer(server) {
      server.httpServer?.prependListener('upgrade', (request, socket) => {
        if (!socketRoute.test(request.url ?? '')) {
          socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
        }
      })
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0]
        const read = request.method === 'GET' || request.method === 'HEAD'
        const allowed = read ? publicReads.test(path) : request.method === 'POST' && publicWrites.test(path)
        if (isInternalPage(path) || ((path === '/api' || path.startsWith('/api/')) && !allowed)) {
          response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
          response.end('Página não encontrada')
          return
        }
        next()
      })
    },
  }
}
