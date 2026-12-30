import { siteGrant } from "./site.js"
import { canWatch, scriptId, originPattern, recordPlayback, requestClub } from "./core.js"

const siteScript = "pickwave-connection"

async function connectSite() {
  const { site } = await chrome.storage.local.get("site")
  if (!site || !await chrome.permissions.contains(siteGrant(site))) return
  const { origins } = siteGrant(site)
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [siteScript] })
  if (!scripts.length) {
    await chrome.scripting.registerContentScripts([{
      id: siteScript, matches: origins, js: ["connection.js"], runAt: "document_start",
    }])
  }
  // Registration covers future navigations. Also update already-open Pickwave tabs.
  const tabs = await chrome.tabs.query({ url: origins })
  await Promise.allSettled(tabs.filter(tab => tab.url && new URL(tab.url).origin === site)
    .map(tab => chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["connection.js"] })))
}

chrome.runtime.onInstalled.addListener(connectSite)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.site) connectSite()
})
chrome.permissions.onAdded.addListener(async ({ origins }) => {
  const { site } = await chrome.storage.local.get("site")
  if (site && origins?.includes(siteGrant(site).origins[0])) await connectSite()
})

chrome.permissions.onRemoved.addListener(async ({ origins }) => {
  if (!origins?.length) return
  const scripts = await chrome.scripting.getRegisteredContentScripts()
  const ids = scripts.filter(s => s.matches.some(site => origins.includes(site))).map(s => s.id)
  if (ids.length) await chrome.scripting.unregisterContentScripts({ ids })
})

async function playback(message, sender) {
  if (sender.frameId !== 0 || !sender.tab || sender.tab.incognito || !sender.url ||
      !canWatch(sender.url) || new URL(message.url).origin !== new URL(sender.url).origin) return
  const { site } = await chrome.storage.local.get("site")
  if (!site || new URL(sender.url).origin === site || !await chrome.permissions.contains(siteGrant(site))) return
  const host = new URL(sender.url).hostname
  const enabled = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId(host)] })
  if (!enabled.length || !await chrome.permissions.contains({ origins: [originPattern(host)] })) return
  return recordPlayback(message.url, (body, light) => requestClub(site, body, light))
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.type === "connected") {
    chrome.storage.local.get("site").then(({ site }) =>
      !!site && sender.frameId === 0 && sender.origin === site && chrome.permissions.contains(siteGrant(site))
    ).then(respond, () => respond(false))
    return true
  }
  if (message.type !== "played") return
  playback(message, sender).then(respond, () => respond("offline"))
  return true
})
