import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { createApp, eventHandler, toWebHandler } from "h3"
import {
  ACTOR_ID, ALICE, FakeFediverse, PUBLIC, SITE, createTestApp, insertBlogPost, readKey,
  resetDatabase, rows, signedInboxRequest, sqlite,
} from "./support/harness.ts"
import { createFedifyContext, processQueueMessage } from "../server/utils/fedify.ts"
import { ignoreRelayTraffic, joinRelays } from "../server/utils/relays.ts"
import { syncIndexNow } from "../server/utils/indexNow.ts"
import publish from "../server/tasks/ap/publishNewContent.ts"
import getArticle from "../server/routes/api/blog/article.get.ts"
import listArticles from "../server/routes/api/blog/articles.get.ts"
import rss from "../server/routes/rss.xml.get.ts"

const network = new FakeFediverse().install()
const fedibird = "https://relay.fedibird.com"
const pointless = "https://relay.pointless.chat"

beforeEach(async () => {
  await resetDatabase({ content: false })
  network.clear()
  for (const origin of [fedibird, pointless]) {
    const id = `${origin}/actor`
    network.serve(id, {
      id, type: "Application", inbox: `${origin}/inbox`,
      publicKey: { id: `${id}#main-key`, owner: id, publicKeyPem: readKey("bob", "public") },
    })
  }
})

function insertArticles() {
  insertBlogPost({ path: "/blog/draft", title: "Draft", createdAt: "2025-12-01", draft: true })
  insertBlogPost({ path: "/blog/future", title: "Future", createdAt: "2099-01-01" })
  insertBlogPost({ path: "/blog/post", title: "Post & <Title>", createdAt: "2025-10-01" })
}

test("Fedibird uses the actor URL itself as the signing key id", () => {
  const signature = `keyId="${fedibird}/actor",algorithm="rsa-sha256"`
  assert.equal(ignoreRelayTraffic(signature, JSON.stringify({ type: "Create" })), true)
  assert.equal(ignoreRelayTraffic(signature, JSON.stringify({ type: "Accept" })), false)
  assert.equal(ignoreRelayTraffic(signature, JSON.stringify({ type: "Reject" })), false)
  assert.equal(ignoreRelayTraffic(`keyId="${ALICE.id}"`, JSON.stringify({ type: "Create" })), false)
})

test("manual retries claim only stale failed relay joins and retain the Follow ID", async () => {
  const ctx = await createFedifyContext()
  network.inboxStatus.set(fedibird + "/inbox", 503)
  network.inboxStatus.set(pointless + "/inbox", 200)
  await joinRelays(ctx)
  await joinRelays(ctx)
  assert.equal(network.deliveries.length, 2)
  network.inboxStatus.clear()
  sqlite.exec("UPDATE activitypub_relays SET requested_at = datetime('now', '-11 minutes')")
  await Promise.all([joinRelays(ctx), joinRelays(ctx)])
  assert.equal(network.deliveries.length, 3)
  assert.deepEqual(network.deliveries[2].body, network.deliveries[0].body)
  sqlite.exec("UPDATE activitypub_relays SET requested_at = datetime('now', '-11 minutes'), follow_http = NULL WHERE follow_http = 200")
  await joinRelays(ctx)
  assert.equal(network.deliveries.length, 4)
  assert.deepEqual(network.deliveries[3].body, network.deliveries[1].body)
})

