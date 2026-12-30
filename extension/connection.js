// Only answer a local yes/no probe. No account, target URL or browsing data crosses into the page.
(() => {
  if (globalThis.pickwaveConnection) return
  globalThis.pickwaveConnection = true
  let connected = false

  document.addEventListener("pickwave:probe", event => {
    if (connected && chrome.runtime?.id) event.preventDefault()
  })
  async function refresh() {
    if (!chrome.runtime?.id) return
    const next = await chrome.runtime.sendMessage({ type: "connected" }).catch(() => false)
    if (next === connected) return
    connected = next
    document.dispatchEvent(new Event("pickwave:connection-change"))
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.site) refresh()
  })
  window.addEventListener("focus", refresh)
  refresh()
})()
