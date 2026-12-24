/**
 * Server-rendered shareable player page — themed, with ad slots,
 * notice, custom head/footer code, and SEO meta from site settings.
 *
 * The same page backs both `/p/<name>` (ordinary videos) and `/s/<token>`
 * (share links). A share passes a signed `grant`, which is appended to the
 * media and poster URLs so /v/ and /t/ will serve a `protected` video.
 *
 * Colours mirror frontend/src/style.css; the two are separate because these
 * pages must render without the SPA. Inside someone else's <iframe> the chrome
 * drops away and only the player is left.
 */
import { conf } from './config.js'
import { esc } from './util.js'
import { t } from './i18n.js'

const CSS = `
  @font-face{font-family:Archivo;src:url(/fonts/archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap;
    unicode-range:U+0000-00FF,U+2013-2014,U+2018-201D,U+2026,U+00D7}
  :root{color-scheme:light;--bg:#eff3f2;--surface:#fcfdfd;--line:#d3dcd9;--line2:#a9b7b4;--ink:#12201e;--ink2:#465654;--ink3:#5a6a67;
    --accent:#0a5f56;--on:#f4fbfa;--signal:#c93d1a;--bad:#ae2d1b;--warn:#835500}
  :root[data-theme=dark]{color-scheme:dark;--bg:#0f1615;--surface:#172120;--line:#283634;--line2:#4b5e5a;--ink:#e6edeb;--ink2:#b3c0bd;--ink3:#8d9c99;
    --accent:#5fc9b8;--on:#06211e;--signal:#f26b45;--bad:#f08a78;--warn:#e0ae4b}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);
    font:400 15px/1.55 Archivo,"PingFang SC", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
  a{color:inherit}
  :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .bar{padding:14px 24px;font-size:17px;font-weight:720;font-stretch:112%}
  .bar a{display:inline-flex;align-items:center;gap:8px;text-decoration:none}
  .bar svg{color:var(--accent)}
  .wrap{width:min(1120px,100%);margin:0 auto;padding:4px 24px 48px;flex:1}
  .stage{display:flex;justify-content:center;background:#070c0b;border-radius:12px;overflow:hidden}
  .stage video,.stage img{display:block;max-width:100%;max-height:76vh}
  .stage video{width:100%}
  h1{margin:18px 0 4px;font-size:22px;line-height:1.35;font-weight:700;font-stretch:106%;overflow-wrap:anywhere;text-wrap:balance}
  .meta{display:flex;flex-wrap:wrap;gap:2px 18px;font-size:14px;color:var(--ink3);font-variant-numeric:tabular-nums}
  .meta .limit{color:var(--warn);font-weight:550}
  .ad{margin:20px auto;text-align:center;max-width:100%}
  .ad img{max-width:100%;height:auto}
  .notice{margin:20px 0 0;padding:11px 14px;border-radius:8px;background:color-mix(in srgb,var(--warn) 11%,var(--surface));font-size:14px}
  @media(max-width:640px){.wrap{padding:0 0 32px}.wrap>:not(.stage){margin-inline:16px}.stage{border-radius:0}.bar{padding:12px 16px}h1{font-size:19px}}
  .framed .bar,.framed .wrap>:not(.stage){display:none}
  .framed body{background:#070c0b}
  .framed .wrap{padding:0;width:100%;display:flex}
  .framed .stage{flex:1;border-radius:0;align-items:center}
  .framed .stage video,.framed .stage img{height:100vh;max-height:100vh;object-fit:contain}`

/** The unlock form, and the pages shown when there is nothing to play. */
const GATE_CSS = `
  .wrap{display:grid;place-items:center}
  .gate{width:min(360px,calc(100% - 32px));margin:0 auto 12vh!important}
  .gate svg{display:block;margin-left:-4px;color:var(--ink3)}
  .gate h1{margin:14px 0 6px}
  .gate p{margin:0 0 18px;color:var(--ink2)}
  .gate input{width:100%;min-height:42px;padding:0 12px;border:1px solid var(--line2);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
  .gate input:focus{outline:2px solid var(--accent);outline-offset:-1px}
  .gate button{width:100%;min-height:42px;margin-top:10px;border:0;border-radius:8px;cursor:pointer;background:var(--accent);color:var(--on);font:inherit;font-weight:600}
  .gate .err{margin:0 0 12px;color:var(--bad);font-size:14px}
  .framed .wrap{display:grid;min-height:100vh;padding:16px;background:var(--bg)}
  .framed .wrap>.gate{display:block;margin:0 auto!important}`

