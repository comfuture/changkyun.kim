import { deliverActivity, firstId, hasType, idOf, PUBLIC_COLLECTION, type JsonObject } from "@changkyun/activitypub"
import type { ActivityPubContext } from "./fedify"
import { ACTOR_IDENTIFIER, SITE_ORIGIN, type ActivityPubCreate } from "./fedifyContent"

const actor = `${SITE_ORIGIN}/@${ACTOR_IDENTIFIER}`
const context = "https://www.w3.org/ns/activitystreams"
const relays = ["relay.fedibird.com", "relay.pointless.chat"].map(host => ({
  id: `https://${host}/actor`,
  inbox: `https://${host}/inbox`,
  follow: `${actor}/relays/${host}`,
}))

// An untrusted header can only discard the request. Decisions always go
// through the full inbox signature and actor-ownership checks.
export function ignoreRelayTraffic(signature: string | null, body: string) {
  const key = signature?.match(/(?:^|,)\s*keyId="([^"]+)"/i)?.[1]
  if (!key || !relays.some(relay => key === relay.id || key === `${relay.id}#main-key`)) return false
  try {
    return !hasType(JSON.parse(body), "Accept", "Reject")
  } catch {
    return false
  }
}

export async function joinRelays(ctx: ActivityPubContext) {
  const db = useDatabase()
  if (!await ctx.loader.signer()) throw new Error("Missing local actor key")
  for (const relay of relays) {
    // Reserve before POST, since the signed decision may arrive before the response.
    // Only reclaim failed or abandoned attempts after a cooldown. Reuse the
    // same Follow ID so an ambiguous network failure cannot create a new join.
    const reservation = await db.sql`INSERT INTO activitypub_relays (actor_id, follow_id)
      VALUES (${relay.id}, ${relay.follow})
      ON CONFLICT(actor_id) DO UPDATE SET requested_at = CURRENT_TIMESTAMP, follow_http = NULL
      WHERE status = 'pending' AND follow_id = excluded.follow_id
        AND (follow_http IS NULL OR follow_http NOT BETWEEN 200 AND 299)
        AND requested_at <= datetime('now', '-10 minutes')
      RETURNING requested_at`
    const attempt = reservation.rows?.[0]?.requested_at
    if (typeof attempt !== "string") continue
    const result = await deliverActivity(ctx.loader, relay.inbox, {
      "@context": context,
      type: "Follow",
      id: relay.follow,
      actor,
      object: PUBLIC_COLLECTION,
      to: [relay.id],
    })
    await db.sql`UPDATE activitypub_relays SET follow_http = ${result.status}
      WHERE actor_id = ${relay.id} AND requested_at = ${attempt}`
  }
  return (await db.sql`SELECT * FROM activitypub_relays ORDER BY actor_id`).rows
}

// Only called after handleInbox has verified the HTTP signature and actor ownership.
// Relay traffic must never enter the user follow-back or timeline paths.
export async function handleVerifiedRelay(activity: JsonObject, signerId: string, keyId: string) {
  const relay = relays.find(item => item.id === signerId)
  if (!relay) return false
  if (hasType(activity, "Accept", "Reject") && firstId(activity.object) === relay.follow) {
    const status = hasType(activity, "Reject") ? "rejected" : "accepted"
    await useDatabase().sql`UPDATE activitypub_relays
      SET status = ${status}, decision_id = ${idOf(activity)}, signer_key = ${keyId}, decided_at = CURRENT_TIMESTAMP
      WHERE actor_id = ${relay.id} AND follow_id = ${relay.follow} AND status = 'pending'`
  }
  return true
}

export async function announceToRelays(ctx: ActivityPubContext, create: ActivityPubCreate) {
  const { rows } = await useDatabase().sql`SELECT actor_id FROM activitypub_relays WHERE status = 'accepted'`
  const recipients = relays.filter(relay => rows?.some(row => row.actor_id === relay.id))
  if (!recipients.length) return
  await ctx.sendActivity(recipients, {
    "@context": [context],
    type: "Announce",
    id: `${create.object.id}/announce`,
    actor,
    object: create.object.id,
    published: create.published,
    to: [PUBLIC_COLLECTION],
  })
}

export async function recordRelayDelivery(inbox: string, activity: JsonObject, http: number | null) {
  const relay = relays.find(item => item.inbox === inbox)
  if (!relay || !hasType(activity, "Announce")) return
  await useDatabase().sql`UPDATE activitypub_relays
    SET last_announcement = ${idOf(activity)}, last_http = ${http}, last_attempt_at = CURRENT_TIMESTAMP
    WHERE actor_id = ${relay.id}`
}