test("signed relay decisions require a reserved Follow, the correct actor and the matching id", async () => {
  const app = await createTestApp()
  const ctx = await createFedifyContext()
  await Promise.all([joinRelays(ctx), joinRelays(ctx)])
  assert.equal(network.deliveries.length, 2)
  const [bird, other] = [fedibird, pointless].map(origin => network.deliveries.find(d => d.url === origin + "/inbox")!)
  for (const d of [bird, other]) {
    assert.equal(d.body.actor, ACTOR_ID)
    assert.equal(d.body.object, PUBLIC)
    assert.equal(d.body.type, "Follow")
    assert.match(d.headers.signature, /changkyun.kim\/@me#main-key/)
  }
  async function decision(origin: string, type: string, object: unknown, forged = false) {
    const actor = origin + "/actor"
    return (await app(signedInboxRequest({
      body: { id: actor + "/" + crypto.randomUUID(), actor, type, object },
      keyName: forged ? "alice" : "bob", keyId: actor + "#main-key",
    }))).status
  }
  assert.equal(await decision(fedibird, "Accept", bird.body, true), 401)
  assert.equal(await decision(pointless, "Accept", bird.body), 202)
  assert.deepEqual(rows("SELECT status FROM activitypub_relays").map(r => r.status), ["pending", "pending"])
  insertBlogPost({ path: "/blog/older", title: "Older", createdAt: "2024-10-01" })
  await (publish as any).run({})
  assert.equal(network.deliveries.length, 2)
  assert.equal(await decision(fedibird, "Accept", bird.body), 202)
  assert.equal(await decision(pointless, "Reject", other.body.id), 202)
  await joinRelays(ctx)
  assert.equal(network.deliveries.length, 2)
  assert.deepEqual(rows("SELECT status FROM activitypub_relays ORDER BY actor_id").map(r => r.status), ["accepted", "rejected"])
  assert.deepEqual(rows("SELECT * FROM following"), [])
  sqlite.prepare("INSERT INTO followers (actor_id) VALUES (?)").run(ALICE.id)
  insertArticles()
  const jobs: any[] = []
  const env = { FEDIFY_QUEUE: { send: (job: any) => jobs.push(job) } }
  for (let i = 0; i < 2; i++) await (publish as any).run({ context: { cloudflare: { env } } })
  assert.equal(jobs.length, 2)
  assert.equal(jobs[0].activity.type, "Create")
  assert.equal(jobs[0].inbox, ALICE.sharedInbox)
  assert.equal(jobs[1].activity.type, "Announce")
  assert.equal(jobs[1].inbox, fedibird + "/inbox")
  assert.deepEqual(jobs[1].activity.to, [PUBLIC])
  assert.equal(jobs[1].activity.object, SITE + "/blog/post")
  network.inboxStatus.set(jobs[1].inbox, 503)
  assert.equal((await processQueueMessage(env, jobs[1])).action, "retry")
  network.inboxStatus.clear()
  assert.equal((await processQueueMessage(env, jobs[1])).action, "ack")
  assert.equal(rows("SELECT last_http FROM activitypub_relays WHERE status='accepted'")[0].last_http, 202)
})

test("article responses identify the build needed to render custom content components", async () => {
  insertArticles()
  const body = { type: "minimark", value: [["wagle-illustration", { scene: "snow" }]] }
  sqlite.prepare("UPDATE _content_blog SET body = ? WHERE path = ?").run(JSON.stringify(body), "/blog/post")
  const app = createApp()
  app.use(getArticle)
  const response = await toWebHandler(app)(new Request(SITE + "/api/blog/article?path=/blog/post"))
  assert.equal(response.headers.get("X-Content-Build"), "test-build")
  assert.deepEqual((await response.json()).article.body, body)
})

test("the D1 blog listing filters draft and scheduled rows before applying its limit", async () => {
  insertArticles()
  insertBlogPost({ path: "/blog/older", title: "Older", createdAt: "2025-09-01" })
  const app = createApp()
  app.use(eventHandler(event => {
    event.context.cloudflare = { env: { DB: sqlite } }
    return listArticles(event)
  }))
  const list = toWebHandler(app)
  const limited = await (await list(new Request(SITE + "/api/blog/articles?limit=1"))).json()
  assert.equal(limited.length, 1)
  assert.equal(limited[0].path, "/blog/post")
  assert.equal("meta" in limited[0], false)
  const all = await (await list(new Request(SITE + "/api/blog/articles"))).json()
  assert.deepEqual(all.map((article: { path: string }) => article.path), ["/blog/post", "/blog/older"])
})

test("RSS and ActivityPub expose only published articles", async () => {
  insertArticles()
  insertBlogPost({ path: "/app/new", title: "Public App", collection: "app", createdAt: "2025-11-01" })
  const app = createApp()
  app.use(rss)
  const response = await toWebHandler(app)(new Request(SITE + "/rss.xml"))
  assert.match(response.headers.get("content-type")!, /application\/rss\+xml/)
  const feed = await response.text()
  assert.match(feed, /Post &amp; &lt;Title&gt;/)
  assert.match(feed, /<link>https:\/\/changkyun.kim\/blog\/post<\/link>/)
  assert.doesNotMatch(feed, /Draft|Future/)
  assert.ok(feed.includes("Public App") && feed.indexOf("Public App") < feed.indexOf("Post &amp;"))
  const worker = createApp()
  worker.use(eventHandler(event => {
    event.context.cloudflare = { env: { DB: sqlite } }
    return rss(event)
  }))
  assert.equal(await (await toWebHandler(worker)(new Request(SITE + "/rss.xml"))).text(), feed)
  const ap = await createTestApp()
  assert.equal((await ap("/blog/future", { headers: { accept: "application/activity+json" } })).status, 404)
})

test("damaged IndexNow snapshots cannot replay the archive", async () => {
  insertArticles()
  for (const raw of ["{", "", "null", "[]", "{}", '{"bad":123}']) {
    sqlite.prepare("INSERT OR REPLACE INTO indexnow_state (host, revisions) VALUES ('changkyun.kim', ?)").run(raw)
    assert.deepEqual(await syncIndexNow(), { submitted: 0, error: "invalid_revisions" })
    assert.equal(rows("SELECT revisions FROM indexnow_state")[0].revisions, raw)
  }
  assert.equal(network.deliveries.length, 0)
})

test("IndexNow bootstraps one URL, detects edits and new posts, and retries only unacknowledged changes", async () => {
  insertArticles()
  insertBlogPost({ path: "/app/timer", collection: "app", title: "Timer", createdAt: "2024-01-01" })
  await Promise.all([syncIndexNow(), syncIndexNow()])
  await syncIndexNow()
  assert.equal(network.deliveries.length, 1)
  const first = network.deliveries[0]
  assert.equal(first.url, "https://searchadvisor.naver.com/indexnow")
  assert.deepEqual(first.body.urlList, [SITE + "/blog/post"])
  assert.equal(first.body.keyLocation, SITE + "/" + first.body.key + ".txt")
  sqlite.exec("UPDATE _content_app SET __hash__ = 'edited'")
  insertBlogPost({ path: "/blog/new", title: "New", createdAt: "2025-11-01" })
  network.inboxStatus.set(first.url, 429)
  assert.equal((await syncIndexNow()).submitted, 0)
  assert.equal((await syncIndexNow()).deferred, true)
  sqlite.exec("UPDATE indexnow_state SET retry_at = 0")
  network.inboxStatus.set(first.url, 200)
  assert.deepEqual((await syncIndexNow()).urlList, [SITE + "/blog/new", SITE + "/app/timer"])
  assert.equal((await syncIndexNow()).submitted, 0)
  assert.equal(network.deliveries.length, 3)
})
