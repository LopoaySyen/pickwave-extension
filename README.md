<p align="center">
  <a href="https://github.com/LopoaySyen/pickwave"><img src="docs/pickwave.svg" width="100%" alt="Pickwave · 同频放映室"></a>
</p>

<h3 align="center">Pickwave 浏览器扩展 · 刷到好内容，顺手分享给群友</h3>
<p align="center"><strong>简体中文</strong>　·　<a href="README.en.md">English</a></p>
<p align="center">
  <a href="https://github.com/LopoaySyen/pickwave-extension/releases"><strong>前往 GitHub Releases ↗</strong></a>　·　<a href="#安装">安装说明</a>　·　<a href="https://github.com/LopoaySyen/pickwave">网站源码</a>　·　<a href="LICENSE">MITNC-1.1</a>
</p>

看到一趟开往海边的慢车，想发给「周末放映室」和「出逃计划」？点一下工具栏里的黑猫，检查标题、封面和链接，写下推荐语，选好群组就能提交。

<p align="center">
  <img src="docs/extension-zh.png" width="100%" alt="在视频页把海边慢车推荐给两个群，在扩展设置中选择前台播放 30 秒或看满 65% 后标记看过。">
  <br><sub>Edge 扩展界面实拍 · 使用虚构的账号、站点和示例内容</sub>
</p>

## 安装

**`1.0.0-rc.1`** 适用于桌面版 **Chrome 和 Edge**。下载后解压即可加载，无需安装 Node.js。

1. 打开 [GitHub Releases](https://github.com/LopoaySyen/pickwave-extension/releases)，在最新版本的 **Assets** 中选择 `pickwave-extension.zip`。下载后解压到打算长期保留的文件夹。
2. 打开 `edge://extensions` 或 `chrome://extensions`，开启「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择**能直接看到 `manifest.json` 的文件夹**，再将 Pickwave 固定到工具栏。
4. 首次点黑猫会打开独立的连接页。粘贴 Pickwave 站点地址，点「连接并保存」，按浏览器提示允许访问。扩展会自动验证站点。已在当前浏览器中登录的用户会直接看到昵称。
5. 如果显示「站点已连接，待登录」，点「去站点登录」。登录后切回连接页，扩展会自动检查账号，无需重填地址。看到昵称后，回到视频页点黑猫即可推荐。

**从旧版更新**　将新版 ZIP 解压到原来的扩展目录，覆盖同名文件，再到浏览器扩展管理页点 Pickwave 的「重新加载」。无需先卸载，原有站点和设置会保留。

如果你使用[自己的本地站点](https://github.com/LopoaySyen/pickwave#本地运行)，默认地址是 `http://127.0.0.1:5173`。换站点时，点右上角「扩展设置 → 当前站点 → 更改」。账号和记录不会跨站迁移，自动标记需要重新开启。

从 `1.0.0-beta.2` 起，扩展连接本站后，首页会自动隐藏安装提醒。切换到其他站点后，原站点会恢复提醒。手动关闭只对本次浏览器会话有效，页脚随时可以打开安装指南。

## 把好内容发给谁？

- **所有群组**默认选中，之后新加入或创建的群组也会收到推荐。选择「指定群组」就只分享给你勾选的群组。发布后到网站的「节目管理 → 我推荐的」修改。
- 展开「内容信息与链接」可以手动修正分类、创作者、时长或年份。「我已经看过了」默认勾选，可以取消。
- 群友能看到你的昵称和推荐语。广场会统计推荐票数，隐藏推荐人昵称和群名。取消「在广场匿名展示」即可让推荐语仅在群内显示。

## 看过就自动记下

在支持的视频网站打开扩展，开启底部的「自动标记看过」。每个域名单独授权。曾经拒绝授权也可以再次点击开关。关闭自动标记后仍能手动推荐。

| 条件 | 默认值 | 计算方式 |
| --- | --- | --- |
| 播放时长 | 30 秒 | 按前台连续播放的实际时间计算，可设为 30 秒以上的整数 |
| 观看比例 | 65% | 按实际播放的视频长度计算，可设为 1% 至 100% |

在「调整规则」中可以只选一项。两项都开时，先达到哪一项就记录。例如用两倍速看 40 秒的视频，实际播放 13 秒就达到了 65%。暂停、切到后台或拖动进度条会重新计时。时长未知时只按时间判断。

扩展从站点读取匹配清单，在浏览器内核对链接。**未匹配时不上传当前链接，也不在站点写入记录。** 匹配成功后，只提交当前账号、站内条目 ID 和已看操作，保留「想看」状态。B 站分 P 分别匹配。同名内容、匹配不唯一或缺少可靠链接时会跳过。直播、跨域嵌入和特殊播放器可能无法识别。

误标了可以在网站的「节目管理 → 看过」中撤销。站内点击观看链接时的自动标记与扩展的播放检测各自独立。

## 开发与许可

上线前的测试版使用 `1.0.0-beta.N`，上线版使用 `1.0.0-rc`。请保持 `package.json` 的 `version` 与扩展清单的 `version_name` 一致。清单中的 `version` 使用纯数字，每次发布递增末段。

直接加载 [extension](extension) 目录即可开发。修改后在扩展管理页重新加载，再刷新视频页。测试使用 Node.js 22.13 或更新版本，运行 `npm test`，无需安装额外依赖。

链接解析逻辑来自 [Pickwave 的 lib/video.ts](https://github.com/LopoaySyen/pickwave/blob/main/lib/video.ts)，随扩展保存在 [video.js](extension/video.js)。黑猫图标、横幅和演示插画来自 Pickwave 项目。

© 2026 [LopoaySyen](https://github.com/LopoaySyen) · [MIT + No Capture 1.1](LICENSE) · `LicenseRef-MITNC-1.1`
