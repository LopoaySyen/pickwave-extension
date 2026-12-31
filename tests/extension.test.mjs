import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { contentKey, recordPlayback } from "../extension/core.js"
import { siteOrigin, saveSite } from "../extension/site.js"

const source = name => readFileSync(new URL("../extension/" + name, import.meta.url), "utf8")
const link = "https://www.bilibili.com/video/BV1Hh2EzoEXM/"
const entry = { id: "pick-1", publicUrl: link, watched: 0 }
const account = { name: "reader" }

function play(url, data = { user: account, shows: [entry] }) {
  const calls = []
  return recordPlayback(url, async (body, light) => {
    if (!body) {
      assert.equal(light, true)
      calls.push("index")
      return { data }
    }
    calls.push(body)
    return { changed: [body.id] }
  }).then(status => ({ status, calls }))
}

test("the package and browser agree on the release and beta build number", () => {
  const manifest = JSON.parse(source("manifest.json"))
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
  assert.equal(manifest.version_name, pkg.version)
  const beta = /^1\.0\.0-beta\.([1-9]\d*)$/.exec(pkg.version)
  if (beta) assert.equal(manifest.version, `1.0.0.${beta[1]}`)
  else {
    const rc = /^1\.0\.0-rc(?:\.([1-9]\d*))?$/.exec(pkg.version)
    assert.ok(rc)
    assert.equal(manifest.version, `1.0.0.${3 + Number(rc[1] || 0)}`)
  }
})

test("the extension starts without host, history or cookie access", () => {
  const manifest = JSON.parse(source("manifest.json"))
  assert.deepEqual(manifest.host_permissions ?? [], [])
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "storage"])
  assert(!manifest.optional_host_permissions.includes("<all_urls>"))
  assert(!manifest.content_scripts)
})

test("the user can enter a site or paste a Pickwave page URL", () => {
  assert.equal(siteOrigin(" example.org/#mine "), "https://example.org")
  assert.equal(siteOrigin("127.0.0.1:5173/?lang=zh"), "http://127.0.0.1:5173")
  assert.equal(siteOrigin("http://localhost:8973"), "http://localhost:8973")
  assert.equal(siteOrigin("https://my.example.org:8443/groups?x=1"), "https://my.example.org:8443")
  for (const value of ["", "not a site", "https://*", "https://*.example.org", "https://name:password@example.org", "file:///test"])
    assert.equal(siteOrigin(value), null)
})

test("initial setup runs outside the popup and saves only the verified origin", async t => {
  const manifest = JSON.parse(source("manifest.json"))
  assert.equal(manifest.options_page, "setup.html")
  assert.match(source(manifest.options_page), /src="setup.js"/)
  assert.match(source(manifest.action.default_popup), /src="popup.js"/)
  const site = "https://example.org"
  const writes = []
  let granted = false
  let allow
  globalThis.chrome = {
    permissions: {
      contains: async () => false,
      request: () => new Promise(resolve => { allow = () => { granted = true; resolve(true) } }),
    },
    storage: { local: { set: async values => writes.push(values) } },
  }
  t.after(() => { delete globalThis.chrome })
  const result = saveSite(site, undefined, async origin => {
    assert.ok(granted)
    assert.equal(origin, site)
    return { data: { shows: [], clubs: [], picks: [], user: account } }
  })
  assert.deepEqual(writes, [])
  allow()
  assert.deepEqual(await result, { account: account.name })
  assert.deepEqual(writes, [{ site }])
})

