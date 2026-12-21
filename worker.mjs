// Nuxt's server-side Content queries still use the internal Nitro routes.
// The raw SQL dumps and query API include unpublished documents.
import nitro from "./.output/server/index.mjs"

export default {
  ...nitro,
  fetch(request, env, context) {
    let pathname
    try {
      pathname = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, "/")
    } catch {
      return new Response("Invalid URL", { status: 400 })
    }
    if (/^\/(?:__nuxt_content(?:\/|$)|dump\.[^/]+\.sql$)/i.test(pathname)) {
      return new Response("Not Found", { status: 404 })
    }
    return nitro.fetch(request, env, context)
  },
}
