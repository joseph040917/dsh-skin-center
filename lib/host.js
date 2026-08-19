// dsh-skin-center — Node half（host 进程内运行）
//
// 职责：
//   1) 注册 /background 人类命令（复用宿主 commands 注册表）
//   2) 注册 HTTP 前缀路由 /skin-center：
//        GET /skin-center/info?path=<encodeURIComponent(路径)>
//          → JSON { ok, name, size, kind, url } 或 { ok:false, error }
//        GET /skin-center/media/<token>
//          → 图片/视频字节（支持 Range，视频可边下边播）
//      浏览器半通过同源 fetch 使用，完全不走 base64 / JSON RPC。
//
// 说明：这是普通 Node ESM 模块（非沙箱），由组合加载器 import 后挂载。
// 文件读取复用宿主 fs 抽象服务，因此沿用宿主的沙箱/权限策略。

export const name = 'skin-center'

export const inject = ['commands', 'webServer', 'fs']

const IMAGE_MAX = 12 * 1024 * 1024
const VIDEO_MAX = 30 * 1024 * 1024

const IMAGE_MIME = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp', svg: 'image/svg+xml',
}
const VIDEO_MIME = {
  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
}

function stripQuotes(text) {
  const t = String(text == null ? '' : text).trim()
  if (t.length >= 2) {
    const a = t.charAt(0)
    const b = t.charAt(t.length - 1)
    if ((a === '"' && b === '"') || (a === "'" && b === "'")) return t.slice(1, -1)
  }
  return t
}

function baseName(p) {
  const parts = String(p).split(/[\\/]/)
  return parts[parts.length - 1] || String(p)
}

function extOf(p) {
  const m = /\.([a-zA-Z0-9]+)$/.exec(String(p))
  return m ? m[1].toLowerCase() : ''
}

function formatSize(n) {
  if (typeof n !== 'number' || n <= 0) return ''
  if (n < 1024) return n + ' B'
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'
  return (n / 1048576).toFixed(1) + ' MB'
}

