import { queryCollection, queryCollectionItemSurroundings } from "@nuxt/content/server"
import { isPublishedEntry } from "./fedifyContent"
import { createError } from "h3"
import type { BlogCollectionItem } from "@nuxt/content"
import type { H3Event } from "h3"

const BLOG_ARTICLE_SUMMARY_FIELDS = [
  "id",
  "path",
  "title",
  "description",
  "createdAt",
  "coverImage",
] as const

export function normalizeBlogContentPath(input: string): string {
  const value = input.trim()
  const pathname = /^https?:\/\//.test(value) ? new URL(value).pathname : value
  const normalized = pathname === "/" ? pathname : pathname.replace(/\/+$/, "")

  if (!normalized.startsWith("/blog/")) {
    throw createError({
      statusCode: 400,
      statusMessage: "Blog content path must start with /blog/.",
    })
  }

  return normalized
}

export async function listBlogArticles(event: H3Event, limit?: number) {
  if (event.context.cloudflare?.env?.DB) {
    // Nuxt Content stores draft in JSON metadata. Apply visibility before
    // LIMIT so an unpublished row never displaces a public article.
    const count = limit && limit > 0 && limit < Number.MAX_SAFE_INTEGER ? Math.floor(limit) : -1
    const { rows } = await useDatabase().sql`
      SELECT id, path, title, description, createdAt, coverImage
      FROM _content_blog
      WHERE julianday(createdAt) <= julianday('now')
        AND coalesce(json_extract(meta, '$.draft'), 0) IN (0, '')
      ORDER BY julianday(createdAt) DESC, path DESC
      LIMIT ${count}`
    return (rows ?? []) as Pick<BlogCollectionItem, typeof BLOG_ARTICLE_SUMMARY_FIELDS[number]>[]
  }

  // Prerender and local development use Nuxt Content's own database.
  const query = queryCollection(event, "blog")
    .select(...BLOG_ARTICLE_SUMMARY_FIELDS, "meta")
    .order("createdAt", "DESC")

  const articles = (await query.all()).filter(isPublishedEntry).map(({ meta: _meta, ...item }) => item)
  return limit && limit > 0 ? articles.slice(0, limit) : articles
}

export async function getBlogArticle(event: H3Event, path: string) {
  const normalizedPath = normalizeBlogContentPath(path)
  const article = await queryCollection(event, "blog")
    .path(normalizedPath)
    .first()

  if (article && !isPublishedEntry(article)) return { article: null, surround: [] }
  const surround = article
    ? await queryCollectionItemSurroundings(event, "blog", article.path || normalizedPath, {
        fields: ["title", "description", "createdAt", "meta"],
      })
    : []

  return {
    article,
    surround: surround.map(item => {
      if (!item || !isPublishedEntry(item)) return null
      const { meta: _meta, createdAt: _date, ...link } = item
      return link
    }),
  }
}

export async function listBlogTags(event: H3Event) {
  const articles = await queryCollection(event, "blog")
    .select("tags", "createdAt", "meta")
    .all()
  const tags = new Set<string>()

  for (const article of articles) {
    if (!isPublishedEntry(article) || !article.tags) {
      continue
    }
    for (const tag of article.tags) {
      tags.add(tag)
    }
  }

  return Array.from(tags).sort()
}
