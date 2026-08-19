// dsh-skin-center — Browser half（免构建的 __ModuleLoader__ 模块）
//
// 与动态插件版的差异：
//   - 图片/视频不再走 base64 RPC：fetch('/skin-center/info?path=…') 拿到
//     /skin-center/media/<token> 直出 URL（视频可 Range 边下边播）
//   - styles.insert 是动态插件专属内置符号，这里用自实现的 <style> 注入器
//   - localStorage / document / fetch 均为浏览器原生能力
window.__ModuleLoader__.load({
  id: "dsh-skin-center",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    let react = require("react");

    // ---------- 静态组件样式（幂等注入） ----------
    const STATIC_CSS_ID = "dsh-skin-center/style";
    const CSS = [
      '.dsh-skin-wrap{display:flex;flex-direction:column;gap:14px}',
      '.dsh-skin-title{font-size:15px;font-weight:700;color:var(--dsw-alias-label-primary)}',
      '.dsh-skin-sub{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.6}',
      '.dsh-skin-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px}',
      '.dsh-skin-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:8px;background:var(--dsw-alias-bg-layer-1);cursor:pointer;position:relative;-webkit-user-select:none;user-select:none}',
      '.dsh-skin-card:hover{border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-skin-active{border:2px solid var(--dsw-alias-brand-primary);padding:7px}',
      '.dsh-skin-swatch{height:76px;border-radius:8px;margin-bottom:8px;position:relative}',
      '.dsh-skin-name{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);word-break:break-all}',
      '.dsh-skin-row{display:flex;gap:8px;align-items:center;margin-top:2px;flex-wrap:wrap}',
      '.dsh-skin-input{flex:1;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:13px}',
      '.dsh-skin-btn{padding:7px 14px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:13px;cursor:pointer}',
      '.dsh-skin-btn:hover{border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-skin-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-bg-overlay);border-color:transparent}',
      '.dsh-skin-btn-primary:hover{opacity:0.92}',
      '.dsh-skin-hint{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.6}',
      '.dsh-skin-ok{font-size:12px;color:var(--dsw-alias-state-success-primary)}',
      '.dsh-skin-err{font-size:12px;color:var(--dsw-alias-state-error-primary)}',
      '.dsh-skin-cmd{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:10px 12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsh-skin-cmd-head{font-size:12px;font-weight:700;color:var(--dsw-alias-label-secondary);margin-bottom:6px}',
      '.dsh-skin-thumb{max-width:220px;max-height:110px;border-radius:8px;display:block;margin:8px 0;cursor:zoom-in}',
      '.dsh-skin-video{max-width:220px;max-height:110px;border-radius:8px;display:block;margin:8px 0;background:#000}',
      '.dsh-skin-status{font-size:12px;color:var(--dsw-alias-label-primary)}',
      '.dsh-skin-preview{width:180px;height:100px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);overflow:hidden}',
      '.dsh-skin-preview video{width:100%;height:100%;object-fit:cover;display:block}',
      '.dsh-skin-saved-label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);margin-top:2px}',
      '.dsh-skin-video-icon{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:22px}',
      '.dsh-skin-remove{position:absolute;top:6px;right:6px;width:20px;height:20px;border-radius:50%;border:none;background:rgba(0,0,0,0.5);color:#fff;font-size:12px;line-height:1;cursor:pointer;display:none;padding:0}',
      '.dsh-skin-card:hover .dsh-skin-remove{display:block}',
      '.dsh-skin-diag{font-family:ui-monospace,Consolas,monospace;font-size:11px;line-height:1.6;white-space:pre-wrap;word-break:break-all;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:8px;padding:10px;color:var(--dsw-alias-label-primary)}',
      '.dsh-skin-lb{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.72);pointer-events:auto;cursor:zoom-out}',
      '.dsh-skin-lb img{max-width:86vw;max-height:86vh;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,0.5)}',
      '.dsh-skin-lb video{max-width:86vw;max-height:86vh;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,0.5)}',
      '.dsh-skin-lb-name{position:absolute;bottom:30px;left:50%;transform:translateX(-50%);color:#fff;font-size:13px;background:rgba(0,0,0,0.55);padding:6px 14px;border-radius:999px;white-space:nowrap}',
    ].join('\n');

    function injectStaticCss() {
      if (typeof document === "undefined") return;
      if (document.querySelector("style[data-plugin-css=" + JSON.stringify(STATIC_CSS_ID) + "]") !== null) return;
      const tag = document.createElement("style");
      tag.dataset.plugin = "dsh-skin-center";
      tag.dataset.pluginCss = STATIC_CSS_ID;
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }

    // 动态样式（当前皮肤壁纸），返回 disposer
    function insertStyle(css) {
      const tag = document.createElement("style");
      tag.dataset.plugin = "dsh-skin-center";
      tag.dataset.pluginCss = "dsh-skin-center/dynamic";
      tag.textContent = css;
      document.head.appendChild(tag);
      return function () { tag.remove(); };
    }

    const inject = ["slots", "theme"];

    function apply(ctx) {
      injectStaticCss();

      let current = null;
      const listeners = new Set();
      function setCurrent(next) {
        current = next;
        listeners.forEach(function (fn) { try { fn(current) } catch (e) {} });
      }
      function subscribe(fn) { listeners.add(fn); return function () { listeners.delete(fn); }; }

      let preview = null;
      const previewListeners = new Set();
      function setPreview(next) {
        preview = next;
        previewListeners.forEach(function (fn) { try { fn(preview) } catch (e) {} });
      }
      function subscribePreview(fn) { previewListeners.add(fn); return function () { previewListeners.delete(fn); }; }

      const STORAGE_KEY = 'dsh.skincenter.saved.v1';
      let savedList = [];
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) savedList = arr.filter(function (e) { return e && typeof e.path === 'string'; });
          }
        }
      } catch (e) { savedList = []; }
      const savedListeners = new Set();
      function notifySaved() { savedListeners.forEach(function (fn) { try { fn(savedList) } catch (e) {} }); }
      function subscribeSaved(fn) { savedListeners.add(fn); return function () { savedListeners.delete(fn); }; }
      function persistSaved() {
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList));
        } catch (e) {}
      }
      function isSavedPath(p) {
        const np = String(p || '').trim().toLowerCase();
        return savedList.some(function (e) { return String(e.path).trim().toLowerCase() === np; });
      }
      function saveSkinEntry(spec) {
        const p = String(spec.path || '').trim();
        if (!p) return { ok: false, error: '没有可保存的路径' };
        if (isSavedPath(p)) return { ok: false, error: '该背景已在列表中' };
        savedList = savedList.concat([{
          id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
          name: spec.name || p,
          path: p,
          kind: spec.kind === 'video' ? 'video' : 'image',
          size: spec.size || 0,
          savedAt: Date.now(),
        }]);
        persistSaved();
        notifySaved();
        return { ok: true, name: spec.name || p };
      }
      function removeSavedEntry(id) {
        savedList = savedList.filter(function (e) { return e.id !== id; });
        persistSaved();
        notifySaved();
      }
      function looksVideo(p) {
        return /\.(mp4|m4v|webm|mov)([?#].*)?$/i.test(String(p || ''));
      }
      const thumbCache = {};

      function loadSkinInfo(p) {
        return fetch('/skin-center/info?path=' + encodeURIComponent(p)).then(function (r) { return r.json(); });
      }

      let activeVideoEl = null;
      ctx.effect(function () {
        return function () {
          if (activeVideoEl && activeVideoEl.parentNode) { try { activeVideoEl.parentNode.removeChild(activeVideoEl); } catch (e) {} }
          activeVideoEl = null;
        };
      });

      const BRAND = '--dsw-alias-brand-primary';
      const glassLight = {
        '--dsw-alias-bg-base': 'rgba(250,251,255,0.38)',
        '--dsw-alias-bg-layer-1': 'rgba(255,255,255,0.55)',
        '--dsw-alias-bg-layer-2': 'rgba(255,255,255,0.50)',
        '--dsw-alias-bg-layer-3': 'rgba(255,255,255,0.45)',
        '--dsw-alias-bg-module-platform': 'rgba(245,247,252,0.50)',
        '--dsw-alias-bg-multi-select': 'rgba(255,255,255,0.50)',
        '--dsw-alias-bg-overlay': 'rgba(255,255,255,0.92)',
        '--dsw-specific-sidebar-fill': 'rgba(246,247,251,0.55)',
        '--dsw-specific-input-major': 'rgba(255,255,255,0.55)',
        '--dsw-specific-menu': 'rgba(255,255,255,0.85)',
      };
      const glassDark = {
        '--dsw-alias-bg-base': 'rgba(9,11,20,0.42)',
        '--dsw-alias-bg-layer-1': 'rgba(22,25,38,0.55)',
        '--dsw-alias-bg-layer-2': 'rgba(30,34,50,0.50)',
        '--dsw-alias-bg-layer-3': 'rgba(34,38,56,0.45)',
        '--dsw-alias-bg-module-platform': 'rgba(26,29,44,0.50)',
        '--dsw-alias-bg-multi-select': 'rgba(26,29,44,0.50)',
        '--dsw-alias-bg-overlay': 'rgba(16,18,30,0.90)',
        '--dsw-specific-sidebar-fill': 'rgba(11,13,22,0.55)',
        '--dsw-specific-input-major': 'rgba(22,25,38,0.55)',
        '--dsw-specific-menu': 'rgba(24,27,40,0.85)',
      };
      const IMAGE_TINT = {
        light: {
          '--dsw-alias-bg-base': 'rgba(250,251,255,0.28)',
          '--dsw-alias-bg-layer-1': 'rgba(255,255,255,0.55)',
          '--dsw-alias-bg-layer-2': 'rgba(255,255,255,0.50)',
          '--dsw-alias-bg-layer-3': 'rgba(255,255,255,0.45)',
          '--dsw-alias-bg-module-platform': 'rgba(245,247,252,0.50)',
          '--dsw-alias-bg-multi-select': 'rgba(255,255,255,0.50)',
          '--dsw-alias-bg-overlay': 'rgba(255,255,255,0.92)',
          '--dsw-specific-sidebar-fill': 'rgba(246,247,251,0.50)',
          '--dsw-specific-input-major': 'rgba(255,255,255,0.55)',
          '--dsw-specific-menu': 'rgba(255,255,255,0.85)',
        },
        dark: {
          '--dsw-alias-bg-base': 'rgba(9,11,20,0.28)',
          '--dsw-alias-bg-layer-1': 'rgba(22,25,38,0.55)',
          '--dsw-alias-bg-layer-2': 'rgba(30,34,50,0.50)',
          '--dsw-alias-bg-layer-3': 'rgba(34,38,56,0.45)',
          '--dsw-alias-bg-module-platform': 'rgba(26,29,44,0.50)',
          '--dsw-alias-bg-multi-select': 'rgba(26,29,44,0.50)',
          '--dsw-alias-bg-overlay': 'rgba(16,18,30,0.90)',
          '--dsw-specific-sidebar-fill': 'rgba(11,13,22,0.50)',
          '--dsw-specific-input-major': 'rgba(22,25,38,0.55)',
          '--dsw-specific-menu': 'rgba(24,27,40,0.85)',
        },
      };
      const SKIN_TINTS = {
        sakura: {
          light: {
            '--dsw-alias-bg-base': 'rgba(255,242,247,0.35)',
            '--dsw-alias-bg-layer-1': 'rgba(255,255,255,0.50)',
            '--dsw-alias-bg-layer-2': 'rgba(255,255,255,0.45)',
            '--dsw-specific-sidebar-fill': 'rgba(255,240,246,0.50)',
          },
          dark: {
            '--dsw-alias-bg-base': 'rgba(30,16,28,0.60)',
            '--dsw-specific-sidebar-fill': 'rgba(28,16,26,0.60)',
            '--dsw-specific-input-major': 'rgba(38,22,36,0.60)',
          },
        },
      };

      const DRIFT = '@keyframes dshSkinDrift{0%{background-position:20% 20%}100%{background-position:80% 80%}}';
      const SKINS = [
        {
          id: 'aurora', name: '极光', color: '#0f0c29', brand: '#8b7cf6',
          image: 'linear-gradient(120deg,#0f0c29 0%,#302b63 25%,#24243e 50%,#1e2a5a 75%,#0f0c29 100%)',
          size: '400% 400%', anim: 'dshSkinAurora 18s linear infinite',
          keyframes: '@keyframes dshSkinAurora{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}',
        },
        {
          id: 'ocean', name: '深海', color: '#031426', brand: '#38c8ff',
          image: 'radial-gradient(circle at 75% 25%,rgba(56,200,255,0.35),transparent 45%),linear-gradient(180deg,#020111 0%,#0b2a52 50%,#0a4c7e 100%)',
          size: '150% 150%', anim: 'dshSkinDrift 20s ease-in-out infinite alternate', keyframes: DRIFT,
        },
        {
          id: 'sakura', name: '樱粉', color: '#ffe3ec', brand: '#ff6fa5',
          image: 'radial-gradient(circle at 12% 18%,rgba(255,255,255,0.65),transparent 38%),radial-gradient(circle at 88% 78%,rgba(255,150,180,0.5),transparent 42%),linear-gradient(135deg,#fff0f5 0%,#ffb6c9 50%,#f79bb8 100%)',
          size: '140% 140%', anim: 'dshSkinDrift 26s ease-in-out infinite alternate', keyframes: DRIFT,
        },
        {
          id: 'starry', name: '星夜', color: '#06070f', brand: '#a5b4ff',
          image: 'radial-gradient(1.2px 1.2px at 18% 22%,#ffffff,transparent 60%),radial-gradient(1px 1px at 62% 12%,#dfe7ff,transparent 60%),radial-gradient(1.5px 1.5px at 82% 32%,#ffffff,transparent 60%),radial-gradient(1px 1px at 35% 60%,#cfd8ff,transparent 60%),radial-gradient(1.2px 1.2px at 55% 82%,#ffffff,transparent 60%),radial-gradient(1px 1px at 8% 78%,#dfe7ff,transparent 60%),radial-gradient(1.5px 1.5px at 92% 68%,#ffffff,transparent 60%),radial-gradient(1px 1px at 45% 35%,#e6ebff,transparent 60%),linear-gradient(180deg,#06070f 0%,#0d1226 100%)',
          size: '260px 260px,340px 340px,400px 400px,300px 300px,360px 360px,280px 280px,420px 420px,320px 320px,cover',
          anim: 'dshSkinStars 60s linear infinite',
          keyframes: '@keyframes dshSkinStars{0%{background-position:0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0}100%{background-position:80px 40px,-60px 30px,40px -50px,-40px -30px,60px 20px,-30px -60px,20px 50px,50px -20px,0 0}}',
        },
        {
          id: 'cyber', name: '赛博', color: '#05000f', brand: '#ff2ec4',
          image: 'radial-gradient(circle at 18% 20%,rgba(255,46,196,0.3),transparent 50%),radial-gradient(circle at 82% 78%,rgba(0,229,255,0.3),transparent 50%),linear-gradient(135deg,#05000f 0%,#14082e 100%)',
          size: '160% 160%', anim: 'dshSkinDrift 18s ease-in-out infinite alternate', keyframes: DRIFT,
        },
        {
          id: 'sunset', name: '落日', color: '#2b1055', brand: '#ff8a5c',
          image: 'linear-gradient(160deg,#2b1055 0%,#7597de 45%,#ff9a76 78%,#ffc98a 100%)',
          size: '160% 160%', anim: 'dshSkinDrift 22s ease-in-out infinite alternate', keyframes: DRIFT,
        },
      ];

      function skinTint(skin) {
        const out = {};
        Object.keys(glassLight).forEach(function (k) {
          out[k] = { light: glassLight[k], dark: glassDark[k] };
        });
        if (skin) {
          const extra = SKIN_TINTS[skin.id];
          if (extra) {
            if (extra.light) Object.keys(extra.light).forEach(function (k) {
              if (out[k]) out[k].light = extra.light[k];
            });
            if (extra.dark) Object.keys(extra.dark).forEach(function (k) {
              if (out[k]) out[k].dark = extra.dark[k];
            });
          }
          if (skin.brand) {
            out[BRAND] = { light: skin.brand, dark: skin.brand };
          }
        }
        return out;
      }

      function imageTint() {
        const out = {};
        Object.keys(IMAGE_TINT.light).forEach(function (k) {
          out[k] = { light: IMAGE_TINT.light[k], dark: IMAGE_TINT.dark[k] };
        });
        return out;
      }

      let activeSheet = null;
      let activeTokens = null;
      let activeWallpaperCss = null;

      function clearFx() {
        if (activeSheet) { try { activeSheet(); } catch (e) {} activeSheet = null; }
        if (activeTokens) { try { activeTokens(); } catch (e) {} activeTokens = null; }
        if (activeVideoEl && activeVideoEl.parentNode) { try { activeVideoEl.parentNode.removeChild(activeVideoEl); } catch (e) {} }
        activeVideoEl = null;
        activeWallpaperCss = null;
      }

      function applySkin(spec) {
        try {
          clearFx();
          if (!spec) { setCurrent(null); return; }
          if (spec.kind === 'video') {
            const url = spec.dataUrl || spec.url;
            activeWallpaperCss = { kind: 'video', url: url };
            let css = 'body{';
            css += 'background-color:#0a0c14!important;';
            css += 'background-image:none!important;';
            css += 'animation:none!important;';
            css += '}';
            activeSheet = insertStyle(css);
            try {
              const video = document.createElement('video');
              video.src = url;
              video.autoplay = true;
              video.loop = true;
              video.muted = true;
              video.playsInline = true;
              video.style.position = 'fixed';
              video.style.top = '0';
              video.style.left = '0';
              video.style.width = '100%';
              video.style.height = '100%';
              video.style.objectFit = 'cover';
              video.style.zIndex = '-1';
              video.style.pointerEvents = 'none';
              video.style.background = '#0a0c14';
              document.body.insertBefore(video, document.body.firstChild);
              activeVideoEl = video;
            } catch (e2) {}
            activeTokens = ctx.get('theme').overrideTokens('skin-center', imageTint());
            setCurrent(spec);
            return;
          }
          let color, image, size, anim, keyframes, fixed;
          if (spec.kind === 'image') {
            const url = spec.dataUrl || spec.url;
            fixed = true;
            color = '#0a0c14';
            image = 'linear-gradient(rgba(8,10,18,0.10),rgba(8,10,18,0.18)),url("' + url + '")';
            size = 'cover';
            anim = '';
            keyframes = '';
          } else {
            const s = spec.skin;
            fixed = false;
            color = s.color;
            image = s.image;
            size = s.size;
            anim = s.anim;
            keyframes = s.keyframes;
          }
          activeWallpaperCss = { color, image, size };
          let css = 'body{';
          css += 'background-color:' + color + '!important;';
          css += 'background-image:' + image + '!important;';
          css += 'background-size:' + size + '!important;';
          css += 'background-position:center!important;';
          css += 'background-repeat:no-repeat!important;';
          if (fixed) css += 'background-attachment:fixed!important;';
          if (anim) css += 'animation:' + anim + '!important;';
          else css += 'animation:none!important;';
          css += '}';
          if (keyframes) css += keyframes;
          activeSheet = insertStyle(css);
          const tint = spec.kind === 'builtin' ? skinTint(spec.skin) : imageTint();
          activeTokens = ctx.get('theme').overrideTokens('skin-center', tint);
          setCurrent(spec);
        } catch (err) {
          try { clearFx(); } catch (e2) {}
          setCurrent(null);
          throw err;
        }
      }

      function fmtSize(n) {
        if (typeof n !== 'number' || n <= 0) return '';
        if (n < 1024) return n + ' B';
        if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
        return (n / 1048576).toFixed(1) + ' MB';
      }

      function applyCustomPath(raw, done) {
        const p = String(raw == null ? '' : raw).trim();
        if (!p) { done({ ok: false, error: '请输入图片路径' }); return; }
        if (/^https?:\/\//i.test(p)) {
          const isVid = looksVideo(p);
          try {
            applySkin({ kind: isVid ? 'video' : 'image', name: p, path: p, url: p, size: 0 });
            done({ ok: true, name: p, size: 0, kind: isVid ? 'video' : 'image' });
          } catch (err) {
            done({ ok: false, error: '应用失败: ' + String((err && err.message) || err) });
          }
          return;
        }
        loadSkinInfo(p).then(function (res) {
          if (res && res.ok && res.url) {
            try {
              thumbCache[p] = res.url;
              applySkin({ kind: res.kind === 'video' ? 'video' : 'image', name: res.name, path: p, url: res.url, size: res.size });
              done({ ok: true, name: res.name, size: res.size, kind: res.kind });
            } catch (err) {
              done({ ok: false, error: '应用失败: ' + String((err && err.message) || err) });
            }
          } else {
            done({ ok: false, error: res && res.error ? res.error : '加载失败' });
          }
        }).catch(function (err) {
          done({ ok: false, error: String((err && err.message) || err) });
        });
      }

      function runDiagnostics() {
        const out = {};
        try {
          const doc = typeof document !== 'undefined' ? document : null;
          if (!doc) { out.error = 'document 不可用'; return out; }
          const body = doc.body;
          out.darkAttr = body.hasAttribute('data-ds-dark-theme');
          out.bgBaseInline = body.style.getPropertyValue('--dsw-alias-bg-base') || '(空)';
          const cs = getComputedStyle(body);
          out.bodyBgColor = cs.backgroundColor;
          out.bodyBgImageLen = String(cs.backgroundImage || '').length;
          out.styleTags = doc.querySelectorAll('style[data-plugin="dsh-skin-center"]').length;
          const frame = doc.querySelector('.pI_x6G_frame');
          if (frame) out.frameBgColor = getComputedStyle(frame).backgroundColor;
        } catch (err) {
          out.error = String((err && err.message) || err);
        }
        return out;
      }

      function SavedSkinCard(props) {
        const entry = props.entry;
        const active = !!props.active;
        const [thumb, setThumb] = react.useState(thumbCache[entry.path] || null);
        react.useEffect(function () {
          if (thumb || entry.kind === 'video') return undefined;
          let alive = true;
          loadSkinInfo(entry.path).then(function (res) {
            if (alive && res && res.ok && res.url) { thumbCache[entry.path] = res.url; setThumb(res.url); }
          }).catch(function () {});
          return function () { alive = false; };
        }, [entry.path, thumb, entry.kind]);
        const swatchStyle = thumb
          ? { backgroundImage: 'url("' + thumb + '")', backgroundColor: '#0a0c14', backgroundSize: 'cover', backgroundPosition: 'center' }
          : { background: 'linear-gradient(135deg,#1c2033,#343a52)' };
        return react.createElement('div', {
          key: entry.id,
          title: entry.path,
          className: 'dsh-skin-card' + (active ? ' dsh-skin-active' : ''),
          onClick: function () { props.onApply(entry); },
        },
          react.createElement('div', { className: 'dsh-skin-swatch', style: swatchStyle },
            entry.kind === 'video' && !thumb ? react.createElement('span', { className: 'dsh-skin-video-icon' }, '🎬') : null),
          react.createElement('div', { className: 'dsh-skin-name' }, entry.name),
          react.createElement('div', { className: 'dsh-skin-hint' }, active ? '使用中' : '点击应用'),
          react.createElement('button', {
            className: 'dsh-skin-remove',
            title: '从列表中移除',
            onClick: function (e) { if (e && e.stopPropagation) e.stopPropagation(); props.onRemove(entry.id); },
          }, '×'));
      }

      function SkinCenterSection(props) {
        const [skin, setSkin] = react.useState(current);
        const [path, setPath] = react.useState('');
        const [busy, setBusy] = react.useState(false);
        const [message, setMessage] = react.useState(null);
        const [diag, setDiag] = react.useState(null);
        const [wall, setWall] = react.useState(activeWallpaperCss);
        const [saved, setSaved] = react.useState(savedList);

        react.useEffect(function () {
          return subscribe(function (next) { setSkin(next); setWall(activeWallpaperCss); setMessage(null); });
        }, []);
        react.useEffect(function () {
          return subscribeSaved(function (list) { setSaved(list); });
        }, []);

        function pick(s) {
          try {
            applySkin({ kind: 'builtin', skin: s });
            setWall(activeWallpaperCss);
            setMessage({ kind: 'ok', text: '已切换皮肤: ' + s.name });
          } catch (err) {
            setMessage({ kind: 'err', text: '应用失败: ' + String((err && err.message) || err) });
          }
        }
        function reset() {
          try {
            applySkin(null);
            setWall(null);
            setMessage({ kind: 'ok', text: '已恢复默认外观' });
          } catch (err) {
            setMessage({ kind: 'err', text: '恢复失败: ' + String((err && err.message) || err) });
          }
        }
        function loadPath() {
          setBusy(true);
          setMessage(null);
          applyCustomPath(path, function (r) {
            setBusy(false);
            setWall(activeWallpaperCss);
            if (r.ok) setMessage({ kind: 'ok', text: '已应用背景: ' + r.name });
            else setMessage({ kind: 'err', text: r.error });
          });
        }
        function onKey(e) {
          if (e && e.key === 'Enter') loadPath();
        }
        function showDiag() {
          setDiag(JSON.stringify(runDiagnostics(), null, 2));
        }
        function saveCurrent() {
          if (!skin || (skin.kind !== 'image' && skin.kind !== 'video')) return;
          const r = saveSkinEntry({ name: skin.name, path: skin.path, kind: skin.kind, size: skin.size });
          setSaved(savedList);
          setMessage(r.ok ? { kind: 'ok', text: '已保存到皮肤中心: ' + r.name } : { kind: 'err', text: r.error });
        }
        function applySaved(entry) {
          setBusy(true);
          setMessage(null);
          applyCustomPath(entry.path, function (r) {
            setBusy(false);
            setWall(activeWallpaperCss);
            if (r.ok) setMessage({ kind: 'ok', text: '已应用背景: ' + r.name });
            else setMessage({ kind: 'err', text: r.error });
          });
        }
        function removeSaved(id) {
          removeSavedEntry(id);
          setSaved(savedList);
        }

        const statusLine = skin
          ? (skin.kind === 'builtin' ? '当前皮肤: ' + skin.skin.name : '当前背景: ' + skin.name)
          : '当前使用默认外观';

        const cards = SKINS.map(function (s) {
          const active = skin && skin.kind === 'builtin' && skin.skin.id === s.id;
          return react.createElement('div', {
            key: s.id,
            title: s.name + '（单击或双击应用）',
            className: 'dsh-skin-card' + (active ? ' dsh-skin-active' : ''),
            onClick: function () { pick(s); },
            onDoubleClick: function () { pick(s); },
          },
            react.createElement('div', {
              className: 'dsh-skin-swatch',
              style: { backgroundImage: s.image, backgroundColor: s.color, backgroundSize: '150% 150%' },
            }),
            react.createElement('div', { className: 'dsh-skin-name' }, s.name),
            react.createElement('div', { className: 'dsh-skin-hint' }, active ? '使用中' : '点击应用'));
        });

        const savedCards = saved.map(function (entry) {
          const active = skin && (skin.kind === 'image' || skin.kind === 'video') && String(skin.path).trim().toLowerCase() === String(entry.path).trim().toLowerCase();
          return react.createElement(SavedSkinCard, {
            key: entry.id,
            entry: entry,
            active: active,
            onApply: applySaved,
            onRemove: removeSaved,
          });
        });

        let wallPreview = null;
        if (wall) {
          if (wall.kind === 'video') {
            wallPreview = react.createElement('div', null,
              react.createElement('div', { className: 'dsh-skin-hint' }, '当前视频背景实际渲染效果:'),
              react.createElement('div', { className: 'dsh-skin-preview' },
                react.createElement('video', { src: wall.url, muted: true, autoPlay: true, loop: true, playsInline: true })));
          } else {
            wallPreview = react.createElement('div', null,
              react.createElement('div', { className: 'dsh-skin-hint' }, '当前壁纸实际渲染效果（无遮罩）:'),
              react.createElement('div', {
                className: 'dsh-skin-preview',
                style: { backgroundColor: wall.color, backgroundImage: wall.image, backgroundSize: wall.size, backgroundPosition: 'center', backgroundRepeat: 'no-repeat' },
              }));
          }
        }

        const customActive = skin && (skin.kind === 'image' || skin.kind === 'video');
        const saveRow = customActive
          ? react.createElement('div', { className: 'dsh-skin-row' },
            react.createElement('button', { className: 'dsh-skin-btn', onClick: saveCurrent },
              isSavedPath(skin.path) ? '已保存到皮肤中心 ✓' : '保存到皮肤中心'))
          : null;

        return react.createElement('div', { className: 'dsh-skin-wrap' },
          react.createElement('div', { className: 'dsh-skin-title' }, '皮肤中心'),
          react.createElement('div', { className: 'dsh-skin-sub' },
            '参考 Codex Dream Skin 的交互式皮肤：内置动态背景皮肤一键切换；加载的本地图片/视频可以保存到「我的背景」，以后点击即用。'),
          react.createElement('div', { className: 'dsh-skin-status' }, statusLine),
          wallPreview,
          react.createElement('div', { className: 'dsh-skin-grid' }, cards),
          saved.length > 0
            ? react.createElement('div', null,
              react.createElement('div', { className: 'dsh-skin-saved-label' }, '我的背景 (' + saved.length + ')'),
              react.createElement('div', { className: 'dsh-skin-grid' }, savedCards))
            : null,
          react.createElement('div', { className: 'dsh-skin-row' },
            react.createElement('input', {
              className: 'dsh-skin-input',
              placeholder: '图片/GIF/视频路径，或 http(s) 地址',
              value: path,
              onChange: function (e) { setPath(e.target.value); },
              onKeyDown: onKey,
              disabled: busy,
            }),
            react.createElement('button', { className: 'dsh-skin-btn dsh-skin-btn-primary', onClick: loadPath, disabled: busy },
              busy ? '加载中…' : '加载背景')),
          saveRow,
          message
            ? react.createElement('div', { className: message.kind === 'ok' ? 'dsh-skin-ok' : 'dsh-skin-err' }, message.text)
            : null,
          react.createElement('div', { className: 'dsh-skin-hint' },
            '提示: /background <路径> 快速换肤；相对路径基于当前工作区。图片支持 png / jpg / webp / gif / avif / bmp / svg（≤12 MB），视频支持 mp4 / webm / mov（≤30 MB，静音循环播放）。'),
          react.createElement('div', { className: 'dsh-skin-row' },
            react.createElement('button', { className: 'dsh-skin-btn', onClick: reset }, '恢复默认外观'),
            react.createElement('button', { className: 'dsh-skin-btn', onClick: showDiag }, '运行诊断')),
          diag
            ? react.createElement('pre', { className: 'dsh-skin-diag' }, diag)
            : null);
      }

      function BackgroundCommandCard(props) {
        const node = props && props.node ? props.node : {};
        const raw = typeof node.args === 'string' ? node.args : '';
        const path = raw.trim();
        const [view, setView] = react.useState({ kind: 'loading' });
        const [saveMsg, setSaveMsg] = react.useState(null);

        react.useEffect(function () {
          const outcome = node.outcome;
          if (!outcome) { setView({ kind: 'loading' }); return undefined; }
          if (outcome.kind === 'error') {
            setView({ kind: 'error', text: outcome.text || '背景加载失败' });
            return undefined;
          }
          if (!path) {
            setView({ kind: 'error', text: '缺少图片路径' });
            return undefined;
          }
          let alive = true;
          if (/^https?:\/\//i.test(path)) {
            const isVid = looksVideo(path);
            try {
              applySkin({ kind: isVid ? 'video' : 'image', name: path, path: path, url: path, size: 0 });
              if (isVid) setView({ kind: 'video', src: path, name: path, size: 0 });
              else setView({ kind: 'image', img: path, name: path, size: 0 });
            } catch (err) {
              setView({ kind: 'error', text: String((err && err.message) || err) });
            }
            return function () { alive = false; };
          }
          loadSkinInfo(path).then(function (res) {
            if (!alive) return;
            if (res && res.ok && res.url) {
              try {
                thumbCache[path] = res.url;
                applySkin({ kind: res.kind === 'video' ? 'video' : 'image', name: res.name, path: path, url: res.url, size: res.size });
                if (res.kind === 'video') setView({ kind: 'video', src: res.url, name: res.name, size: res.size });
                else setView({ kind: 'image', img: res.url, name: res.name, size: res.size });
              } catch (err) {
                setView({ kind: 'error', text: String((err && err.message) || err) });
              }
            } else {
              setView({ kind: 'error', text: (res && res.error) || '背景加载失败' });
            }
          }).catch(function (err) {
            if (alive) setView({ kind: 'error', text: String((err && err.message) || err) });
          });
          return function () { alive = false; };
        }, [node.outcome, path]);

        function saveFromCard() {
          const r = saveSkinEntry({ name: view.name, path: path, kind: view.kind === 'video' ? 'video' : 'image', size: view.size });
          setSaveMsg(r.ok ? { kind: 'ok', text: '已保存到皮肤中心（设置 → 皮肤中心 → 我的背景）' } : { kind: 'err', text: r.error });
        }

        let body;
        if (view.kind === 'loading') {
          body = react.createElement('div', { className: 'dsh-skin-status' }, '正在加载背景…');
        } else if (view.kind === 'error') {
          body = react.createElement('div', { className: 'dsh-skin-err' }, '背景加载失败: ' + view.text);
        } else if (view.kind === 'video') {
          body = react.createElement('div', null,
            react.createElement('video', {
              className: 'dsh-skin-video',
              src: view.src,
              muted: true,
              autoPlay: true,
              loop: true,
              playsInline: true,
              onClick: function () { setPreview({ url: view.src, name: view.name, kind: 'video' }); },
            }),
            react.createElement('div', { className: 'dsh-skin-ok' },
              '已应用视频背景: ' + view.name + (view.size ? ' (' + fmtSize(view.size) + ')' : '')),
            react.createElement('div', { className: 'dsh-skin-hint' }, '静音循环播放 · 点击可放大预览 · 可在 设置 → 皮肤中心 更换或恢复默认'),
            react.createElement('button', { className: 'dsh-skin-btn', onClick: saveFromCard }, isSavedPath(path) ? '已保存 ✓' : '保存到皮肤中心'));
        } else {
          body = react.createElement('div', null,
            react.createElement('img', {
              className: 'dsh-skin-thumb',
              src: view.img,
              alt: view.name,
              onClick: function () { setPreview({ url: view.img, name: view.name, kind: 'image' }); },
              onDoubleClick: function () { setPreview({ url: view.img, name: view.name, kind: 'image' }); },
            }),
            react.createElement('div', { className: 'dsh-skin-ok' },
              '已应用背景: ' + view.name + (view.size ? ' (' + fmtSize(view.size) + ')' : '')),
            react.createElement('div', { className: 'dsh-skin-hint' }, '点击图片可放大预览 · 可在 设置 → 皮肤中心 更换皮肤或恢复默认'),
            react.createElement('button', { className: 'dsh-skin-btn', onClick: saveFromCard }, isSavedPath(path) ? '已保存 ✓' : '保存到皮肤中心'));
        }
        const saveNote = saveMsg
          ? react.createElement('div', { className: saveMsg.kind === 'ok' ? 'dsh-skin-ok' : 'dsh-skin-err' }, saveMsg.text)
          : null;

        return react.createElement('div', { className: 'dsh-skin-cmd' },
          react.createElement('div', { className: 'dsh-skin-cmd-head' }, '皮肤中心 · /background'),
          body,
          saveNote);
      }

      function SkinLightbox() {
        const [p, setP] = react.useState(preview);
        react.useEffect(function () { return subscribePreview(setP); }, []);
        if (!p) return null;
        const media = p.kind === 'video'
          ? react.createElement('video', { src: p.url, autoPlay: true, loop: true, muted: true, playsInline: true, controls: true })
          : react.createElement('img', { src: p.url, alt: p.name || '' });
        return react.createElement('div', {
          className: 'dsh-skin-lb',
          style: { pointerEvents: 'auto' },
          onClick: function () { setPreview(null); },
        },
          media,
          react.createElement('div', { className: 'dsh-skin-lb-name' }, (p.name || '') + ' · 点击任意处关闭'));
      }

      const slots = ctx.get('slots');
      if (slots !== undefined) {
        slots.inject('settings.section', function () {
          return slots.register(
            { name: 'settings.section', id: 'skin-center', order: 999, label: '皮肤中心' },
            function (props) { return react.createElement(SkinCenterSection, { close: props && props.close }); }
          );
        });
        slots.inject('conversation.chat.commandview', function () {
          return slots.register(
            { name: 'conversation.chat.commandview', key: 'background' },
            function (props) { return react.createElement(BackgroundCommandCard, { node: props && props.node }); }
          );
        });
        slots.inject('shell.overlay', function () {
          return slots.register(
            { name: 'shell.overlay', id: 'skin-lightbox', order: 900 },
            function () { return react.createElement(SkinLightbox); }
          );
        });
      }
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