test("permission and verification precede switching sites and turning off auto-mark", async t => {
  const before = "https://a.example.org"
  const after = "https://b.example.org"
  const video = "https://www.youtube.com/*"
  let current = before, watching = true, allowed = false
  const removed = []
  globalThis.chrome = {
    permissions: {
      contains: async () => false,
      request: async ({ origins }) => {
        assert.deepEqual(origins, [after + "/*"])
        return allowed
      },
      remove: async ({ origins }) => removed.push(...origins),
    },
    storage: { local: { set: async ({ site }) => { current = site } } },
    scripting: {
      getRegisteredContentScripts: async () => [{ matches: [video] }],
      unregisterContentScripts: async () => { watching = false },
    },
  }
  t.after(() => { delete globalThis.chrome })
  assert.equal(await saveSite(after, before, () => assert.fail("no request without permission")), false)
  allowed = true
  await assert.rejects(saveSite(after, before, async () => ({ data: {} })), /Invalid Pickwave/)
  assert.equal(current, before)
  assert.equal(watching, true)
  assert.deepEqual(removed, [after + "/*"])
  assert.deepEqual(await saveSite(after, before, async () => ({ data: { shows: [], clubs: [], picks: [], user: null } })), { account: null })
  assert.equal(current, after)
  assert.equal(watching, false)
  assert(removed.includes(before + "/*") && removed.includes(video))
})

test("changing only the port keeps the host permission for the new site", async t => {
  const grant = "http://127.0.0.1/*"
  const removed = []
  globalThis.chrome = {
    permissions: {
      contains: async () => true,
      request: async ({ origins }) => { assert.deepEqual(origins, [grant]); return true },
      remove: async ({ origins }) => removed.push(...origins),
    },
    storage: { local: { set: async () => {} } },
    scripting: {
      getRegisteredContentScripts: async () => [{ matches: [grant] }],
      unregisterContentScripts: async () => {},
    },
  }
  t.after(() => { delete globalThis.chrome })
  await saveSite("http://127.0.0.1:8986", "http://127.0.0.1:5173",
    async () => ({ data: { shows: [], clubs: [], picks: [] } }))
  assert.deepEqual(removed, [])
})

test("only a live connection answers the site's notice probe", async () => {
  const document = new EventTarget(), window = new EventTarget()
  let connected = false, changed
  const runtime = {
    id: "test",
    sendMessage: async ({ type }) => { assert.equal(type, "connected"); return connected },
  }
  const chrome = { runtime, storage: { onChanged: { addListener: fn => { changed = fn } } } }
  runInNewContext(source("connection.js"), { chrome, document, window, Event })
  const answers = () => !document.dispatchEvent(new Event("pickwave:probe", { cancelable: true }))
  await new Promise(setImmediate)
  assert.equal(answers(), false)
  connected = true
  changed({ site: {} }, "local")
  await new Promise(setImmediate)
  assert.equal(answers(), true)
  connected = false
  window.dispatchEvent(new Event("focus"))
  await new Promise(setImmediate)
  assert.equal(answers(), false)
  connected = true
  changed({ site: {} }, "local")
  await new Promise(setImmediate)
  runtime.id = undefined
  assert.equal(answers(), false)
})

// Drive the packaged content script with a visible video and a controllable clock.
async function player(duration, rate = 1, rules, firstFrame = 0) {
  const listeners = {}
  let now = 0, marked = 0, change
  class Video {
    currentSrc = link
    currentTime = firstFrame
    played = { length: 1, start: () => 0 }
    readyState = 4
    playbackRate = rate
    getBoundingClientRect() { return { left: 0, top: 0, width: 600, height: 400, right: 600, bottom: 400 } }
  }
  const video = new Video()
  video.duration = duration
  const document = { addEventListener: (name, fn) => { listeners[name] = fn }, querySelector: () => null }
  runInNewContext(source("watch.js"), {
    document, innerWidth: 800, innerHeight: 600, HTMLVideoElement: Video, getComputedStyle: () => ({}),
    performance: { now: () => now * 1000 }, location: { href: link },
    chrome: {
      runtime: { id: "test", sendMessage: async () => { marked++ } },
      storage: {
        local: { get: async defaults => rules ? { watchRules: rules } : defaults },
        onChanged: { addListener: fn => { change = fn } },
      },
    },
  })
  const emit = type => listeners[type]({ type, target: video, isTrusted: true })
  emit("playing")
  return {
    play(seconds) {
      for (let i = 0; i < seconds * 2; i++) {
        now += .5
        video.currentTime = Math.min(duration, video.currentTime + .5 * rate)
        emit("timeupdate")
      }
      return marked
    },
    setRules: newValue => change({ watchRules: { newValue } }, "local"),
    seek(time) { emit("seeking"); video.currentTime = time; emit("playing") },
    hide() { document.hidden = true; emit("visibilitychange") },
  }
}

