// Belle widget overflow check: every kind at every size it allows, in the built Storybook; fails if any content leaves the
// widget box or the edit ✕ covers text or an icon. Usage: npm run build-storybook && node scripts/belle-overflow.mjs [storybook-static] [out.json]
import { chromium } from 'playwright'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
import { BELLE_KINDS, allowedSizes } from '../src/shell/widgets/belleSizes.ts'
const [root = 'storybook-static', outFile, shots] = process.argv.slice(2)
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.png':'image/png' }
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b) } }) }).listen(0)
const port = srv.address().port
const b = await chromium.launch()
const res = {}; let bad = 0, total = 0, worst = []
if (shots) fs.mkdirSync(shots, { recursive: true })
const jobs = BELLE_KINDS.flatMap((k) => allowedSizes(k).flatMap(([c, r]) => [[k, c, r, false], [k, c, r, true]]))
// four pages side by side
await Promise.all([0, 1, 2, 3].map(async () => { const pg = await b.newPage({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 2 }); for (let job; (job = jobs.shift());) {
  const [k, c, r, editing] = job
  await pg.goto(`http://127.0.0.1:${port}/iframe.html?id=os-belle-widgets--playground&viewMode=story&args=kind:${k};cols:${c};rows:${r};on:!true;editing:!${editing}`); await pg.waitForSelector('.bw'); await pg.waitForTimeout(120)
  const m = await pg.evaluate(() => { const w = document.querySelector('.bw'); const R = w.getBoundingClientRect(); const out = []; let max = 0
    const x = w.querySelector('.bw-close'); const X = x && (x.querySelector('.hd-squircle') ?? x).getBoundingClientRect(); const covered = []
    for (const e of w.querySelectorAll('*')) { if (e.closest('.bw-chrome')) continue; if (e.ownerSVGElement) continue; const s = e.closest('.bw-scroll'); if (s && s !== e) continue; const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue
      if (getComputedStyle(e).visibility === 'hidden') continue
      const o = Math.max(R.left - q.left, q.right - R.right, R.top - q.top, q.bottom - R.bottom); if (o > 1) { out.push(`${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]}+${Math.round(o)}`); max = Math.max(max, o) }
      const hits = []; if (X && e.tagName === 'svg' && q.width < 48 && q.height < 48) hits.push(q)
      if (X) for (const t of e.childNodes) if (t.nodeType === 3 && t.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(t); hits.push(rg.getBoundingClientRect()) }
      for (const q of hits) { const ix = Math.min(q.right, X.right) - Math.max(q.left, X.left), iy = Math.min(q.bottom, X.bottom) - Math.max(q.top, X.top); if (ix > 2 && iy > 2) covered.push(`${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]}`) }
    }
    return { box: `${Math.round(R.width)}x${Math.round(R.height)}`, max: Math.round(max), over: [...new Set(out)].slice(0, 4), covered: [...new Set(covered)].slice(0, 3) } })
  const key = `${k} ${c}x${r}${editing ? ' edit' : ''}`; res[key] = m
  if (!editing) { total++; if (m.max) { bad++; worst.push([m.max, key]) } }
  if (shots && (m.max || m.covered.length)) await pg.locator('#storybook-root').screenshot({ path: `${shots}/${k}-${c}x${r}${editing ? '-edit' : ''}.png` })
  if (m.max || m.covered.length) console.log(key, m.box, m.max ? 'over ' + m.over.join(' ') : '', m.covered.length ? 'covered ' + m.covered.join(' ') : '')
} }))
worst.sort((a, b) => b[0] - a[0])
console.log(`\n${bad} of ${total} kind×size overflow; worst: ${worst.slice(0, 10).map(([o, k]) => `${k} +${o}`).join(', ')}`)
if (outFile) fs.writeFileSync(outFile, JSON.stringify(res, null, 1)); await b.close(); srv.close()
const covered = Object.values(res).filter((m) => m.covered.length).length
if (bad || covered) { console.error(`FAIL: ${bad} overflow, ${covered} covered by the ✕`); process.exit(1) }
