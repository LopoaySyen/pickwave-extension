// Only these public hosts can be contacted for a preview, including after redirects.
export const hosts = {
    "B站": "bilibili.com www.bilibili.com m.bilibili.com b23.tv bilibili.tv www.bilibili.tv",
    "抖音": "douyin.com www.douyin.com v.douyin.com m.douyin.com www.iesdouyin.com iesdouyin.com",
    "小红书": "xiaohongshu.com www.xiaohongshu.com xhslink.com www.xhslink.com",
    "快手": "www.kuaishou.com kuaishou.com v.kuaishou.com m.kuaishou.com www.gifshow.com gifshow.com",
    "视频号": "channels.weixin.qq.com weixin.qq.com",
    "微博": "weibo.com www.weibo.com m.weibo.cn weibo.cn video.weibo.com t.cn",
    "西瓜视频": "ixigua.com www.ixigua.com m.ixigua.com v.ixigua.com",
    "今日头条": "toutiao.com www.toutiao.com m.toutiao.com v.toutiao.com",
    "AcFun": "acfun.cn www.acfun.cn m.acfun.cn",
    "YouTube": "www.youtube.com youtube.com youtu.be m.youtube.com music.youtube.com www.youtube-nocookie.com",
    "TikTok": "tiktok.com www.tiktok.com vm.tiktok.com vt.tiktok.com m.tiktok.com",
    "Vimeo": "vimeo.com www.vimeo.com player.vimeo.com",
    "Instagram": "www.instagram.com instagram.com",
    "Facebook": "www.facebook.com facebook.com m.facebook.com fb.watch",
    "X": "x.com www.x.com twitter.com www.twitter.com",
    "腾讯视频": "v.qq.com m.v.qq.com film.qq.com wetv.vip www.wetv.vip",
    "爱奇艺": "iqiyi.com www.iqiyi.com m.iqiyi.com m.iqiyi.com.tw iq.com www.iq.com",
    "优酷": "youku.com www.youku.com v.youku.com m.youku.com t.youku.com isv.youku.com www.youku.tv",
    "芒果TV": "mgtv.com www.mgtv.com m.mgtv.com w.mgtv.com",
    "搜狐视频": "tv.sohu.com m.tv.sohu.com film.sohu.com",
    "乐视视频": "www.le.com le.com m.le.com",
    "央视网": "tv.cctv.com v.cctv.com",
    "1905电影网": "1905.com www.1905.com m.1905.com vip.1905.com",
    "豆瓣": "movie.douban.com m.douban.com www.douban.com douban.com doubanapp.com",
    "Netflix": "www.netflix.com netflix.com",
    "Disney+": "disneyplus.com www.disneyplus.com",
    "Apple TV": "tv.apple.com",
    "Prime Video": "primevideo.com www.primevideo.com",
    "HBO Max": "www.max.com play.max.com www.hbomax.com play.hbomax.com",
    "IMDb": "www.imdb.com imdb.com m.imdb.com imdb.to",
    "TMDB": "www.themoviedb.org themoviedb.org tmdb.org www.tmdb.org",
    "其他平台": "",
};
export const PLATFORMS = Object.keys(hosts);
const platforms = new Map(PLATFORMS.flatMap(p => hosts[p].split(" ").filter(Boolean).map(h => [h, p])));
const shortHosts = new Set([
    "b23.tv", "v.douyin.com", "v.kuaishou.com", "xhslink.com", "www.xhslink.com", "t.cn",
    "v.ixigua.com", "v.toutiao.com", "vt.tiktok.com", "vm.tiktok.com", "fb.watch", "imdb.to", "t.youku.com",
]);
export function platformOf(host) {
    return platforms.get(host) || "其他平台";
}
function categoryFor(link, platform) {
    const path = link.pathname;
    switch (platform) {
        case "B站":
            if (/^\/(?:bangumi\/(?:play|media)|cinema\/play)\//i.test(path))
                return path.startsWith("/cinema/") ? "电影" : "其他";
            return "自媒体";
        case "AcFun": return path.startsWith("/bangumi/") ? "动画" : "自媒体";
        case "豆瓣":
            if (/\/(?:tv|tvshow)\/subject\//.test(path) || /\/tv\//.test(link.searchParams.get("uri") || ""))
                return "剧集";
            if (link.hostname === "movie.douban.com" || /\/movie\/subject\//.test(path) || /\/movie\//.test(link.searchParams.get("uri") || ""))
                return "电影";
            return;
        case "腾讯视频":
            if (/\/(?:x\/page|x\/personal|page)\//.test(path))
                return "自媒体";
            return "其他";
        case "爱奇艺":
        case "优酷":
        case "芒果TV":
        case "搜狐视频":
        case "乐视视频":
        case "央视网":
        case "Netflix":
        case "Disney+":
        case "Apple TV":
        case "Prime Video":
        case "HBO Max":
        case "IMDb":
        case "TMDB":
        case "1905电影网":
            if (/\/(?:tv|tv-show|show|series|tvseries)\//i.test(path))
                return "剧集";
            if (/\/(?:movie|movies|film)\//i.test(path) || platform === "1905电影网")
                return "电影";
            return "其他";
        case "其他平台":
            if (/^\/(movie|film|movies)\//i.test(path))
                return "电影";
            if (/^\/(tv|series|tvseries)\//i.test(path))
                return "剧集";
            return;
        default: return "自媒体";
    }
}
// Keep only known content routes. Short links, profiles, invites and private
// shares must not fall back to their raw URLs on the public board.
const publicPaths = {
    "B站": /^\/(?:bangumi\/(?:play|media)|cinema\/play)\/(?:ep|ss|md)\d+\/?$/,
    "快手": /^\/(?:short-video|photo)\/[\w-]+\/?$/,
    "微博": /^\/(?:\d+\/[a-zA-Z0-9]+|(?:detail|status)\/\w+|tv\/show\/[\d:]+)\/?$/,
    "西瓜视频": /^\/(?:video\/)?\d+\/?$/,
    "今日头条": /^\/(?:article|video)\/\d+\/?$/,
    AcFun: /^\/(?:v\/ac\d+|bangumi\/aa[\d_]+)\/?$/,
    Instagram: /^\/(?:reel|p|tv)\/[\w-]+\/?$/,
    Facebook: /^\/(?:reel\/\d+|[\w.]+\/videos\/\d+)\/?$/,
    X: /^\/\w+\/status\/\d+\/?$/,
    "腾讯视频": /^\/x\/(?:cover\/[\w-]+(?:\/[\w-]+)?|page\/[\w-]+)\.html$/,
    "爱奇艺": /^\/(?:[va]_[\w-]+\.html|play\/[\w%-]+)\/?$/,
    "优酷": /^\/(?:v_show|video)\/id_[\w=-]+\.html$/,
    "芒果TV": /^\/(?:b|h)\/\d+\/\d+\.html$/,
    "搜狐视频": /^\/(?:\d+\/)?[\w=.-]+\.s?html$/,
    "乐视视频": /^\/(?:ptv\/vplay|vplay)\/\d+\.html$/,
    "央视网": /^\/\d{4}\/\d{2}\/\d{2}\/VIDE\w+\.shtml$/,
    "1905电影网": /^\/(?:vod\/play|mdb\/film)\/\d+\.s?html$/,
    Netflix: /^\/(?:[a-z-]+\/)?(?:title|watch)\/\d+\/?$/i,
    "Disney+": /^\/(?:[a-z-]+\/)?(?:movies|series|play|browse\/entity)\/[\w%:-]+(?:\/[\w-]+)?\/?$/i,
    "Apple TV": /^\/(?:[a-z-]+\/)?(?:show|movie|episode)\/[\w%-]+\/umc\.[\w.]+\/?$/i,
    "Prime Video": /^\/detail\/(?:[\w%-]+\/)?[\w-]+\/?$/,
    "HBO Max": /^\/(?:[a-z-]+\/)?(?:show|shows|movie|movies|video)\/[\w-]+(?:\/[\w-]+)?\/?$/,
    "豆瓣": /^\/(?:(?:movie|tv)\/)?subject\/\d+\/?$/,
    IMDb: /^\/title\/tt\d+\/?$/,
    TMDB: /^\/(?:tv|movie)\/\d+(?:-[\w%-]+)?\/?$/,
};
export function isInfoPage(platform) {
    return platform === "豆瓣" || platform === "IMDb" || platform === "TMDB";
}
// Prefer a playable source when other recommendations only link to a listing.
export function preferredPublicUrl(urls) {
    return urls.find(url => !isInfoPage(platformOf(new URL(url).hostname))) || urls[0] || "";
}
function publicContentUrl(link, platform) {
    if (shortHosts.has(link.hostname) || link.port)
        return "";
    const path = link.pathname;
    if (platform === "腾讯视频" && path.startsWith("/x/"))
        return publicPaths[platform]?.test(path) ? "https://v.qq.com" + path : "";
    if (platform === "Facebook" && /^\/watch\/?$/.test(path)) {
        const id = link.searchParams.get("v");
        if (id && /^\d+$/.test(id))
            return "https://www.facebook.com/watch/?v=" + id;
    }
    if (platform === "视频号" && link.hostname === "channels.weixin.qq.com" && path === "/web/pages/feed") {
        const id = link.searchParams.get("id");
        if (id && /^[\w-]+$/.test(id))
            return "https://channels.weixin.qq.com/web/pages/feed?id=" + id;
    }
    return publicPaths[platform]?.test(path) ? "https://" + link.hostname + path : "";
}
const bvPattern = /^BV[a-z0-9]{10}$/i;
const avPattern = /^av(\d+)$/i;
export function parseSource(value) {
    let raw = value.trim();
    if (/^(?:BV[a-z0-9]{10}|av\d+)(?:\?p=\d+)?$/i.test(raw))
        raw = "https://www.bilibili.com/video/" + raw;
    if (/^[\w.-]+\.[a-z]{2,}\//i.test(raw) && platformOf(raw.split("/")[0].toLowerCase()) !== "其他平台")
        raw = "https://" + raw;
    let link;
    try {
        link = new URL(raw);
    }
    catch {
        return null;
    }
    if (!["https:", "http:"].includes(link.protocol) || link.username || link.password)
        return null;
    const platform = platformOf(link.hostname);
    const parts = link.pathname.split("/").filter(Boolean);
    const query = link.searchParams;
    const url = link.href;
    const isShort = link.hostname === "b23.tv";
    const kind = categoryFor(link, platform);
    const short = shortHosts.has(link.hostname);
    if (platform === "B站" && kind === "自媒体") {
        const id = (isShort ? parts[0] : parts[0] === "video" ? parts[1] : query.get("bvid")) || "";
        const av = id.match(avPattern)?.[1];
        const bv = bvPattern.test(id) ? "BV" + id.slice(2) : undefined;
        const part = /^[1-9]\d{0,3}$/.test(query.get("p") || "") ? Number(query.get("p")) : 1;
        if (bv || av) {
            const ref = bv || "av" + av;
            const clean = "https://www.bilibili.com/video/" + ref + "/" + (part > 1 ? "?p=" + part : "");
            return { platform, kind, bv, av, part, url, publicUrl: clean, identity: "bili:" + ref + ":" + part };
        }
        if (isShort && /^[a-z0-9_-]{2,32}$/i.test(id)) {
            return { platform, kind, url, part, short: true, publicUrl: "", identity: "b23:" + id + ":" + part };
        }
    }
    if (platform === "YouTube") {
        const id = (link.hostname === "youtu.be"
            ? parts[0]
            : ["shorts", "live", "embed"].includes(parts[0])
                ? parts[1]
                : query.get("v")) || "";
        if (/^[\w-]{11}$/.test(id)) {
            return {
                platform, kind,
                url,
                publicUrl: "https://www.youtube.com/watch?v=" + id,
                identity: "youtube:" + id,
                youtube: id,
            };
        }
    }
    if (platform === "抖音") {
        const note = link.pathname.match(/^\/note\/(\d+)\/?$/)?.[1];
        if (note)
            return { platform, kind, url, publicUrl: "https://www.douyin.com/note/" + note, identity: "douyin:" + note };
        const id = link.pathname.match(/\/video\/(\d+)/)?.[1] || query.get("modal_id");
        if (id && /^\d+$/.test(id))
            return { platform, kind, url, publicUrl: "https://www.douyin.com/video/" + id, identity: "douyin:" + id };
    }
    if (platform === "小红书") {
        const id = link.pathname.match(/\/(?:explore|discovery\/item)\/([a-zA-Z0-9]+)/)?.[1];
        if (id)
            return {
                platform, kind,
                url,
                publicUrl: "https://www.xiaohongshu.com/explore/" + id,
                identity: "xhs:" + id,
            };
    }
    if (platform === "Vimeo" && /^\/\d+\/?$/.test(link.pathname))
        return { platform, kind, url, publicUrl: "https://vimeo.com/" + parts[0], identity: "vimeo:" + parts[0] };
    if (platform === "TikTok" && /^\/@[\w.]+\/video\/\d+\/?$/.test(link.pathname))
        return { platform, kind, url, publicUrl: "https://www.tiktok.com/" + parts.slice(0, 3).join("/"), identity: "tiktok:" + parts[2] };
    // Keep content-specific parameters on other platforms. Only common tracking fields are ignored.
    const normalized = new URL(url);
    for (const key of [...normalized.searchParams.keys()]) {
        if (/^(?:utm_.*|spm_id_from|share_source|share_medium|share_from|share_token|share_session_id|from_spmid|vd_source|spm|fbclid|gclid)$/i.test(key))
            normalized.searchParams.delete(key);
    }
    normalized.searchParams.sort();
    return { platform, kind, short, url, publicUrl: publicContentUrl(link, platform), identity: "url:" + normalized.href };
}
export function splitShare(input) {
    const text = input.trim();
    const direct = text.match(/https?:\/\/[^\s<>"“”【】〖〗，。！？；、）》」』]+/i)?.[0]?.replace(/[\])},;.!]+$/, "");
    const source = parseSource(direct || text);
    if (!source)
        return null;
    let title = direct ? text.slice(0, text.indexOf(direct)).trim() : "";
    if (!source.kind && !/解说|影评|预告|剪辑|混剪/.test(text)) {
        if (/(?:电视剧|剧集)\s*《/.test(text))
            source.kind = "剧集";
        else if (/电影\s*《/.test(text))
            source.kind = "电影";
        else if (/纪录片\s*《/.test(text))
            source.kind = "纪录片";
    }
    let creator = title.match(/(?:看看|来自)\s*【(.+?)的作品】/)?.[1]?.trim();
    if (source.platform === "小红书") {
        const note = title.match(/^(.*?)\s+-\s+([^|｜]+?)\s*[|｜]\s*小红书/);
        const post = title.match(/^(.{1,64}?)\s*发布了一篇小红书笔记/);
        if (note || post) {
            creator = note?.[2] || post?.[1];
            title = note?.[1] || "";
        }
    }
    title = title
        .replace(/^.*?复制打开(?:抖音|快手)[，,]?\s*(?:看看【.+?的作品】)?\s*/, "")
        .replace(/^(?:快手|微博|抖音)上的\s*[@＠]([^：:]+)[：:]\s*/, (_, name) => { creator = name; return ""; })
        .replace(/\s*[-_｜|]\s*(哔哩哔哩|bilibili|B站|抖音|小红书|YouTube|快手|微博|优酷|腾讯视频|爱奇艺|芒果TV|豆瓣)\s*$/i, "")
        .replace(/^(?:我正在(?:看|观看|追)|我在(?:腾讯视频|爱奇艺|优酷|芒果TV)(?:上)?(?:看|追)|分享(?:视频|电影|电视剧)?)[：:\s]*/, "")
        .replace(/^[【〖](.*)[】〗]$/, "$1")
        .trim();
    if (direct && !title) {
        const after = text.slice(text.indexOf(direct) + direct.length).trim();
        title = after.match(/^(?:《([^》]+)》|【([^】]+)】)/)?.slice(1).find(Boolean) || "";
    }
    if (source.kind && source.kind !== "自媒体") {
        title = title.match(/《([^》]+)》/)?.[1] || title
            .replace(/[-_\s]*[（(](?:19|20)\d\d[）)].*$/, "")
            .replace(/\s*第\s*\d+\s*集.*$/, "")
            .replace(/[-_](?:电影|电视剧|综艺|动画|纪录片|全集|高清|在线观看).*$/, "")
            .trim();
    }
    return { source, creator, title: title.slice(0, 200) };
}
export function matchesRuntime(seconds, limit) {
    if (!limit)
        return true;
    if (!seconds || seconds < 0)
        return false;
    return limit === "60+" ? seconds >= 3600 : seconds <= limit * 60;
}
export function printDuration(seconds) {
    if (!seconds)
        return "";
    const pad = (s) => String(s).padStart(2, "0");
    const hours = Math.floor(seconds / 3600);
    return (hours ? hours + ":" : "") + pad(Math.floor(seconds / 60) % 60) + ":" + pad(seconds % 60);
}
export function readDuration(text) {
    const trimmed = text.trim().replace(/：/g, ":");
    if (!trimmed)
        return 0;
    if (/^\d+(\.\d+)?$/.test(trimmed))
        return Math.round(Number(trimmed) * 60);
    if (!/^(?:\d{1,3}:)?\d{1,3}:[0-5]?\d$/.test(trimmed))
        return -1;
    const parts = trimmed.split(":").map(Number);
    if (parts.length === 3 && parts[1] >= 60)
        return -1;
    return parts.reduce((a, x) => a * 60 + x, 0);
}
