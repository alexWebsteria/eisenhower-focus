/**
 * Cloudflare Worker entry point used by Sites to serve the Vite single-page app.
 * Static files are delegated to the platform asset binding; client routes fall
 * back to index.html so the archive remains directly reachable.
 */
export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request)

    if (asset.status !== 404) {
      return asset
    }

    const url = new URL(request.url)
    if (request.method === 'GET' || request.method === 'HEAD') {
      url.pathname = '/index.html'
      return env.ASSETS.fetch(new Request(url, request))
    }

    return asset
  },
}
