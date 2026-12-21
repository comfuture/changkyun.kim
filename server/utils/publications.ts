import { resolveArticleUrl, SITE_ORIGIN } from "./fedifyContent"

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
  return ((rows ?? []) as Publication[]).flatMap(row => {
    const url = resolveArticleUrl(row)
    return url?.origin === SITE_ORIGIN ? [{ ...row, url: url.href }] : []
  })
}