const COLL_CSS = `
  .cdesc{margin:0 0 14px;color:var(--ink2);white-space:pre-wrap;max-width:75ch}
  .ctitle{margin-top:8px}
  .now{margin:14px 0 2px;font-weight:600;overflow-wrap:anywhere}
  .cempty{margin:72px 24px;color:#b3c0bd}
  .cstrip{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px 16px;margin-top:24px}
  .citem{display:block;text-decoration:none;font-size:14px;color:var(--ink2)}
  .citem i{display:block;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:var(--line)}
  .citem img{display:block;width:100%;height:100%;object-fit:cover}
  .citem span{display:block;margin-top:7px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .citem:hover{color:var(--accent)}
  .citem.on{color:var(--ink);font-weight:600}
  .citem.on i{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--signal)}
  /* embedded: the strip is the only way to the other items, so it stays */
  .framed .wrap:has(.cstrip){flex:none;flex-direction:column;height:100vh}
  .framed .wrap:has(.cstrip) .stage{min-height:0}
  .framed .wrap:has(.cstrip) .stage>*{height:100%;max-height:100%}
  .framed .wrap>.cstrip{display:flex;flex:none;gap:10px;margin:0;padding:10px;overflow-x:auto}
  .framed .citem{flex:0 0 104px;min-width:0;font-size:12px;color:#b3c0bd}
  .framed .citem span{margin-top:5px}
  .framed .citem.on{color:#fff}
  .framed .citem.on i{box-shadow:0 0 0 2px var(--signal)}`

/** Runs before first paint: the visitor's theme, and whether this is an embed. */
const BOOT = `<script>(function(d){var t;try{t=localStorage.getItem('vidhub_theme')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.dataset.theme=t;
if(self!==top)d.classList.add('framed')})(document.documentElement)</script>`

