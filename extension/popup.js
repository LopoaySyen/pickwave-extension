import { siteOrigin, saveSite, siteGrant } from "./site.js"
import { parseSource, printDuration, readDuration, splitShare } from "./video.js"
import { canWatch, requestClub, findMatch, originPattern, scriptId } from "./core.js"
import { inspectPage } from "./page.js"

const $ = id => document.getElementById(id)
const { lang = "zh", site: SITE, watchRules } = await chrome.storage.local.get(["lang", "site", "watchRules"])
const club = body => requestClub(SITE, body)
const en = lang === "en"
const t = (zh, english) => en ? english : zh
const home = SITE ? SITE + "/?lang=" + lang : ""
if (SITE) {
  $("brand").href = home
  $("account").href = home + "#mine"
  $("site-name").textContent = SITE
  $("destination").hidden = false
  $("change-site").onclick = () => { location.search = "settings" }
}
if (en) {
  document.documentElement.lang = "en"
  $("language").textContent = "中文"
  document.querySelectorAll("[data-en]").forEach(node => { node.textContent = node.dataset.en })
  document.querySelectorAll("[data-hint]").forEach(node => { node.placeholder = node.dataset.hint })
}
$("language").onclick = async () => {
  await chrome.storage.local.set({ lang: en ? "zh" : "en" })
  location.reload()
}

function notice(title, body, action, link = home) {
  $("pick").hidden = true
  $("notice").hidden = false
  $("notice-title").textContent = title
  $("notice-body").textContent = body
  $("go").textContent = action
  $("go").hidden = !action
  $("go").href = link
}

function error(message = "") {
  $("error").hidden = !message
  $("error").textContent = message
}

function ruleText({ byTime, seconds, byPercent, percent }) {
  const parts = []
  if (byTime) parts.push(t("前台播放满 " + seconds + " 秒", seconds + " seconds of visible playback"))
  if (byPercent) parts.push(t("看满 " + percent + "%", percent + "% of the video watched"))
  return parts.join(t(" 或 ", " or "))
}

function initPreferences() {
  const form = $("preferences")
  const read = () => ({
    byTime: $("by-time").checked, seconds: $("seconds").valueAsNumber,
    byPercent: $("by-percent").checked, percent: $("percent").valueAsNumber,
  })
  let saved = watchRules || read()
  function preview() {
    const rules = read()
    $("seconds").disabled = !rules.byTime
    $("percent").disabled = !rules.byPercent
    let message = ""
    if (!rules.byTime && !rules.byPercent) message = t("请至少选择一项。", "Choose at least one condition.")
    else if (rules.byTime && !$("seconds").validity.valid) message = t("播放时长请填 30 或更大的整数。", "Enter a whole number of at least 30 seconds.")
    else if (rules.byPercent && !$("percent").validity.valid) message = t("观看比例请填 1 到 100 之间的整数。", "Enter a whole percentage from 1 to 100.")
    $("save-rules").disabled = !!message
    $("rule-preview").textContent = message || ruleText(rules)
    $("rule-preview").classList.toggle("invalid", !!message)
  }
  function show(open) {
    error()
    $("content").hidden = open
    form.hidden = !open
    $("settings").setAttribute("aria-expanded", String(open))
    $("rule-summary").textContent = ruleText(saved)
    if (!open) return
    $("by-time").checked = saved.byTime
    $("by-percent").checked = saved.byPercent
    $("seconds").value = saved.seconds
    $("percent").value = saved.percent
    preview()
  }
  $("settings").title = t("扩展设置", "Extension settings")
  $("settings").hidden = location.search === "?settings"
  $("settings").onclick = () => show(form.hidden)
  $("edit-rules").onclick = () => show(true)
  $("discard").onclick = () => show(false)
  $("defaults").onclick = () => { form.reset(); preview() }
  form.oninput = preview
  form.onsubmit = async event => {
    event.preventDefault()
    if ($("save-rules").disabled) return
    const next = read()
    if (!next.byTime) next.seconds = saved.seconds
    if (!next.byPercent) next.percent = saved.percent
    try {
      await chrome.storage.local.set({ watchRules: next })
      saved = next
      show(false)
    } catch {
      error(t("设置未保存，请重试。", "Could not save settings. Try again."))
    }
  }
  show(false)
}

function setup() {
  $("notice").hidden = true
  $("setup").hidden = false
  const address = $("site")
  address.value = SITE || ""
  if (SITE) {
    $("site-help").textContent = t("切换站点不会迁移记录。请在新站点登录，并为需要的视频平台重新开启自动标记。", "Switching sites keeps your history separate. Sign in to the new site and enable auto-mark again.")
    $("cancel").hidden = false
    $("cancel").onclick = () => { location.search = "" }
  }
  $("setup").onsubmit = async event => {
    event.preventDefault()
    error()
    const site = siteOrigin(address.value)
    if (!site) return error(t("请填写有效的 Pickwave 站点地址。", "Enter a valid Pickwave site address."))
    address.value = site
    $("connect").disabled = true
    $("connect").textContent = t("正在连接…", "Connecting…")
    try {
      if (await saveSite(site, SITE, requestClub)) {
        location.href = chrome.runtime.getURL("popup.html")
        return
      }
      error(t("未获得站点访问权限，地址没有更改。", "Permission declined. Your site has not changed."))
    } catch {
      error(t("连接失败。请检查地址和站点是否可用。", "Could not connect. Check the address and try again."))
    }
    $("connect").disabled = false
    $("connect").textContent = t("连接并保存", "Connect and save")
  }
}

