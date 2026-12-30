// Pickwave's API is served at the root of a site. A copied feed URL is fine.
export function siteOrigin(value) {
  const input = value.trim()
  if (!input || /\s/.test(input)) return null
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?:[:/?#]|$)/i.test(input)
  try {
    const url = new URL(input.includes("://") ? input : (local ? "http://" : "https://") + input)
    if (!["https:", "http:"].includes(url.protocol) || /[*%]/.test(url.hostname) || url.username || url.password) return null
    return url.origin
  } catch {
    return null
  }
}

export function siteGrant(site) {
  return { origins: [site + "/*"] }
}

export async function saveSite(site, previous, verify) {
  const grant = siteGrant(site)
  const existing = chrome.permissions.contains(grant)
  if (!await chrome.permissions.request(grant)) return false
  try {
    const { data } = await verify(site)
    if (!Array.isArray(data?.shows) || !Array.isArray(data?.clubs) || !Array.isArray(data?.picks))
      throw Error("Invalid Pickwave response")
  } catch (error) {
    if (!await existing) await chrome.permissions.remove(grant)
    throw error
  }
  if (previous && previous !== site) {
    // Enabling playback for one destination is not permission to sync to another.
    const scripts = await chrome.scripting.getRegisteredContentScripts()
    if (scripts.length) await chrome.scripting.unregisterContentScripts()
    await chrome.storage.local.set({ site })
    const removed = new Set([previous + "/*", ...scripts.flatMap(s => s.matches)])
    removed.delete(site + "/*")
    if (removed.size) await chrome.permissions.remove({ origins: [...removed] })
  } else {
    await chrome.storage.local.set({ site })
  }
  return true
}