test("30 real seconds OR 65% coverage, independent of playback rate", async () => {
  for (const [duration, rate, expected] of [[600, 1, 30], [40, 2, 13], [40, .5, 30], [Infinity, 1, 30]]) {
    const video = await player(duration, rate)
    assert.equal(video.play(expected - .5), 0)
    assert.equal(video.play(.5), 1)
    assert.equal(video.play(1), 1)
  }
})

test("time and percentage can be used independently and changed during playback", async () => {
  const timed = await player(60, 1, { byTime: true, seconds: 45, byPercent: false, percent: 10 })
  assert.equal(timed.play(44), 0)
  assert.equal(timed.play(1), 1)
  const ratio = await player(100, 1, { byTime: false, seconds: 30, byPercent: true, percent: 80 })
  assert.equal(ratio.play(49), 0)
  ratio.setRules({ byTime: false, seconds: 30, byPercent: true, percent: 50 })
  assert.equal(ratio.play(1), 1)
})

test("100% includes the first frame, but jumping to the end does not qualify", async () => {
  const rules = { byTime: false, seconds: 30, byPercent: true, percent: 100 }
  const full = await player(4, 1, rules, .003)
  assert.equal(full.play(3.5), 0)
  assert.equal(full.play(.5), 1)
  const skipped = await player(4, 1, rules)
  skipped.seek(3)
  assert.equal(skipped.play(1), 0)
})

test("skipping ahead and background playback cannot meet a watch condition", async () => {
  const video = await player(100)
  assert.equal(video.play(25), 0)
  video.seek(70)
  assert.equal(video.play(6), 0)
  const hidden = await player(100)
  hidden.hide()
  assert.equal(hidden.play(70), 0)
})

test("a matching BV with tracking fields sends only its site id and account", async () => {
  const result = await play(link + "?spm_id_from=333.1391.0.0&vd_source=private&p=1")
  assert.deepEqual(result, {
    status: "marked",
    calls: ["index", { action: "watched", existingOnly: true, account: "reader", id: entry.id, value: true }],
  })
  assert.deepEqual(await play(link + "?p=2"), { status: "missing", calls: ["index"] })
})

test("unlisted, withdrawn, conflicting, logged out and already watched picks never write", async () => {
  for (const data of [
    { user: account, shows: [] },
    { user: account, shows: [{ ...entry, votes: 0 }] },
    { user: account, shows: [entry, { ...entry, id: "another" }] },
    { user: null, shows: [entry] },
    { user: account, shows: [{ ...entry, watched: 1 }] },
    { user: account, shows: [entry], library: [{ id: entry.id, watched: 1 }] },
  ]) assert.deepEqual((await play(link, data)).calls, ["index"])
})

test("unrecognized hosts, profiles and info pages do not start a sync", async () => {
  for (const url of ["https://unknown.example/video/id", "https://www.youtube.com/@example", "https://movie.douban.com/subject/123/"])
    assert.deepEqual((await play(url)).calls, [])
})

test("content links retain platform-specific IDs across sharing formats", () => {
  const pairs = [
    ["https://www.youtube.com/shorts/abcdefghijk", "https://youtu.be/abcdefghijk?t=60"],
    ["https://www.douyin.com/?modal_id=1234", "https://www.douyin.com/video/1234"],
    ["https://www.netflix.com/title/12345", "https://www.netflix.com/watch/12345"],
    ["https://v.qq.com/x/cover/abc/def.html?adtag=foo", "https://v.qq.com/x/cover/abc/def.html"],
  ]
  for (const [a, b] of pairs) {
    assert(contentKey(a))
    assert.equal(contentKey(a), contentKey(b))
  }
  assert.notEqual(contentKey(link + "?p=2"), contentKey(link))
})
