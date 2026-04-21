# 🔥 FireStream

> Stream MP4 videos directly from public MediaFire folders — no downloads needed.

FireStream is a Chrome/Edge browser extension that injects an inline video player into MediaFire pages, letting you watch MP4 files instantly without ever downloading them.

---

## ✨ Features

- ▶ **Play button** injected next to every `.mp4` file in MediaFire folder listings
- 🎬 **Inline overlay player** with controls, fullscreen, and keyboard support (`Esc` to close)
- 📄 **File page bar** — opens a player banner when browsing a direct `.mp4` file page
- ⚡ Resolves the direct stream URL automatically (no API keys, no backend)
- 🧠 MutationObserver support for dynamically loaded folder content

---

## 📊 Language Composition

- **JavaScript**: 56.7%
- **CSS**: 43.3%

---

## 📦 Installation (unpacked / developer mode)

1. Clone or download this repo
2. Open Chrome/Edge and go to `chrome://extensions/`
3. Enable **Developer mode** (toggle top-right)
4. Click **Load unpacked** → select the `Plugin/` folder
5. Navigate to any public MediaFire folder with `.mp4` files and click **▶ Play**

---

## 🗂 Project Structure

```
Plugin/
├── manifest.json     # Extension manifest (MV3)
├── content.js        # Core logic — URL resolver + player injection
├── player.css        # Overlay & button styles
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🛠 How It Works

1. On a **folder page**: scans all `<a>` links matching `.mp4/file`, injects a `▶ Play` button beside each one.
2. On click: fetches the file page, parses the HTML for the direct `download*.mediafire.com` URL.
3. Opens a **modal overlay** with a native HTML5 `<video>` element pointing to the direct URL.
4. On a **file page**: detects the download URL from the existing DOM and injects a top banner with a play button.

---

## ⚠️ Limitations

- Only works with **public** MediaFire files (no login required files)
- MediaFire may update their HTML structure and break URL extraction — open an issue if that happens
- Direct streaming may be blocked by MediaFire's CDN in some regions

---

## 📄 License

MIT — free to use, modify, and distribute.