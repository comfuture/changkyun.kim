import { listFeedPublications } from "../utils/publications"
import { SITE_ORIGIN } from "../utils/fedifyContent"

function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

export default defineEventHandler(async (event) => {
  const items = (await listFeedPublications(event)).slice(0, 30).map(post => `<item>
    <title>${xml(post.title || post.url)}</title>
    <link>${xml(post.url)}</link>
    <guid isPermaLink="true">${xml(post.url)}</guid>
    <pubDate>${new Date(post.createdAt).toUTCString()}</pubDate>
    <description>${xml(post.description || post.title || post.url)}</description>
  </item>`)
  setHeader(event, "content-type", "application/rss+xml; charset=utf-8")
  setHeader(event, "cache-control", "public, max-age=300")
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Changkyun Kim</title>
  <link>${SITE_ORIGIN}/</link>
  <atom:link href="${SITE_ORIGIN}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>김창균의 블로그 글과 앱 소식</description>
  <language>ko</language>
  ${items.join("\n  ")}
</channel>
</rss>`
})