const MARK = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><mask id="m"><path fill="#fff" d="M4.5 3.7v16.6a1.3 1.3 0 0 0 1.97 1.12l14-8.3a1.3 1.3 0 0 0 0-2.24l-14-8.3A1.3 1.3 0 0 0 4.5 3.7Z"/><path fill="none" stroke="#000" stroke-width="1.7" d="M2 9.6c2.6-1.7 4.6 1.6 7.2 0s4.6-1.7 7.2 0 4 1 6 0M2 15c2.6-1.7 4.6 1.6 7.2 0s4.6-1.7 7.2 0"/></mask><rect width="24" height="24" fill="currentColor" mask="url(#m)"/></svg>`

const icon = d => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
const LOCK = icon('M5.5 11h13v9h-13zM8 11V8a4 4 0 0 1 8 0v3')
const BROKEN = icon('M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM6 6l12 12')
const CLOCK = icon('M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3 2')

const shell = (title, head, bodyInner, extraCss = '') => `<!doctype html>
<html lang="${head.lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
${head.meta || ''}
${BOOT}
<style>${CSS}${extraCss}</style>
${conf('custom_head')}
</head><body>
<header class="bar"><a href="/">${MARK}${esc(String(conf('title')).split('·')[0].trim() || 'stream-bed')}</a></header>
<main class="wrap">${bodyInner}</main>
${conf('footer_code')}
</body></html>`

const stage = (v, { k = '', autoplay = false } = {}) => v.kind === 'image'
  ? `<img src="/v/${v.name}${k}" alt="${esc(v.orig || v.name)}">`
  : `<video src="/v/${v.name}${k}" poster="/t/${v.name}${k}" controls ${autoplay ? 'autoplay ' : ''}playsinline></video>`

const notice = () => conf('notice_status') ? `<div class="notice">${conf('notice')}</div>` : ''
const ad = (on, html) => conf(on) ? `<div class="ad">${conf(html)}</div>` : ''
const size = n => n >= 1 << 30 ? `${(n / (1 << 30)).toFixed(2)} GB` : n >= 1 << 20 ? `${(n / (1 << 20)).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

export function playerPage(v, locale = 'zh', { grant = '', share = null } = {}) {
  const L = locale
  const title = v.orig || v.name
  const k = grant ? `?k=${encodeURIComponent(grant)}` : ''

  // What the recipient of a share link is subject to, stated plainly rather
  // than discovered when the link stops working.
  const limits = []
  if (share?.expires > 0) limits.push(t(L, 'p.expiresOn', new Date(share.expires).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'))
  if (share?.max_views > 0) limits.push(t(L, 'p.viewsLeft', Math.max(0, share.max_views - share.views)))

  const meta = `<meta name="description" content="${esc(conf('description'))}">
<meta name="keywords" content="${esc(conf('keywords'))}">
<meta property="og:title" content="${esc(title)}">
${v.kind === 'image'
    ? `<meta property="og:image" content="${esc(`/v/${v.name}${k}`)}">`
    : `<meta property="og:video" content="${esc(`/v/${v.name}${k}`)}"><meta property="og:image" content="${esc(`/t/${v.name}${k}`)}">`}`

  return shell(`${esc(title)} · ${esc(conf('title'))}`, { lang: t(L, 'p.htmlLang'), meta }, `
  ${ad('ad_top', 'ad_top_info')}
  <div class="stage">${stage(v, { k, autoplay: true })}</div>
  ${ad('player_ad', 'player_ad_info')}
  <h1>${esc(title)}</h1>
  <div class="meta">
    <span>${t(L, 'p.views', v.views)}</span>
    <span>${esc((v.uploaded || '').slice(0, 10))}</span>
    ${v.width ? `<span>${v.width}×${v.height}</span>` : ''}
    <span>${size(v.size)}</span>
    ${limits.map(s => `<span class="limit">${s}</span>`).join('')}
  </div>
  ${notice()}
  ${ad('ad_bot', 'ad_bot_info')}`)
}

const gate = (title, L, body, meta = '') => shell(`${title} · ${esc(conf('title'))}`,
  { lang: t(L, 'p.htmlLang'), meta: `<meta name="robots" content="noindex">${meta}` }, body, GATE_CSS)

/** Password prompt for a protected share link. */
export function unlockPage(token, locale = 'zh', { error = '' } = {}) {
  const L = locale
  return gate(t(L, 'p.locked'), L, `<form class="gate" method="post" action="/s/${esc(token)}">
  ${LOCK}
  <h1>${t(L, 'p.locked')}</h1>
  <p>${t(L, 'p.lockedHint')}</p>
  ${error ? `<p class="err" role="alert">${t(L, error)}</p>` : ''}
  <input type="password" name="password" autofocus autocomplete="off" aria-label="${t(L, 'p.passwordPlaceholder')}"
         placeholder="${t(L, 'p.passwordPlaceholder')}" maxlength="200">
  <button type="submit">${t(L, 'p.unlock')}</button>
</form>`)
}

/**
 * A collection: the first playable item up top, the rest as a clickable strip
 * beneath it. Rendered server-side like the player page so it can be embedded
 * and shared without the SPA.
 */
export function collectionPage(c, items, locale = 'zh', active = 0) {
  const L = locale
  const cur = items[active] || items[0]

  // A thumbnail can legitimately be absent (pipeline still running, or ffmpeg
  // unavailable). Hide the broken image rather than showing a torn tile — the
  // filename underneath still identifies the entry.
  const strip = items.map((v, i) => `<a class="citem${i === active ? ' on' : ''}" href="/c/${c.id}?i=${i}"${i === active ? ' aria-current="true"' : ''}>
    <i><img src="/t/${v.name}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"></i>
    <span>${esc(v.orig || v.name)}</span>
  </a>`).join('')

  const meta = `<meta name="description" content="${esc(c.descr || conf('description'))}">
<meta property="og:title" content="${esc(c.title)}">
${cur ? `<meta property="og:image" content="/t/${cur.name}">` : ''}
${c.visibility === 'public' ? '' : '<meta name="robots" content="noindex">'}`

  return shell(`${esc(c.title)} · ${esc(conf('title'))}`, { lang: t(L, 'p.htmlLang'), meta }, `
  <h1 class="ctitle">${esc(c.title)}</h1>
  <p class="cdesc">${esc(c.descr || '')}</p>
  <div class="stage">${cur ? stage(cur) : `<p class="cempty">${t(L, 'coll.empty')}</p>`}</div>
  ${cur ? `<p class="now">${esc(cur.orig || cur.name)}</p><div class="meta"><span>${t(L, 'p.views', cur.views)}</span></div>` : ''}
  ${items.length > 1 ? `<div class="cstrip">${strip}</div>` : ''}
  ${notice()}`, COLL_CSS)
}

/** Quarantined, expired, used up, or revoked — a dead end that says which. */
export function gonePage(reasonKey, locale = 'zh') {
  const L = locale
  const hint = reasonKey.startsWith('c.') ? '' : `<p>${t(L, 'p.askOwner')}</p>`
  return gate(t(L, reasonKey), L, `<div class="gate">${BROKEN}<h1>${t(L, reasonKey)}</h1>${hint}</div>`)
}

/** Still being checked by moderation; comes back by itself. */
export function waitPage(locale = 'zh') {
  const L = locale
  return gate(t(L, 'c.underReview'), L,
    `<div class="gate">${CLOCK}<h1>${t(L, 'c.underReview')}</h1><p>${t(L, 'c.underReviewHint')}</p></div>`,
    '<meta http-equiv="refresh" content="10">')
}