export function apply(ctx) {
  // mediaStore: token → { bytes, mime, at }；只保留最近 3 个，卸载时清空
  const mediaStore = new Map()
  let tokenSeq = 0

  function putMedia(bytes, mime) {
    const token = 'm' + Date.now().toString(36) + '-' + (++tokenSeq).toString(36)
    mediaStore.set(token, { bytes, mime, at: Date.now() })
    if (mediaStore.size > 3) {
      let oldest = null
      for (const [key, entry] of mediaStore) {
        if (oldest === null || entry.at < oldest.at) oldest = key
      }
      if (oldest !== null) mediaStore.delete(oldest)
    }
    return token
  }

  async function loadMedia(rawPath) {
    const path = stripQuotes(rawPath)
    if (!path) return { ok: false, error: '未提供路径' }
    if (/^https?:\/\//i.test(path)) return { ok: true, remote: true, kind: 'image', url: path, name: path, size: 0 }
    let cwd
    try {
      const sp = ctx.get('sandboxPolicy')
      if (sp && typeof sp.workspaceRoot === 'string') cwd = sp.workspaceRoot
    } catch (e) { cwd = undefined }
    const absolute = /^[a-zA-Z]:[\\/]/.test(path) || path.charAt(0) === '/' || path.charAt(0) === '\\'
    const ext = extOf(path)
    const videoMime = VIDEO_MIME[ext]
    const imageMime = IMAGE_MIME[ext]
    if (!videoMime && !imageMime) {
      return { ok: false, error: '不支持的文件类型（图片: png/jpg/webp/gif/avif/bmp/svg；视频: mp4/webm/mov）: ' + path }
    }
    const isVideo = !!videoMime
    const mime = videoMime || imageMime
    const cap = isVideo ? VIDEO_MAX : IMAGE_MAX
    try {
      const target = await ctx.fs.resolve(path, absolute ? undefined : (cwd ? { cwd } : undefined))
      const info = await ctx.fs.stat(target)
      if (info === undefined) return { ok: false, error: '文件不存在: ' + path }
      if (info.type !== 'file') return { ok: false, error: '目标不是普通文件: ' + path }
      if (typeof info.size === 'number' && info.size > cap) {
        return { ok: false, error: (isVideo ? '视频' : '图片') + '过大（上限 ' + (isVideo ? '30 MB' : '12 MB') + '）: ' + formatSize(info.size) }
      }
      const bytes = await ctx.fs.readBytes(target, undefined, cap)
      const token = putMedia(bytes, mime)
      return {
        ok: true,
        kind: isVideo ? 'video' : 'image',
        url: '/skin-center/media/' + token,
        mime,
        name: baseName(path),
        path,
        size: bytes.length,
      }
    } catch (err) {
      const msg = String((err && err.message) || err || '未知错误')
      let hint = msg
      if (/FS_TOO_LARGE/i.test(msg)) hint = '文件过大（上限 ' + (isVideo ? '30 MB' : '12 MB') + '）'
      else if (/FS_NOT_FOUND/i.test(msg)) hint = '文件不存在: ' + path
      else if (/SANDBOX|PERMISSION|DENIED/i.test(msg)) hint = '没有权限读取该路径: ' + path
      else if (/NOT_REGULAR/i.test(msg)) hint = '目标不是普通文件: ' + path
      return { ok: false, error: hint }
    }
  }

  function sendJson(res, status, payload) {
    const body = JSON.stringify(payload)
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store',
    })
    res.end(body)
  }

  const disposeRoute = ctx.webServer.register({
    kind: 'prefix',
    path: '/skin-center',
    handler: async (req, res) => {
      let url
      try { url = new URL(req.url, 'http://skin-center.local') } catch (e) {
        sendJson(res, 400, { ok: false, error: 'bad request' })
        return
      }
      if (url.pathname === '/skin-center/info') {
        const raw = url.searchParams.get('path')
        if (!raw) {
          sendJson(res, 400, { ok: false, error: '缺少 path 参数' })
          return
        }
        const result = await loadMedia(raw)
        if (!result.ok) sendJson(res, 404, result)
        else sendJson(res, 200, result)
        return
      }
      const prefix = '/skin-center/media/'
      if (url.pathname.startsWith(prefix)) {
        const token = url.pathname.slice(prefix.length)
        const entry = mediaStore.get(token)
        if (!entry) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('media not found')
          return
        }
        const { bytes, mime } = entry
        const rangeHeader = req.headers.range
        if (rangeHeader) {
          const m = /bytes=(\d*)-(\d*)/.exec(String(rangeHeader))
          let start = m && m[1] !== '' ? parseInt(m[1], 10) : 0
          let end = m && m[2] !== '' ? parseInt(m[2], 10) : bytes.length - 1
          if (!Number.isFinite(start) || start < 0) start = 0
          if (!Number.isFinite(end) || end >= bytes.length) end = bytes.length - 1
          if (start > end) {
            res.writeHead(416, { 'Content-Range': 'bytes */' + bytes.length })
            res.end()
            return
          }
          res.writeHead(206, {
            'Content-Type': mime,
            'Content-Length': end - start + 1,
            'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.length,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-store',
          })
          res.end(bytes.subarray(start, end + 1))
          return
        }
        res.writeHead(200, {
          'Content-Type': mime,
          'Content-Length': bytes.length,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store',
        })
        res.end(bytes)
        return
      }
      sendJson(res, 404, { ok: false, error: 'not found' })
    },
  })

  const disposeCommand = ctx.commands.register({
    name: 'background',
    description: '从本地路径加载背景（图片/GIF/视频 mp4·webm·mov）',
    input: { hint: '<图片/GIF/视频路径>' },
    handler: (invocation) => loadMedia(invocation && invocation.rawInput).then((res) => {
      if (!res.ok) return { kind: 'error', text: '背景加载失败: ' + res.error }
      if (res.remote) return { kind: 'success', text: '已应用背景（远程图片）: ' + res.url }
      const label = res.kind === 'video' ? '视频背景' : '背景'
      return { kind: 'success', text: '已应用' + label + ': ' + res.name + (res.size ? ' (' + formatSize(res.size) + ')' : '') }
    }),
  })

  ctx.effect(() => () => {
    try { disposeRoute() } catch (e) {}
    try { disposeCommand() } catch (e) {}
    mediaStore.clear()
  })
}
