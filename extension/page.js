// Executed with activeTab only when the popup is opened. Read public metadata,
// never the page body, account info or form fields.
export async function inspectPage() {
  const text = (selector, attr = "content") => {
    const node = document.querySelector(selector)
    return (node?.getAttribute(attr) || node?.textContent || "").trim()
  }
  const video = [...document.querySelectorAll("video")].sort((a, b) =>
    b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]
  const title = text("h1.video-title, ytd-watch-metadata h1, .video-info-title") ||
    text('meta[property="og:title"]') || text('meta[name="twitter:title"]') || document.title
  const creator = text(".up-name, ytd-watch-metadata #owner #channel-name a, .username-info a") ||
    text('meta[name="author"], [itemprop="author"] [itemprop="name"]')
  const poster = text('meta[property="og:image"],meta[name="twitter:image"]') || video?.poster
  let cover = ""
  if (poster) {
    try {
      const url = new URL(poster, location.href)
      if (url.protocol === "https:" && !url.username && !url.password) {
        const image = new Image()
        image.crossOrigin = "anonymous"
        image.referrerPolicy = "no-referrer"
        image.src = url.href
        await Promise.race([image.decode(), new Promise(resolve => setTimeout(resolve, 1200))])
        if (image.naturalWidth) {
          const zoom = Math.min(1, 640 / Math.max(image.naturalWidth, image.naturalHeight))
          const canvas = document.createElement("canvas")
          canvas.width = Math.round(image.naturalWidth * zoom)
          canvas.height = Math.round(image.naturalHeight * zoom)
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height)
          const data = canvas.toDataURL("image/webp", .78)
          if (data.startsWith("data:image/") && data.length < 240000) cover = data
        }
      }
    } catch { /* Some platforms do not allow embedding cover images. */ }
  }
  return {
    title: title.slice(0, 240), creator: creator.slice(0, 64), cover,
    duration: Number.isFinite(video?.duration) ? Math.round(video.duration) : 0,
    type: text('meta[property="og:type"]').slice(0, 50),
  }
}
