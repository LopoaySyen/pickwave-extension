import { siteGrant } from "./site.js"
import { canWatch, scriptId, originPattern, recordPlayback, requestClub } from "./core.js"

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
  if (message.type !== "played") return
  playback(message, sender).then(respond, () => respond("offline"))
  return true
})
