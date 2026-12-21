import { isObject } from "@changkyun/activitypub"
import { SITE_ORIGIN } from "./fedifyContent"
import { listPublications } from "./publications"

const key = "d2e71ff514b60bffc6af2b744d92d8df"
const host = new URL(SITE_ORIGIN).host

function readRevisions(raw: string): Record<string, string> | null {
  try {
    const value: unknown = JSON.parse(raw)
    if (isObject(value) && Object.keys(value).length > 0 && Object.entries(value).every(
      ([url, revision]) => url.startsWith(SITE_ORIGIN + "/") && typeof revision === "string" && revision.length > 0,
    )) return value as Record<string, string>
  } catch {
    // Preserve the damaged snapshot for recovery instead of replaying the archive.
  }
  return null
}

export async function syncIndexNow() {
  const db = useDatabase()
  const posts = await listPublications()
  if (!posts.length) return { submitted: 0 }

  const { rows } = await db.sql`SELECT revisions, retry_at FROM indexnow_state WHERE host = ${host}`
  const state = rows?.[0] as { revisions: string | null; retry_at: number } | undefined
  if (state && state.retry_at > Date.now()) return { submitted: 0, deferred: true }

  // Bootstrap with one live URL. Existing posts only establish a baseline.
  const previous = state?.revisions ?? null
  const revisions = previous === null ? null : readRevisions(previous)
  if (previous !== null && !revisions) {
    console.error("Invalid IndexNow revisions. Restore the saved snapshot before resuming submissions.")
    return { submitted: 0, error: "invalid_revisions" }
  }
  const changed = revisions ? posts.filter(post => revisions[post.url] !== post.revision) : posts.slice(0, 1)
  if (!changed.length) return { submitted: 0 }

  // Compare and reserve the snapshot atomically across scheduled and admin runs.
  const lease = crypto.randomUUID()
  const now = Date.now()
  const reservation = await db.sql`INSERT INTO indexnow_state (host, lease, retry_at)
    VALUES (${host}, ${lease}, ${now + 120000})
    ON CONFLICT(host) DO UPDATE SET lease = excluded.lease, retry_at = excluded.retry_at
    WHERE revisions IS ${previous} AND retry_at <= ${now}
    RETURNING host`
  if (!reservation.rows?.length) return { submitted: 0, deferred: true }

  const urlList = changed.map(post => post.url)
  const response = await fetch("https://searchadvisor.naver.com/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation: `${SITE_ORIGIN}/${key}.txt`, urlList }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null)
  const http = response?.status ?? null
  const received = http === 200 || http === 202
  const snapshot = JSON.stringify(Object.fromEntries(posts.map(post => [post.url, post.revision])))
  await db.sql`UPDATE indexnow_state SET revisions = ${received ? snapshot : previous},
    last_urls = ${JSON.stringify(urlList)}, last_http = ${http}, attempted_at = CURRENT_TIMESTAMP,
    lease = NULL, retry_at = ${received ? 0 : now + (http === 429 ? 3600000 : 600000)}
    WHERE host = ${host} AND lease = ${lease}`
  if (!received) console.error("IndexNow submission failed", http)
  return { submitted: received ? urlList.length : 0, http, urlList }
}
