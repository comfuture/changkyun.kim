import type { H3Event } from "h3"
import { queryCollection } from "@nuxt/content/server"
import { isPublishedEntry, resolveArticleUrl, SITE_ORIGIN } from "./fedifyContent"

type Publication = {
  path: string
  title: string
  description: string | null
  createdAt: string
  revision: string
}

// Use Nuxt Content's per-document hash so even a body-only edit is detected.
export async function listPublications() {
  const { rows } = await useDatabase().sql`
    SELECT path, title, description, createdAt, __hash__ AS revision FROM (
      SELECT path, title, description, createdAt, __hash__, meta FROM _content_blog WHERE path LIKE '/blog/%'
      UNION ALL
      SELECT path, title, description, createdAt, __hash__, meta FROM _content_app WHERE path LIKE '/app/%'
    )
    WHERE julianday(createdAt) <= julianday('now') AND json_extract(meta, '$.draft') IS NOT TRUE
    ORDER BY julianday(createdAt) DESC, path DESC`
  return withPublicUrls((rows ?? []) as Publication[])
}

function withPublicUrls<T extends { path: string }>(entries: T[]) {
  return entries.flatMap(row => {
    const url = resolveArticleUrl(row)
    return url?.origin === SITE_ORIGIN ? [{ ...row, url: url.href }] : []
  })
}

export async function listFeedPublications(event: H3Event) {
  if (event.context.cloudflare?.env?.DB) return listPublications()

  // In development Nitro and Nuxt Content use separate SQLite databases.
  const collections = await Promise.all((["blog", "app"] as const).map(async collection => {
    const entries = await queryCollection(event, collection)
      .select("path", "title", "description", "createdAt", "meta")
      .all()
    return entries.filter(entry => entry.path.startsWith(`/${collection}/`) && isPublishedEntry(entry))
  }))
  const entries = collections.flat().sort((a, b) =>
    Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.path.localeCompare(a.path),
  )
  return withPublicUrls(entries)
}
