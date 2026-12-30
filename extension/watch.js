// Injected only on a site the user has enabled. Nothing is kept across page loads.
(() => {
  if (globalThis.pickwaveWatching) return
  globalThis.pickwaveWatching = true
  let current = ""
  let sent = false
  let samples = new WeakMap()
  const defaults = { byTime: true, seconds: 30, byPercent: true, percent: 65 }
  let rules
  chrome.storage.local.get({ watchRules: defaults }).then(({ watchRules }) => { rules = watchRules })
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.watchRules) rules = changes.watchRules.newValue || defaults
  })

  function reset() { samples = new WeakMap() }
  document.addEventListener("visibilitychange", reset)
  for (const name of ["seeking", "pause", "emptied"]) {
    document.addEventListener(name, event => { samples.delete(event.target) }, true)
  }
  document.addEventListener("playing", sample, true)
  document.addEventListener("timeupdate", sample, true)
  function sample(event) {
    const video = event.target
    if (!(video instanceof HTMLVideoElement) || !event.isTrusted || !chrome.runtime.id) return
    const url = location.href.split("#")[0]
    if (url !== current) {
      current = url
      sent = false
      reset()
    }
    if (sent) return
    if (document.hidden || (video.paused && !video.ended) || video.seeking || video.playbackRate <= 0 || video.readyState < 2 ||
        document.querySelector(".html5-video-player.ad-showing,.html5-video-player.ad-interrupting")) {
      samples.delete(video)
      return
    }
    const rect = video.getBoundingClientRect()
    const visible = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0)) *
      Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0))
    if (rect.width < 180 || rect.height < 100 || visible < .5 * Math.min(rect.width*rect.height, innerWidth*innerHeight) ||
        getComputedStyle(video).visibility === "hidden" || getComputedStyle(video).opacity === "0") {
      samples.delete(video)
      return
    }
    const now = performance.now() / 1000
    const prev = samples.get(video)
    const advance = video.currentTime - (prev?.time ?? 0)
    const elapsed = now - (prev?.at ?? now)
    const continuous = prev?.src === video.currentSrc && elapsed < 2 && advance >= 0 &&
      advance < elapsed * video.playbackRate + .75
    // The clock measures real time. Coverage follows media time even at other speeds.
    const seconds = continuous ? prev.seconds + Math.min(elapsed, advance / video.playbackRate) : 0
    // "playing" can arrive just after the first frame. Use the actual start
    // of a fresh playback range so a full viewing can reach exactly 100%.
    let start = continuous ? prev.start : video.currentTime
    if (!continuous && event.type === "playing" && start < .1 && video.played?.length) {
      start = video.played.start(0)
    }
    samples.set(video, { src: video.currentSrc, at: now, time: video.currentTime, seconds, start })
    if (!rules) return
    const timeMet = rules.byTime && seconds >= rules.seconds
    const percentMet = rules.byPercent && Number.isFinite(video.duration) && video.duration > 0 &&
      (video.currentTime - start) * 100 >= video.duration * rules.percent
    if (!timeMet && !percentMet) return
    sent = true
    chrome.runtime.sendMessage({ type: "played", url }).then(result => {
      if (result === "offline" && current === url) {
        // Retry on a later playback, never queue a browsing history.
        video.addEventListener("play", () => { if (current === url) { sent = false; reset() } }, { once: true })
      }
    }).catch(() => {})
  }
})()
