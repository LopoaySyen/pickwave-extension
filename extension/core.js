import { parseSource, isInfoPage, hosts } from "./video.js"

export async function requestClub(site, body, light = false) {
  const response = await fetch(site + "/api/club" + (light ? "?view=watch" : ""), {
    credentials: "include", cache: "no-store", redirect: "error",
    signal: AbortSignal.timeout(15000),
    ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  })
  const result = await response.json()
  if (!response.ok || result.error) throw Error(result.error || "HTTP " + response.status)
  return result
}

export function canWatch(url) {
  const page = new URL(url)
  return page.protocol === "https:" && !page.port && Object.entries(hosts).some(([name, list]) =>
    !isInfoPage(name) && list.split(" ").includes(page.hostname))
}

export const scriptId = host => "watch-" + host.replaceAll(".", "-")
export const originPattern = host => "https://" + host + "/*"

// Prefer canonical content ids (including a Bilibili part number). Never match by title.
export function contentKey(url) {
  const source = url && parseSource(url)
  if (!source?.publicUrl) return ""
  if (!source.identity.startsWith("url:")) return source.identity
  const link = new URL(source.publicUrl)
  if (source.platform === "Netflix") return "netflix:" + link.pathname.match(/\d+\/?$/)[0].replace("/", "")
  return source.platform + ":" + link.pathname.replace(/\/$/, "") + link.search
}

export function findMatch(data, url) {
  const key = contentKey(url)
  if (!key) return null
  const ids = new Set()
  for (const row of [...data.shows, ...(data.shares || []), ...(data.picks || [])]) {
    if (contentKey(row.publicUrl || row.url) === key) ids.add(row.id)
  }
  if (ids.size !== 1) return null
  return data.shows.find(show => ids.has(show.id) && show.votes !== 0) || null
}

export async function recordPlayback(url, request) {
  if (!canWatch(url) || !contentKey(url)) return "unsupported"
  // No page information leaves the browser during this read.
  const { data } = await request(undefined, true)
  if (!data.user) return "signed-out"
  const show = findMatch(data, url)
  if (!show) return "missing"
  if (show.watched || data.library?.some(row => row.id === show.id && row.watched)) return "watched"
  const result = await request({
    action: "watched", existingOnly: true, account: data.user.name, id: show.id, value: true,
  })
  return result.changed?.length || result.data?.library?.some(row => row.id === show.id && row.watched)
    ? "marked" : "unchanged"
}
