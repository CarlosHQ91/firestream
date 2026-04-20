(function () {
  'use strict';

  // ─── DIRECT URL EXTRACTOR ───────────────────────────────────────────────────
  async function getDirectUrl(filePageUrl) {
    try {
      const res = await fetch(filePageUrl, { credentials: 'omit' });
      const text = await res.text();

      // Priority selectors
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'text/html');

      const selectors = [
        '#downloadButton',
        'a[id*="download"]',
        'a[aria-label*="Download"]',
        '.pft-btn-dwnld a',
      ];

      for (const sel of selectors) {
        const el = doc.querySelector(sel);
        if (el && el.href && /download\d*\.mediafire\.com/.test(el.href)) {
          return el.href;
        }
      }

      // Regex fallback
      const m1 = text.match(/["'](https?:\/\/download\d*\.mediafire\.com\/[^"']+\.mp4[^"']*)['"]/i);
      if (m1) return m1[1];

      const m2 = text.match(/href=["'](https?:\/\/[a-z0-9]+\.mediafire\.com\/[^"']+\.mp4[^"']*)['"]/i);
      if (m2) return m2[1];

      return null;
    } catch (e) {
      console.warn('[MF Player] fetch error:', e);
      return null;
    }
  }

  // ─── OVERLAY PLAYER ─────────────────────────────────────────────────────────
  function openPlayer(videoUrl, title) {
    document.getElementById('mf-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mf-overlay';
    overlay.innerHTML = `
      <div class="mf-backdrop"></div>
      <div class="mf-box">
        <div class="mf-header">
          <div class="mf-icon">▶</div>
          <span class="mf-title" title="${title}">${title}</span>
          <button class="mf-close" id="mf-close">✕</button>
        </div>
        <div class="mf-video-wrap">
          <video id="mf-vid" controls autoplay playsinline>
            <source src="${videoUrl}" type="video/mp4">
          </video>
          <div class="mf-err" id="mf-err">
            ⚠️ MediaFire bloqueó el stream directo. Intenta abrir la página del archivo.
          </div>
        </div>
        <div class="mf-footer">
          <span>MediaFire Stream Player</span>
          <a href="${videoUrl}" target="_blank" class="mf-dl-link">⬇ Descargar</a>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = () => overlay.remove();
    document.getElementById('mf-close').addEventListener('click', close);
    overlay.querySelector('.mf-backdrop').addEventListener('click', close);

    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
    });

    const vid = document.getElementById('mf-vid');
    vid.addEventListener('error', () => {
      document.getElementById('mf-err').style.display = 'flex';
      vid.style.display = 'none';
    });
  }

  // ─── FOLDER PAGE ────────────────────────────────────────────────────────────
  const _processedUrls = new Set();

  function makePlayBtn(href, fileName, insertTarget, insertMethod) {
    const key = href.split('?')[0];
    if (_processedUrls.has(key)) return;
    _processedUrls.add(key);

    const btn = document.createElement('button');
    btn.className = 'mf-play-btn';
    btn.innerHTML = '▶ Play';
    btn.title = `Reproducir: ${fileName}`;

    btn.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      btn.innerHTML = '<span class="mf-spin">⏳</span>';
      btn.disabled = true;

      const fullUrl = href.startsWith('http') ? href : `https://www.mediafire.com${href}`;
      const direct = await getDirectUrl(fullUrl);

      btn.innerHTML = '▶ Play';
      btn.disabled = false;
      if (direct) openPlayer(direct, fileName);
      else window.open(fullUrl, '_blank');
    });

    if (insertMethod === 'append') insertTarget.appendChild(btn);
    else insertTarget.insertAdjacentElement(insertMethod, btn);
  }

  function processFolder() {
    // ── Strategy 1: target li.row_container rows (MediaFire list view) ──
    document.querySelectorAll('li.row_container.file:not([data-mf-done])').forEach(row => {
      const filenameLink = row.querySelector('a.foldername');
      if (!filenameLink) return;

      const href = filenameLink.getAttribute('href') || '';
      if (!/\.mp4\/file$/i.test(href)) return;

      row.dataset.mfDone = '1';
      const fileName = decodeURIComponent(href.split('/').slice(-2, -1)[0]);
      const target = row.querySelector('.filename_outer') || filenameLink.parentElement;
      makePlayBtn(href, fileName, target, 'append');
    });

    // ── Strategy 2: fallback for grid view or other layouts ──
    document.querySelectorAll('a[href]:not([data-mf-done])').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (!/\/file\/[^/]+\/[^/]+\.mp4\/file$/i.test(href)) return;
      if (_processedUrls.has(href.split('?')[0])) { link.dataset.mfDone = '1'; return; }
      link.dataset.mfDone = '1';
      const fileName = decodeURIComponent(href.split('/').slice(-2, -1)[0]);
      makePlayBtn(href, fileName, link, 'afterend');
    });
  }

  // ─── FILE PAGE ──────────────────────────────────────────────────────────────
  function processFilePage() {
    if (!/\.mp4/i.test(window.location.pathname)) return;

    let directUrl = null;

    const selectors = ['#downloadButton', 'a[id*="download"]', 'a[aria-label*="Download"]'];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.href && /download\d*\.mediafire\.com/.test(el.href)) {
        directUrl = el.href;
        break;
      }
    }

    if (!directUrl) {
      const m = document.documentElement.innerHTML.match(
        /["'](https?:\/\/download\d*\.mediafire\.com\/[^"']+\.mp4[^"']*)['"]/i
      );
      if (m) directUrl = m[1];
    }

    if (!directUrl) return;

    const fileName = decodeURIComponent(
      window.location.pathname.split('/').find(p => /\.mp4$/i.test(p)) || 'video.mp4'
    );

    const bar = document.createElement('div');
    bar.id = 'mf-filepage-bar';
    bar.innerHTML = `
      <div class="mf-fp-label">▶ MediaFire Stream Player — <em>${fileName}</em></div>
      <button class="mf-fp-btn" id="mf-fp-play">▶ Reproducir ahora</button>
    `;
    document.body.insertBefore(bar, document.body.firstChild);

    document.getElementById('mf-fp-play').addEventListener('click', () => {
      openPlayer(directUrl, fileName);
    });
  }

  // ─── INIT ────────────────────────────────────────────────────────────────────
  function init() {
    const path = window.location.pathname;

    if (path.includes('/folder/')) {
      processFolder();
      const obs = new MutationObserver(processFolder);
      obs.observe(document.body, { childList: true, subtree: true });
    } else if (path.includes('/file/') && path.endsWith('/file')) {
      const run = () => setTimeout(processFilePage, 1200);
      document.readyState === 'complete' ? run() : window.addEventListener('load', run);
    }
  }

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', init)
    : init();
})();
