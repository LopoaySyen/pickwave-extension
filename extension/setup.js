import { requestClub } from "./core.js"
import { saveSite, siteGrant, siteOrigin } from "./site.js"

const $ = id => document.getElementById(id)
const { lang = "zh", site } = await chrome.storage.local.get(["lang", "site"])
const { siteDraft } = await chrome.storage.session.get("siteDraft")
const en = lang === "en"
const t = (zh, english) => en ? english : zh
const address = $("site")
let current = site
let busy = false

if (en) {
  document.documentElement.lang = "en"
  document.title = "Connect to Pickwave"
  $("language").textContent = "中文"
  address.placeholder = "Enter or paste your site URL"
  document.querySelectorAll("[data-en]").forEach(node => { node.textContent = node.dataset.en })
}
address.value = siteDraft || current || ""

function status(title, detail = "", kind = "") {
  $("status").hidden = !title
  $("status").className = kind
  $("state").textContent = title
  $("detail").textContent = detail
}

function editing() {
  status("")
  $("check").hidden = $("login").hidden = $("done").hidden = true
  $("connect").hidden = false
  $("cancel").hidden = !current
  $("site-help").hidden = false
  if (current) $("site-help").textContent = t(
    "切换站点不会迁移记录。切换后需为视频平台重新开启自动标记。",
    "History stays on the original site. After switching, enable auto-mark again for each video platform.")
}

function setBusy(value) {
  busy = value
  address.readOnly = value
  for (const button of document.querySelectorAll("button")) button.disabled = value
}

function connected(account) {
  $("site-help").hidden = $("connect").hidden = $("cancel").hidden = true
  $("login").hidden = $("check").hidden = !!account
  $("done").hidden = !account
  if (account) {
    status(t("已登录 · ", "Signed in as ") + account,
      t("回到视频页，点击工具栏里的黑猫就能推荐。", "Go back to a video and click the cat in your toolbar to share it."), "success")
  } else {
    $("login").href = current + "/?lang=" + lang
    status(t("站点已连接，待登录", "Connected · Sign in required"),
      t("请在同一浏览器登录该站点。回到此页时会自动检查，无需重填地址。",
        "Sign in with this browser profile. We'll check again when you return. Your address is saved."))
  }
}

function failed() {
  editing()
  status(t("连接失败", "Connection failed"),
    t("请检查站点地址和网络后重试。", "Check the site address and your connection, then try again."), "failure")
}

$("setup").onsubmit = async event => {
  event.preventDefault()
  if (busy || $("connect").hidden) return
  const target = siteOrigin(address.value)
  if (!target) return status(t("请填写有效的 Pickwave 站点地址。", "Enter a valid Pickwave site address."), "", "failure")
  address.value = target
  setBusy(true)
  status(t("等待浏览器授权…", "Waiting for browser permission…"))
  try {
    // The draft can survive a closed tab. Only a verified site becomes the sync destination.
    chrome.storage.session.set({ siteDraft: target })
    const result = await saveSite(target, current, origin => {
      status(t("正在验证站点和登录状态…", "Checking the site and your sign-in…"))
      return requestClub(origin)
    })
    if (!result) return status(t("未获得站点访问权限", "Access declined"),
      t("地址已保留。点击「连接并保存」可重新授权。", "Your address is still here. Choose Connect and save to try again."), "failure")
    current = target
    await chrome.storage.session.remove("siteDraft")
    connected(result.account)
  } catch {
    failed()
  } finally {
    setBusy(false)
  }
}

async function recheck() {
  if (busy || !$("connect").hidden) return
  setBusy(true)
  try {
    if (!await chrome.permissions.contains(siteGrant(current))) {
      editing()
      return status(t("请重新授权此站点。", "Please allow access to this site again."), "", "failure")
    }
    const { data } = await requestClub(current, undefined, true)
    connected(data.user?.name)
  } catch {
    failed()
  } finally {
    setBusy(false)
  }
}

$("language").onclick = async () => {
  const draft = siteOrigin(address.value)
  if (draft && draft !== current) await chrome.storage.session.set({ siteDraft: draft })
  else await chrome.storage.session.remove("siteDraft")
  await chrome.storage.local.set({ lang: en ? "zh" : "en" })
  location.reload()
}
$("cancel").onclick = async () => {
  await chrome.storage.session.remove("siteDraft")
  window.close()
}
$("done").onclick = () => window.close()
$("check").onclick = recheck
window.addEventListener("focus", recheck)
// Changing tabs does not always change window focus.
const tab = await chrome.tabs.getCurrent()
chrome.tabs.onActivated.addListener(({ tabId }) => {
  if (tabId === tab?.id) recheck()
})
address.oninput = editing
editing()
$("setup").hidden = false
address.focus()