async function syncOptions(tab, platform) {
  if (!canWatch(tab.url)) return
  const host = new URL(tab.url).hostname
  const id = scriptId(host)
  const origins = [originPattern(host)]
  const toggle = $("auto")
  const enabled = async () => !!(await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length
  const display = async () => toggle.setAttribute("aria-checked", String(await enabled()))
  $("sync-label").textContent = t("在 " + platform + " 自动标记看过", "Auto-mark on " + platform)
  $("sync-label").title = host
  await display()
  $("sync").hidden = false
  toggle.onclick = async () => {
    toggle.disabled = true
    error()
    try {
      if (toggle.getAttribute("aria-checked") === "true") {
        await chrome.scripting.unregisterContentScripts({ ids: [id] })
        await chrome.permissions.remove({ origins })
      } else if (await chrome.permissions.request({ origins })) {
        await chrome.scripting.registerContentScripts([{ id, matches: origins, js: ["watch.js"], runAt: "document_idle" }])
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["watch.js"] })
      } else {
        error(t("未授权这个网站，仍可手动推荐。", "Access declined. You can still share manually."))
      }
    } catch {
      error(t("请刷新视频页面后重试。", "Refresh the video page and try again."))
    } finally {
      await display()
      toggle.disabled = false
    }
  }
}

const kinds = {
  "自媒体": "Video", "电影": "Movie", "剧集": "Series", "动画": "Animation",
  "综艺": "Variety", "纪录片": "Docs", "其他": "Other",
}
const english = {
  "B站": "Bilibili", "抖音": "Douyin", "小红书": "RedNote", "快手": "Kuaishou", "视频号": "WeChat Channels",
  "腾讯视频": "Tencent Video", "爱奇艺": "iQIYI", "优酷": "Youku", "芒果TV": "Mango TV",
  "豆瓣": "Douban", "微博": "Weibo", "西瓜视频": "Xigua", "今日头条": "Toutiao", "央视网": "CCTV",
  "搜狐视频": "Sohu TV", "乐视视频": "LeTV", "1905电影网": "1905", "其他平台": "Other",
}

