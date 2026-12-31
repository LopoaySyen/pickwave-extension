<p align="center">
  <a href="https://github.com/LopoaySyen/pickwave"><img src="docs/pickwave.svg" width="100%" alt="Pickwave"></a>
</p>

<h3 align="center">Pickwave for Chrome and Edge · Share a find without leaving the video</h3>
<p align="center"><a href="README.md">简体中文</a>　·　<strong>English</strong></p>
<p align="center">
  <a href="https://github.com/LopoaySyen/pickwave-extension/releases"><strong>View GitHub Releases ↗</strong></a>　·　<a href="#install">Install</a>　·　<a href="https://github.com/LopoaySyen/pickwave/blob/main/README.en.md">Website source</a>　·　<a href="LICENSE">MITNC-1.1</a>
</p>

Found a slow train to the sea that both *Movie night* and *Day trips* would love? Click the cat in your toolbar, check the title and link, add a note and choose your groups.

<p align="center">
  <img src="docs/extension-en.png" width="100%" alt="Sharing a video with two groups and setting the auto-mark threshold to 30 seconds or 65% watched.">
  <br><sub>Captured in Edge with a fictional account, site and sample video.</sub>
</p>

## Install

**`1.0.0-rc.1`** runs in desktop **Chrome and Edge**. Extract the download and load it directly. No build or Node.js installation is required.

1. Visit [GitHub Releases](https://github.com/LopoaySyen/pickwave-extension/releases) and choose `pickwave-extension.zip` under **Assets** in the latest release. Extract it into a folder you plan to keep.
2. Open `edge://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked**, select **the folder that directly contains `manifest.json`**, then pin Pickwave to your toolbar.
4. Click the cat to open the setup tab. Paste your Pickwave site URL, choose **Connect and save** and allow access when prompted. The extension checks the site automatically. If you're already signed in with this browser profile, you'll see your name.
5. If you see **Connected · Sign in required**, choose **Sign in on Pickwave**. Return to the setup tab after signing in. It checks your account again without asking for the address. Once you see your name, open a video and click the cat to share it.

**Updating an existing installation?** Extract the new ZIP into the same folder, overwrite the old files and click **Reload** for Pickwave on the extensions page. Keep the extension installed to retain your site and settings.

[Running Pickwave locally?](https://github.com/LopoaySyen/pickwave/blob/main/README.en.md#run-locally) The default address is `http://127.0.0.1:5173`. To switch sites, use **Extension settings → Pickwave site → Change**. Accounts and history stay separate. Enable auto-mark again after switching.

Starting with `1.0.0-beta.2`, connecting hides the install reminder on that site. Switching sites restores the reminder on the previous site. Dismissing it manually lasts only for the current browser session. The setup guide stays in the footer.

## Choose your audience

- **All groups** includes groups you create or join later. Use **Selected groups** to limit a pick to specific groups. Change your mind later in **My library → My picks** on the website.
- Expand **Details & link** to correct the category, creator, runtime or year. You can uncheck **I’ve already watched this** before sharing.
- Your groups can see your name and note. Public picks count your vote and hide your name and groups. Uncheck **Show anonymously in Public** to keep the note within your groups.

## Track what you watch

Open the extension on a supported video site and turn on **Auto-mark**. Grant access to each domain separately. If you declined earlier, use the same switch to try again. Manual sharing still works with auto-mark off.

| Condition | Default | How it works |
| --- | --- | --- |
| Playback time | 30 seconds | Continuous foreground playback in real seconds. Set any whole number from 30 up. |
| Video watched | 65% | The portion actually played, from 1% to 100%. |

Enable one condition or both in **Extension settings**. With both enabled, the first one you meet counts. At double speed, 13 seconds of playback covers 65% of a 40-second video. Pausing, switching tabs or seeking restarts the count. Only the time rule applies when the duration is unknown.

The extension reads the catalog and matches links in your browser. **No match means no link upload and no database write.** For a match, it sends the signed-in account, Pickwave item ID and watched action. Saved picks stay on your watchlist. Bilibili parts are matched individually. Ambiguous links and title-only matches are skipped. Live streams, embedded players and custom players may not work.

Undo a mark in **My library → Watched**. The website has a separate setting for marking a title when you open its watch link.

## Development and license

The pre-launch builds used `1.0.0-beta.N`. The launch release is `1.0.0-rc`. Keep the package version and the manifest’s `version_name` in sync. Increment the last component of the numeric manifest `version` for each release.

Load [extension](extension) directly. After editing, reload the extension and refresh the video page. Run `npm test` with Node.js 22.13 or later. The tests have no third-party dependencies.

[video.js](extension/video.js) contains the link parser from [Pickwave’s lib/video.ts](https://github.com/LopoaySyen/pickwave/blob/main/lib/video.ts). The cat icon, banner and sample illustrations come from the Pickwave project.

© 2026 [LopoaySyen](https://github.com/LopoaySyen) · [MIT + No Capture 1.1](LICENSE) · `LicenseRef-MITNC-1.1`