async function start() {
  initPreferences()
  if (!SITE || location.search === "?settings" || !await chrome.permissions.contains(siteGrant(SITE))) {
    setup()
    return
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const source = tab?.url && parseSource(tab.url)
  if (!source || tab.incognito || new URL(tab.url).origin === SITE) {
    return notice(t("找点有趣的内容吧", "Find something to share"),
      t("在视频或作品页面点击扩展图标，就可以推荐给群友。", "Open a video or title page, then click Pickwave to share it."),
      t("打开放映厅", "Open Pickwave"))
  }
  const host = new URL(tab.url).hostname
  const platform = source.platform === "其他平台" ? host : (en ? english[source.platform] || source.platform : source.platform)
  const { data } = await club()
  const account = data.user?.name
  if (!account) return notice(t("先登录同频放映室", "Sign in to Pickwave"),
    t("用这个浏览器登录，回到当前页面再打开扩展。", "Sign in with this browser, then reopen Pickwave here."),
    t("去登录", "Sign in"))
  $("account").textContent = account
  $("account").hidden = false
  await syncOptions(tab, platform)
  const existing = findMatch(data, tab.url)
  const pick = existing && data.picks.find(p => p.id === existing.id)
  if (pick) {
    return notice(t("你已推荐过这条内容", "Already shared"), existing.title,
      t("去节目管理编辑", "Edit in My library"), home + "#mine")
  }

  const page = existing ? {} : await chrome.scripting.executeScript({
    target: { tabId: tab.id }, func: inspectPage,
  }).then(results => results[0]?.result || {}).catch(() => ({}))
  const clean = new URL(source.publicUrl || source.url)
  clean.hash = ""
  for (const key of [...clean.searchParams.keys()]) {
    if (/^(?:utm_.*|spm.*|vd_source|from|fbclid|gclid|share_.*|access_token|auth|token|session|ticket|xsec_token|signature)$/i.test(key))
      clean.searchParams.delete(key)
  }
  $("url").value = clean.href
  $("platform").textContent = platform
  $("platform").title = clean.href
  const title = page.title || tab.title || ""
  $("title").value = (existing?.title || splitShare(title + " " + clean.href)?.title || title).slice(0, 200)
  $("creator").value = existing?.creator || page.creator || ""
  $("duration").value = printDuration(existing?.duration || page.duration)
  $("year").value = existing?.year || ""
  for (const [key, translation] of Object.entries(kinds)) $("kind").add(new Option(t(key, translation), key))
  $("kind").value = existing?.kind || (page.type === "video.movie" ? "电影" :
    ["video.episode", "video.tv_show"].includes(page.type) ? "剧集" : source.kind || "其他")
  if (existing) {
    for (const field of ["title", "kind", "year", "creator", "duration"]) $(field).disabled = true
    let seen = !!data.library.find(row => row.id === existing.id)?.watched
    const mark = $("mark")
    const label = () => { mark.textContent = seen ? t("✓ 已看 · 撤销", "✓ Watched · Undo") : t("仅标记看过", "Mark watched only") }
    mark.hidden = false
    label()
    mark.onclick = async () => {
      mark.disabled = true
      $("submit").disabled = true
      error()
      try {
        await club({ action: "watched", account, id: existing.id, value: !seen, existingOnly: !seen })
        seen = !seen
        $("seen").checked = seen
        label()
      } catch (e) { error(e.message) }
      mark.disabled = false
      $("submit").disabled = false
    }
  }
  const cover = page.cover || (existing?.poster?.startsWith("/") && !existing.poster.startsWith("//") ? SITE + existing.poster : "")
  if (cover) {
    const image = $("cover")
    image.onload = () => {
      image.parentNode.classList.toggle("photo", image.src === cover)
      image.parentNode.classList.toggle("vertical", image.naturalHeight > image.naturalWidth)
    }
    image.onerror = () => { image.onerror = null; image.src = "icon48.png" }
    image.src = cover
  }
  function details() {
    const video = $("kind").value === "自媒体"
    document.querySelectorAll(".creator").forEach(n => { n.hidden = !video })
    document.querySelector(".film").hidden = video
    $("year").disabled = !!existing || video
    $("summary").textContent = [$("kind").selectedOptions[0].text, video ? $("creator").value : $("year").value,
      video && $("duration").value].filter(Boolean).join(" · ")
  }
  $("metadata").oninput = details
  details()
  if (!source.publicUrl) $("metadata").open = true

  let scope = "all"
  const selected = new Set()
  $("count").textContent = data.clubs.length
  $("some").disabled = data.clubs.length === 0
  for (const group of data.clubs) {
    const button = document.createElement("button")
    button.type = "button"
    button.textContent = group.name
    button.setAttribute("aria-pressed", "false")
    button.onclick = () => {
      if (selected.has(group.id)) selected.delete(group.id)
      else selected.add(group.id)
      button.setAttribute("aria-pressed", String(selected.has(group.id)))
      error()
    }
    $("clubs").append(button)
  }
  function selectScope(all) {
    scope = all ? "all" : "selected"
    $("all").setAttribute("aria-pressed", String(all))
    $("some").setAttribute("aria-pressed", String(!all))
    $("clubs").hidden = all
    error()
  }
  $("all").onclick = () => selectScope(true)
  $("some").onclick = () => selectScope(false)
  $("pick").onsubmit = async event => {
    event.preventDefault()
    if ($("submit").disabled) return
    error()
    if (!$("title").value.trim()) return error(t("请填写标题。", "Please enter a title."))
    if (scope === "selected" && !selected.size) return error(t("请至少选一个群组。", "Choose at least one group."))
    const video = $("kind").value === "自媒体"
    const duration = video ? readDuration($("duration").value) : 0
    if (duration < 0 || duration > 604800) {
      $("metadata").open = true
      return error(t("时长请填分钟数，或使用 08:30 的格式。", "Use minutes or a time such as 08:30."))
    }
    const draft = {
      action: "recommend", account, id: existing?.id, url: clean.href,
      title: $("title").value.trim(), creator: video ? $("creator").value.trim() : "",
      kind: $("kind").value, year: video ? 0 : Number($("year").value), duration,
      platform: source.platform, cover: page.cover || "", note: $("note").value.trim(),
      publishNote: $("publish").checked, watched: $("seen").checked, scope,
      groups: scope === "all" ? [] : [...selected],
    }
    $("mark").disabled = true
    $("submit").disabled = true
    $("submit").textContent = t("正在提交…", "Sharing…")
    try {
      await club(draft)
      const names = scope === "all" ? t("所有群组", "all groups") :
        data.clubs.filter(g => draft.groups.includes(g.id)).map(g => g.name).join(t("、", ", "))
      notice(t("推荐成功！", "Shared!"), draft.title + "\n" + (data.clubs.length ?
        t("已同步到", "Shared with ") + names : t("加入群组后会自动同步。", "This will be shared when you join a group.")),
        t("查看我的推荐", "View my picks"), home + "#mine")
    } catch (e) {
      error(e.message)
      $("submit").textContent = t("提交推荐", "Share pick")
      $("mark").disabled = false
      $("submit").disabled = false
    }
  }
  $("pick").hidden = false
  $("notice").hidden = true
}

start().catch(e => {
  notice(t("暂时无法连接", "Unable to connect"), e.message, t("打开 Pickwave", "Open Pickwave"))
})
