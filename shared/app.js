/* NEF2JPG — everything runs in the browser; photos are never uploaded. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = new Intl.NumberFormat('en-GB');
const B = document.body.dataset;
const MODE = B.mode || '';
const PAGE_PRESET = B.preset || '';
const EXT = (B.ext || 'nef,nrw').split(',');       // file types this site accepts
const BRAND = B.brand || 'nikon';
const LABEL = B.label || 'NEF';
const ASSET = (document.querySelector('script[src$="app.js"]')?.getAttribute('src') || 'app.js').replace(/app\.js$/, '');
const ic = (id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* ---------- options (remembered on this device) ---------- */
const DEF = {preset:'original', fmt:'jpg', q:90, max:0, raw:true, cam:true, noGps:true, artist:'', copyright:'',
  wm:{on:false, text:'', pos:'br', size:3, op:70}, pattern:'{name}', keepDirs:false, filter:'all'};
const opt = JSON.parse(JSON.stringify(DEF));
try { const s = JSON.parse(localStorage.getItem('nef2jpg2') || '{}'); Object.assign(opt, s, {wm:Object.assign({}, DEF.wm, s.wm || {})}); } catch (e) {}
if (PAGE_PRESET) opt.preset = PAGE_PRESET;
opt.filter = 'all';
const save = () => { try { localStorage.setItem('nef2jpg2', JSON.stringify(opt)); } catch (e) {} };

const SIZES = [0, 6000, 4000, 3000, 2048, 1600, 1080];
const PRESETS = [
  {id:'original', label:'Original', desc:'The camera’s full-size JPEG, untouched', sum:'JPG · untouched'},
  {id:'custom', label:'Custom', desc:'Choose format, quality and size'},
  {id:'unsplash', label:'Unsplash', desc:'JPG, high quality, at least 5 MP', q:92, minMP:5},
  {id:'pexels', label:'Pexels', desc:'JPG, high quality, at least 4 MP', q:92, minMP:4},
  {id:'adobe', label:'Adobe Stock', desc:'sRGB JPG, 4–100 MP, under 45 MB', q:95, minMP:4, maxMP:100, maxMB:45},
  {id:'shutterstock', label:'Shutterstock', desc:'JPG, at least 4 MP, under 50 MB', q:95, minMP:4, maxMB:50},
  {id:'instagram', label:'Instagram', desc:'1080 px wide, portrait cropped to 4:5', q:90, ig:true},
  {id:'web', label:'Web', desc:'2048 px WebP for websites and blogs', q:82, max:2048, fmt:'webp'},
];
const preset = () => PRESETS.find(p => p.id === opt.preset) || PRESETS[0];

/* ---------- state ---------- */
const items = []; let seq = 0, dl = null, chain = Promise.resolve(), autoOpen = false;
const enc = {jpg:true, webp:false, avif:false};
const cache = new Map(); // id -> jpeg bytes (small LRU)
const cacheSet = (id, j) => { cache.delete(id); cache.set(id, j); while (cache.size > 4) cache.delete(cache.keys().next().value); };

/* ---------- TIFF / EXIF reading ---------- */
const SZ = {1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8,13:4};
function tiff(u, base, loose) {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), N = u.length;
  if (base + 8 > N) return null;
  const bo = dv.getUint16(base), le = bo === 0x4949 ? true : bo === 0x4D4D ? false : null;
  const magic = le === null ? 0 : dv.getUint16(base + 2, le);
  if (le === null || !(magic === 42 || (loose && (magic === 0x4F52 || magic === 0x5352 || magic === 0x55)))) return null;
  const T = {le, u, base, first: dv.getUint32(base + 4, le)};
  T.ifd = off => {
    const a = base + off, n = dv.getUint16(a, le), tags = new Map();
    if (n > 1000 || a + 2 + n * 12 > N) throw 0;
    for (let i = 0; i < n; i++) {
      const p = a + 2 + i * 12, tag = dv.getUint16(p, le), type = dv.getUint16(p + 2, le), cnt = dv.getUint32(p + 4, le);
      const size = (SZ[type] || 1) * cnt, abs = size > 4 ? base + dv.getUint32(p + 8, le) : p + 8;
      if (abs + size > N || size > 1e8) continue;
      tags.set(tag, {tag, type, cnt, abs, size});
    }
    return {tags, next: dv.getUint32(a + 2 + n * 12, le)};
  };
  T.num = (e, i = 0) => {
    if (!e) return undefined; const o = e.abs + i * (SZ[e.type] || 1);
    switch (e.type) {
      case 1: case 7: return u[o]; case 6: return dv.getInt8(o);
      case 3: return dv.getUint16(o, le); case 8: return dv.getInt16(o, le);
      case 4: case 13: return dv.getUint32(o, le); case 9: return dv.getInt32(o, le);
      case 5: { const d = dv.getUint32(o + 4, le); return d ? dv.getUint32(o, le) / d : 0; }
      case 10: { const d = dv.getInt32(o + 4, le); return d ? dv.getInt32(o, le) / d : 0; }
      case 11: return dv.getFloat32(o, le); case 12: return dv.getFloat64(o, le);
    }
  };
  T.rat = (e, i = 0) => e ? [dv.getUint32(e.abs + i * 8, le), dv.getUint32(e.abs + i * 8 + 4, le)] : null;
  T.str = e => { if (!e) return ''; let s = ''; for (let i = 0; i < e.size && u[e.abs + i]; i++) s += String.fromCharCode(u[e.abs + i]);
    try { s = decodeURIComponent(escape(s)); } catch (x) {} return s.trim(); };
  T.copy = e => ({tag:e.tag, type:e.type, cnt:e.cnt, bytes:u.slice(e.abs, e.abs + e.size)});
  return T;
}
const EXIF_COPY = [0x829A,0x829D,0x8822,0x8827,0x8830,0x9000,0x9003,0x9004,0x9010,0x9011,0x9012,0x9204,0x9205,0x9207,0x9208,0x9209,0x920A,
  0x9290,0x9291,0x9292,0xA001,0xA401,0xA402,0xA403,0xA404,0xA405,0xA406,0xA408,0xA409,0xA40A,0xA40C,0xA431,0xA432,0xA433,0xA434,0xA435];

function jpegInfo(u, o) {
  if (u[o] !== 0xFF || u[o + 1] !== 0xD8) return null;
  let p = o + 2, w = 0, h = 0, sof = 0; const N = u.length;
  while (p + 4 <= N) {
    if (u[p] !== 0xFF) return null;
    const m = u[p + 1];
    if (m === 0xFF) { p++; continue; }
    if (m === 0xD9) return w ? {w, h, sof, end: p + 2} : null;
    const L = (u[p + 2] << 8) | u[p + 3];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { sof = m; h = (u[p + 5] << 8) | u[p + 6]; w = (u[p + 7] << 8) | u[p + 8]; }
    p += 2 + L;
    if (m === 0xDA) {
      while (p + 1 < N && !(u[p] === 0xFF && u[p + 1] !== 0 && (u[p + 1] < 0xD0 || u[p + 1] > 0xD7))) p++;
      if (p + 1 >= N) return w ? {w, h, sof, end: N} : null;
    }
  }
  return null;
}
const okSof = i => i && i.w > 0 && (i.sof === 0xC0 || i.sof === 0xC1 || i.sof === 0xC2);

function extract(buf) {
  const u = new Uint8Array(buf), N = u.length, cands = [];
  const meta = {fmt:'tiff', le:true, orient:1, make:'', model:'', software:'', ex:{}, copy:{ifd0:[], exif:[], gps:[]}, artistE:null, copyrightE:null,
    raw:null, gps:null, shutter:null, serial:'', lensRange:'', fileSize:N};
  const add = (off, len) => { if (off > 0 && off + 2 < N) { const i = jpegInfo(u, off); if (okSof(i)) cands.push({off, end: Math.min(i.end, len ? off + len : i.end, N), w: i.w, h: i.h}); } };
  const exifIFD = (T, off) => {
    let d; try { d = T.ifd(off); } catch (e) { return; }
    const t = d.tags, x = meta.ex;
    if (T.le === meta.le) for (const k of EXIF_COPY) if (t.has(k)) meta.copy.exif.push(T.copy(t.get(k)));
    x.exp = T.rat(t.get(0x829A)); x.fn = T.num(t.get(0x829D)); x.prog = T.num(t.get(0x8822)); x.iso = T.num(t.get(0x8827));
    x.dto = T.str(t.get(0x9003)); x.sub = T.str(t.get(0x9291)); x.tz = T.str(t.get(0x9011)); x.bias = T.num(t.get(0x9204));
    x.meter = T.num(t.get(0x9207)); x.flash = T.num(t.get(0x9209)); x.fl = T.num(t.get(0x920A)); x.fl35 = T.num(t.get(0xA405));
    x.lens = T.str(t.get(0xA434)); x.lensMake = T.str(t.get(0xA433)); x.serial = T.str(t.get(0xA431)); x.wb = T.num(t.get(0xA403));
    x.pxW = T.num(t.get(0xA002)); x.pxH = T.num(t.get(0xA003));
    const mn = t.get(0x927C);
    if (mn && mn.size > 18 && String.fromCharCode(...u.subarray(mn.abs, mn.abs + 5)) === 'Nikon') {
      const M = tiff(u, mn.abs + 10);
      if (M) { try { const md = M.ifd(M.first).tags;
        if (md.has(0x00A7)) meta.shutter = M.num(md.get(0x00A7));
        if (md.has(0x001D)) meta.serial = M.str(md.get(0x001D));
        const L = md.get(0x0084);
        if (L && L.cnt >= 4) { const a = M.num(L, 0), b = M.num(L, 1), c = M.num(L, 2), e = M.num(L, 3);
          if (a) meta.lensRange = (a === b ? `${+a.toFixed(1)}mm` : `${+a.toFixed(1)}–${+b.toFixed(1)}mm`) + (c ? (c === e ? ` f/${+c.toFixed(1)}` : ` f/${+c.toFixed(1)}–${+e.toFixed(1)}`) : ''); }
      } catch (e) {} }
    }
  };
  const gpsIFD = (T, off) => {
    let d; try { d = T.ifd(off); } catch (e) { return; }
    const t = d.tags; if (T.le === meta.le) for (const e of t.values()) meta.copy.gps.push(T.copy(e));
    const dms = e => e && e.cnt >= 3 ? T.num(e, 0) + T.num(e, 1) / 60 + T.num(e, 2) / 3600 : null;
    let lat = dms(t.get(2)), lon = dms(t.get(4));
    if (lat != null && lon != null && (lat || lon)) {
      if (T.str(t.get(1)) === 'S') lat = -lat; if (T.str(t.get(3)) === 'W') lon = -lon;
      let alt = T.num(t.get(6)); if (alt != null && T.num(t.get(5)) === 1) alt = -alt;
      meta.gps = {lat, lon, alt};
    }
  };
  const ifd0 = (T, t) => {
    meta.orient = T.num(t.get(0x112)) || 1; meta.make = T.str(t.get(0x10F)); meta.model = T.str(t.get(0x110)); meta.software = T.str(t.get(0x131));
    for (const k of [0x10F, 0x110, 0x132]) if (t.has(k)) meta.copy.ifd0.push(T.copy(t.get(k)));
    if (t.has(0x13B)) meta.artistE = T.copy(t.get(0x13B)); if (t.has(0x8298)) meta.copyrightE = T.copy(t.get(0x8298));
    if (t.has(0x8769)) exifIFD(T, T.num(t.get(0x8769)));
    if (t.has(0x8825) && T.num(t.get(0x8825))) gpsIFD(T, T.num(t.get(0x8825)));
  };
  const seen = new Set();
  const walk = (T, off, depth, first) => {
    while (off && T.base + off < N && !seen.has(off) && depth < 6) {
      seen.add(off); let d; try { d = T.ifd(off); } catch (e) { return; }
      const t = d.tags;
      if (first) ifd0(T, t);
      if (t.has(0x201) && t.has(0x202)) add(T.num(t.get(0x201)), T.num(t.get(0x202)));
      if (t.has(0x111) && t.has(0x117) && t.get(0x111).cnt === 1 && [6, 7].includes(T.num(t.get(0x103)))) add(T.num(t.get(0x111)), T.num(t.get(0x117)));
      const ph = T.num(t.get(0x106));
      if ((ph === 32803 || ph === 34892) && t.has(0x100)) { const w = T.num(t.get(0x100)), h = T.num(t.get(0x101)); if (!meta.raw || w * h > meta.raw.w * meta.raw.h) meta.raw = {w, h}; }
      if (t.has(0x14A)) { const e = t.get(0x14A); for (let i = 0; i < Math.min(e.cnt, 8); i++) walk(T, T.num(e, i), depth + 1, false); }
      off = d.next; first = false;
    }
  };
  /* Canon CR3 (ISO media file): metadata sits in CMT1 (IFD0), CMT2 (Exif) and CMT4 (GPS) boxes; the full-size JPEG is found by the scan below */
  const cr3 = () => {
    meta.fmt = 'cr3'; const lim = Math.min(N - 12, 4 << 20); let got = 0;
    for (let i = 8; i < lim && got < 3; i++) {
      if (u[i] !== 0x43 || u[i + 1] !== 0x4D || u[i + 2] !== 0x54 || u[i + 3] < 0x31 || u[i + 3] > 0x34) continue;
      const k = u[i + 3] - 0x30, T = tiff(u, i + 4); if (!T) continue;
      try { if (k === 1) { meta.le = T.le; ifd0(T, T.ifd(T.first).tags); got++; } else if (k === 2) { exifIFD(T, T.first); got++; } else if (k === 4) { gpsIFD(T, T.first); got++; } } catch (e) {}
    }
  };
  /* Canon CRW (CIFF heap) */
  const crw = () => {
    meta.fmt = 'crw'; const le = u[0] === 0x49, dv = new DataView(u.buffer, u.byteOffset, N), g16 = o => dv.getUint16(o, le), g32 = o => dv.getUint32(o, le);
    const heap = (st, en, depth) => {
      if (depth > 6 || en - st < 6 || en > N) return;
      const dir = st + g32(en - 4); if (dir + 2 > N) return; const n = g16(dir); if (n > 1000) return;
      for (let i = 0; i < n; i++) {
        const p = dir + 2 + i * 10; if (p + 10 > N) return;
        const tag = g16(p), id = tag & 0x3fff, inRec = (tag & 0xC000) === 0x4000, dt = id & 0x3800;
        const size = inRec ? 8 : g32(p + 2), off = inRec ? p + 2 : st + g32(p + 6);
        if (off + size > N) continue;
        if (dt === 0x2800 || dt === 0x3000) { heap(off, off + size, depth + 1); continue; }
        const str = () => { let r = ''; for (let k = 0; k < size; k++) r += String.fromCharCode(u[off + k]); return r; };
        if (id === 0x2007) add(off, size);
        else if (id === 0x080a) { const parts = str().split('\0').filter(Boolean); meta.make = parts[0] || ''; meta.model = parts[1] || ''; }
        else if (id === 0x180e && size >= 4) { const d = new Date(g32(off) * 1000); if (!isNaN(d)) meta.ex.dto = d.toISOString().slice(0, 19).replace('T', ' ').replace(/-/g, ':'); }
        else if (id === 0x1810 && size >= 16) { const rot = dv.getInt32(off + 12, le); meta.orient = {0: 1, 90: 6, 180: 3, 270: 8, [-90]: 8}[rot] || 1; meta.ex.pxW = g32(off); meta.ex.pxH = g32(off + 4); }
        else if (id === 0x1029 && size >= 4) meta.ex.flRaw = g16(off + 2); // EOS: mm; PowerShot: 1/32 mm
        else if (id === 0x0810) meta.ex.owner = str().replace(/\0[\s\S]*/, '').trim();
        else if (id === 0x180b && size >= 4) meta.serial = String(g32(off));
        else if (id === 0x1031 && size >= 6) { const w = g16(off + 2), h = g16(off + 4); if (w && h) meta.raw = {w, h}; }
        else if (id === 0x080b) meta.software = str().replace(/\0[\s\S]*/, '').trim();
      }
    };
    heap(g32(2), N, 0);
  };
  /* Fujifilm RAF: big-endian header points at the JPEG (which carries the EXIF) and at the CFA header (sensor size) */
  const raf = () => {
    meta.fmt = 'raf'; const dv = new DataView(u.buffer, u.byteOffset, N), be = o => dv.getUint32(o, false);
    add(be(84), be(88));
    try { let p = be(92), n = be(p); p += 4;
      for (let i = 0; i < n && i < 200 && p + 4 <= N; i++) { const tag = dv.getUint16(p, false), size = dv.getUint16(p + 2, false);
        if ((tag === 0x100 || tag === 0x121) && size >= 4) { const h = dv.getUint16(p + 4, false), w = dv.getUint16(p + 6, false); if (w && h && (!meta.raw || tag === 0x100)) meta.raw = {w, h}; }
        p += 4 + size; }
    } catch (e) {}
  };
  const s4 = String.fromCharCode(...u.subarray(4, 8));
  if (s4 === 'ftyp') cr3();
  else if (N > 14 && String.fromCharCode(...u.subarray(6, 14)) === 'HEAPCCDR') crw();
  else if (N > 100 && String.fromCharCode(...u.subarray(0, 15)) === 'FUJIFILMCCD-RAW') raf();
  else { const T = tiff(u, 0, true); if (T) { meta.le = T.le; walk(T, T.first, 0, true); } }
  if (!meta.raw && meta.ex.pxW > 0 && meta.ex.pxH > 0) meta.raw = {w: meta.ex.pxW, h: meta.ex.pxH};
  /* Some cameras (e.g. newer Sony bodies, CR3) keep their biggest JPEG outside the usual places: scan the file when needed */
  const big = () => cands.reduce((a, c) => !a || c.w * c.h > a.w * a.h ? c : a, null);
  let b0 = big();
  if (!b0 || (meta.raw && b0.w * b0.h < meta.raw.w * meta.raw.h * .8)) {
    for (let i = 0, hits = 0; i < N - 3 && hits < 200; i++) {
      if (u[i] === 0xFF && u[i + 1] === 0xD8 && u[i + 2] === 0xFF) { hits++; const j = jpegInfo(u, i); if (okSof(j)) { cands.push({off: i, end: j.end, w: j.w, h: j.h}); i = j.end - 1; } }
    }
    b0 = big();
  }
  if (b0 && !meta.make) { // camera details live inside the embedded JPEG
    const j = u.subarray(b0.off, b0.end), sg = segs(j).find(x => isExifSeg(j, x));
    if (sg) { const T = tiff(j, sg.start + 10); if (T) { const keep = meta.copy; meta.le = T.le; try { ifd0(T, T.ifd(T.first).tags); } catch (e) { meta.copy = keep; } } }
  }
  if (!meta.serial) meta.serial = meta.ex.serial || '';
  if (!b0) { if (meta.make || meta.raw || meta.fmt !== 'tiff') return {jpeg: null, w: 0, h: 0, meta}; throw new Error(`No photo found inside this file. It may not be a ${LABEL} file this site can read.`); }
  return {jpeg: u.slice(b0.off, b0.end), w: b0.w, h: b0.h, meta};
}

/* ---------- full RAW development (LibRaw, loaded only when needed) ---------- */
let lr = null, lrQ = Promise.resolve();
function rawCall(fn) {
  const run = async () => {
    if (!lr) { const m = await import(new URL(ASSET + 'raw/index.js', location.href).href); lr = new m.default(); }
    const r = lr; try { return await fn(r); } catch (e) { try { r.dispose(); } catch (x) {} if (lr === r) lr = null; throw e; }
  };
  const p = lrQ.then(run, run); lrQ = p.catch(() => {}); return p;
}
async function develop(it, half) {
  const bytes = new Uint8Array(await it.src.arrayBuffer());
  return rawCall(async r => {
    await r.open(bytes, {useCameraWb: true, outputBps: 8, userQual: half ? 0 : 3, halfSize: !!half, outputColor: 1});
    const im = await r.imageData(); if (!im || !im.data || im.colors < 3) throw new Error('This RAW file couldn’t be developed. The camera’s preview will be used instead.');
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'), d = x.createImageData(im.width, im.height), sd = im.data, o = d.data, n = im.width * im.height, st = im.colors;
    for (let i = 0, j = 0, k = 0; i < n; i++, j += st, k += 4) { o[k] = sd[j]; o[k + 1] = sd[j + 1]; o[k + 2] = sd[j + 2]; o[k + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  });
}
async function rawMeta(it) { // fills gaps (mostly old CRW files) from LibRaw's reading of the file
  const bytes = new Uint8Array(await it.src.arrayBuffer());
  const m = await rawCall(async r => { await r.open(bytes, {halfSize: true}); return r.metadata(true); });
  if (!m) return; const mt = it.meta, x = mt.ex;
  if (!x.exp && m.shutter > 0) x.exp = m.shutter >= 1 ? [Math.round(m.shutter * 10), 10] : [1, Math.round(1 / m.shutter)];
  if (!x.fn && m.aperture > 0) x.fn = m.aperture; if (!x.iso && m.iso_speed > 0) x.iso = Math.round(m.iso_speed); if (!x.fl && m.focal_len > 0) x.fl = m.focal_len;
  if (!x.lens && m.lens && m.lens.Lens) x.lens = String(m.lens.Lens).trim();

  if (!mt.make && m.camera_make) mt.make = m.camera_make; if (!mt.model && m.camera_model) mt.model = m.camera_model;
  if (!mt.serial && m.shootinginfo && m.shootinginfo.BodySerial) mt.serial = String(m.shootinginfo.BodySerial).trim();
  if (m.width && m.height && (!mt.raw || m.width * m.height > mt.raw.w * mt.raw.h)) mt.raw = {w: m.width, h: m.height};
}
const crwFocal = mt => { const x = mt.ex; if (!x.fl && x.flRaw) x.fl = /powershot/i.test(mt.model) && x.flRaw > 100 ? +(x.flRaw / 32).toFixed(1) : x.flRaw; };
function synthExif(mt) { // CRW has no EXIF block: build the basics so JPGs still carry camera details
  if (mt.copy.exif.length || mt.copy.ifd0.length) return;
  const te = new TextEncoder(), A = (tag, s) => { const e = te.encode(s), b = new Uint8Array(e.length + 1); b.set(e); return {tag, type: 2, cnt: b.length, bytes: b}; };
  const R = (tag, n, d, type = 5) => { const b = new Uint8Array(8), v = new DataView(b.buffer); v.setUint32(0, n, true); v.setUint32(4, d, true); return {tag, type, cnt: 1, bytes: b}; };
  const S = (tag, n) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n, true); return {tag, type: 3, cnt: 1, bytes: b}; };
  mt.le = true; const x = mt.ex;
  if (mt.make) mt.copy.ifd0.push(A(0x10F, mt.make)); if (mt.model) mt.copy.ifd0.push(A(0x110, mt.model)); if (x.dto) mt.copy.ifd0.push(A(0x132, x.dto));
  if (x.exp) mt.copy.exif.push(R(0x829A, x.exp[0], x.exp[1])); if (x.fn) mt.copy.exif.push(R(0x829D, Math.round(x.fn * 10), 10));
  if (x.iso) mt.copy.exif.push(S(0x8827, Math.min(65535, x.iso))); if (x.dto) mt.copy.exif.push(A(0x9003, x.dto), A(0x9004, x.dto));
  if (x.fl) mt.copy.exif.push(R(0x920A, Math.round(x.fl * 10), 10)); if (x.lens) mt.copy.exif.push(A(0xA434, x.lens));
  if (x.owner && !mt.artistE) mt.artistE = A(0x13B, x.owner);
}

/* ---------- JPEG segments + EXIF writing ---------- */
function segs(j) { // APP segments before SOS: [{m, start, end}]
  const out = []; let p = 2;
  while (p + 4 <= j.length && j[p] === 0xFF) { const m = j[p + 1]; if (m === 0xDA || m === 0xD9) break; const L = (j[p + 2] << 8) | j[p + 3]; out.push({m, start:p, end:p + 2 + L}); p += 2 + L; }
  return out;
}
const isExifSeg = (j, s) => s.m === 0xE1 && j[s.start + 4] === 0x45 && j[s.start + 5] === 0x78 && j[s.start + 6] === 0x69 && j[s.start + 7] === 0x66;
const hasExif = j => segs(j).some(s => isExifSeg(j, s));
function previewOrient(j) {
  const s = segs(j).find(s => isExifSeg(j, s)); if (!s) return 0;
  const T = tiff(j, s.start + 10); if (!T) return 0;
  try { return T.num(T.ifd(T.first).tags.get(0x112)) || 1; } catch (e) { return 0; }
}
function stripExif(j) {
  const ex = segs(j).filter(s => isExifSeg(j, s)); if (!ex.length) return j;
  const parts = [j.subarray(0, 2)]; let p = 2;
  for (const s of ex) { parts.push(j.subarray(p, s.start)); p = s.end; }
  parts.push(j.subarray(p));
  const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; for (const x of parts) { out.set(x, o); o += x.length; } return out;
}
function insertSeg(j, seg) {
  if (!seg) return j; const out = new Uint8Array(j.length + seg.length);
  out.set(j.subarray(0, 2)); out.set(seg, 2); out.set(j.subarray(2), 2 + seg.length); return out;
}
function serialize(le, ifd0, ex, gps) {
  [ifd0, ex, gps].forEach(l => l.sort((a, b) => a.tag - b.tag));
  const size = l => 2 + 12 * l.length + 4 + l.reduce((s, e) => s + (e.bytes.length > 4 ? (e.bytes.length + 1) & ~1 : 0), 0);
  const o0 = 8, oE = o0 + size(ifd0), oG = oE + (ex.length ? size(ex) : 0), total = oG + (gps.length ? size(gps) : 0);
  const b = new Uint8Array(total), dv = new DataView(b.buffer);
  b[0] = b[1] = le ? 0x49 : 0x4D; dv.setUint16(2, 42, le); dv.setUint32(4, 8, le);
  const ptr = (tag, v) => { const e = ifd0.find(x => x.tag === tag); if (e) new DataView(e.bytes.buffer, e.bytes.byteOffset, 4).setUint32(0, v, le); };
  ptr(0x8769, oE); ptr(0x8825, oG);
  const write = (l, off) => {
    dv.setUint16(off, l.length, le); let data = off + 2 + 12 * l.length + 4;
    l.forEach((e, i) => { const p = off + 2 + i * 12; dv.setUint16(p, e.tag, le); dv.setUint16(p + 2, e.type, le); dv.setUint32(p + 4, e.cnt, le);
      if (e.bytes.length <= 4) b.set(e.bytes, p + 8); else { dv.setUint32(p + 8, data, le); b.set(e.bytes, data); data += (e.bytes.length + 1) & ~1; } });
  };
  write(ifd0, o0); if (ex.length) write(ex, oE); if (gps.length) write(gps, oG);
  const L = 2 + 6 + total; if (L > 65535) return null;
  const seg = new Uint8Array(2 + L); seg[0] = 0xFF; seg[1] = 0xE1; seg[2] = L >> 8; seg[3] = L & 255; seg.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4); seg.set(b, 10);
  return seg;
}
function buildExif(it, o) {
  const m = it.meta || {le:true, copy:{ifd0:[], exif:[], gps:[]}}, le = m.le, te = new TextEncoder();
  const E = (tag, type, bytes, cnt) => ({tag, type, cnt: cnt ?? bytes.length / (SZ[type] || 1), bytes});
  const num = (v, n) => { const b = new Uint8Array(n); const d = new DataView(b.buffer); n === 2 ? d.setUint16(0, v, le) : d.setUint32(0, v, le); return b; };
  const ascii = s => { const e = [...s].every(ch => ch.codePointAt(0) <= 255) ? Uint8Array.from([...s], ch => ch.codePointAt(0)) : te.encode(s); const b = new Uint8Array(e.length + 1); b.set(e); return E(0, 2, b); };
  const A = (tag, s) => Object.assign(ascii(s), {tag});
  const ifd0 = [], ex = [], gps = [];
  if (opt.cam && o.full !== false) {
    ifd0.push(...m.copy.ifd0.map(e => ({...e})));
    ex.push(...m.copy.exif.filter(e => !(o.srgb && e.tag === 0xA001)).map(e => ({...e})));
    if (m.serial && !ex.some(e => e.tag === 0xA431)) ex.push(A(0xA431, m.serial));
    if (!m.copy.exif.some(e => e.tag === 0xA434) && m.lensRange) ex.push(A(0xA434, m.lensRange));
    if (!opt.noGps) gps.push(...m.copy.gps.map(e => ({...e})));
  }
  ifd0.push(E(0x112, 3, num(o.orient || 1, 2)));
  if (o.full !== false) {
    ifd0.push(A(0x131, 'NEF2JPG'));
    if (opt.artist.trim()) ifd0.push(A(0x13B, opt.artist.trim())); else if (opt.cam && m.artistE) ifd0.push({...m.artistE});
    if (opt.copyright.trim()) ifd0.push(A(0x8298, opt.copyright.trim())); else if (opt.cam && m.copyrightE) ifd0.push({...m.copyrightE});
    if (o.srgb) ex.push(E(0xA001, 3, num(1, 2)));
    if (o.w) ex.push(E(0xA002, 4, num(o.w, 4)), E(0xA003, 4, num(o.h, 4)));
    if (ex.length && !ex.some(e => e.tag === 0x9000)) ex.push(E(0x9000, 7, te.encode('0232')));
  }
  if (ex.length) ifd0.push(E(0x8769, 4, num(0, 4)));
  if (gps.length) ifd0.push(E(0x8825, 4, num(0, 4)));
  return serialize(le, ifd0, ex, gps);
}

/* ---------- drawing ---------- */
function plan(it, P, sw, sh, o) { // output geometry in oriented space
  const sws = o >= 5 && o <= 8; let W = sws ? sh : sw, H = sws ? sw : sh, cx = 0, cy = 0, cw = W, ch = H, max = 0;
  if (P.ig) {
    if (W <= H) { const t = Math.round(W * 5 / 4); if (t < H) { ch = t; cy = Math.round((H - t) / 2); } else { const t2 = Math.round(H * 4 / 5); cw = t2; cx = Math.round((W - t2) / 2); } }
    else if (W / H > 1.91) { const t = Math.round(H * 1.91); cw = t; cx = Math.round((W - t) / 2); }
    max = 1080; const s = Math.min(1, 1080 / cw); return {cx, cy, cw, ch, s, ow: Math.round(cw * s), oh: Math.round(ch * s)};
  }
  if (P.id === 'custom') max = +opt.max || 0; else if (P.max) max = P.max;
  let s = max && Math.max(cw, ch) > max ? max / Math.max(cw, ch) : 1;
  if (P.maxMP && cw * ch * s * s > P.maxMP * 1e6) s = Math.sqrt(P.maxMP * 1e6 / (cw * ch));
  return {cx, cy, cw, ch, s, ow: Math.round(cw * s), oh: Math.round(ch * s)};
}
const OT = (o, w, h) => ({2:[-1,0,0,1,w,0], 3:[-1,0,0,-1,w,h], 4:[1,0,0,-1,0,h], 5:[0,1,1,0,0,0], 6:[0,1,-1,0,h,0], 7:[0,-1,-1,0,h,w], 8:[0,-1,1,0,0,w]})[o];
function paint(bmp, o, g) {
  const c = document.createElement('canvas'); c.width = Math.max(1, g.ow); c.height = Math.max(1, g.oh);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.setTransform(g.s, 0, 0, g.s, -g.cx * g.s, -g.cy * g.s);
  const T = OT(o, bmp.width, bmp.height); if (T) x.transform(...T);
  x.drawImage(bmp, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); return c;
}
const toBlob = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('This photo is too large for your browser to re-save. Try the Original preset.')), type, q));
function watermark(c) {
  const w = opt.wm, text = (w.text || (opt.artist ? `© ${opt.artist}` : '')).trim(); if (!w.on || !text) return;
  const x = c.getContext('2d'), fs = Math.max(10, Math.round(Math.min(c.width, c.height) * w.size / 100)), pad = Math.round(fs * .8);
  x.font = `700 ${fs}px system-ui,-apple-system,"Segoe UI",sans-serif`; const tw = x.measureText(text).width;
  const col = w.pos[1], row = w.pos[0];
  const X = col === 'l' ? pad : col === 'c' ? (c.width - tw) / 2 : c.width - tw - pad;
  const Y = row === 't' ? pad + fs * .8 : row === 'm' ? (c.height + fs * .7) / 2 : c.height - pad;
  x.globalAlpha = w.op / 100; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = fs * .25; x.fillStyle = '#fff'; x.fillText(text, X, Y);
  x.globalAlpha = 1; x.shadowBlur = 0;
}

/* ---------- analysis: histogram, clipping, sharpness, similarity ---------- */
function analyse(c) {
  const x = c.getContext('2d', {willReadFrequently:true}), {width:w, height:h} = c, d = x.getImageData(0, 0, w, h).data;
  const hist = new Uint32Array(1024); let hi = 0, lo = 0; const n = w * h, g = new Float32Array(n);
  for (let i = 0, k = 0; k < n; i += 4, k++) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), l = (r * 54 + gg * 183 + b * 19) >> 8;
    hist[r]++; hist[256 + gg]++; hist[512 + b]++; hist[768 + l]++; g[k] = l;
    if (mx >= 250) hi++; else if (mx <= 6) lo++;
  }
  let s = 0, s2 = 0, m = 0;
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { const k = y * w + xx, v = 4 * g[k] - g[k - 1] - g[k + 1] - g[k - w] - g[k + w]; s += v; s2 += v * v; m++; }
  const sharp = m ? s2 / m - (s / m) ** 2 : 0;
  const t = document.createElement('canvas'); t.width = 9; t.height = 8; const tx = t.getContext('2d', {willReadFrequently:true}); tx.drawImage(c, 0, 0, 9, 8);
  const td = tx.getImageData(0, 0, 9, 8).data; let hash = '';
  for (let y = 0; y < 8; y++) for (let xx = 0; xx < 8; xx++) { const a = (y * 9 + xx) * 4, b = a + 4; hash += (td[a] + td[a + 1] + td[a + 2]) > (td[b] + td[b + 1] + td[b + 2]) ? '1' : '0'; }
  return {hist, hi: hi / n, lo: lo / n, sharp, hash};
}
const ham = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; };
const when = it => { const s = it.meta?.ex?.dto; if (!s || s.length < 19) return null;
  const t = Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16), +s.slice(17, 19));
  const sub = it.meta.ex.sub; return isNaN(t) ? null : t + (sub ? Math.round(+('0.' + sub.replace(/\D/g, '')) * 1000) : 0); };
function bursts() {
  const list = items.filter(i => i.status === 'done' && when(i) != null).sort((a, b) => when(a) - when(b));
  items.forEach(i => i.burst = null);
  let grp = [];
  const close = () => { if (grp.length > 1) { const best = grp.reduce((a, b) => b.sharp > a.sharp ? b : a); grp.forEach((it, k) => it.burst = {i: k + 1, n: grp.length, best: it === best, members: grp}); } grp = []; };
  for (const it of list) {
    const prev = grp[grp.length - 1];
    if (prev && ((when(it) - when(prev) <= 1000) || (when(it) - when(prev) <= 10000 && ham(it.hash, prev.hash) <= 6)) && it.meta.model === prev.meta.model) grp.push(it);
    else { close(); grp = [it]; }
  }
  close();
}

/* ---------- files, folders, ZIPs ---------- */
const RAW_RE = new RegExp(`\\.(${EXT.join('|')})$`, 'i');
const isRaw = n => RAW_RE.test(n || '');
const isZip = f => /\.zip$/i.test(f.name || '') || /zip/.test(f.type || '');
const junk = p => /(^|\/)__MACOSX\//.test(p) || /(^|\/)\._/.test(p);
const dirOf = p => { const i = (p || '').lastIndexOf('/'); return i > 0 ? p.slice(0, i) : ''; };
async function readZip(file) {
  const tl = Math.min(file.size, 65557), tail = new DataView(await file.slice(file.size - tl).arrayBuffer());
  let e = -1; for (let i = tl - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error(`${file.name} isn’t a valid ZIP file`);
  let count = tail.getUint16(e + 10, true), cdSize = tail.getUint32(e + 12, true), cdOff = tail.getUint32(e + 16, true); const lp = e - 20;
  if ((count === 0xFFFF || cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF) && lp >= 0 && tail.getUint32(lp, true) === 0x07064b50) {
    const o = Number(tail.getBigUint64(lp + 8, true)), z = new DataView(await file.slice(o, o + 56).arrayBuffer());
    count = Number(z.getBigUint64(32, true)); cdSize = Number(z.getBigUint64(40, true)); cdOff = Number(z.getBigUint64(48, true));
  }
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), dec = new TextDecoder(), out = []; let p = 0;
  for (let i = 0; i < count && p + 46 <= cd.byteLength; i++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const flags = cd.getUint16(p + 8, true), method = cd.getUint16(p + 10, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true);
    let csize = cd.getUint32(p + 20, true), usize = cd.getUint32(p + 24, true), loff = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, p + 46, nl));
    for (let x = p + 46 + nl, xe = x + xl; x + 4 <= xe;) { const id = cd.getUint16(x, true), sz = cd.getUint16(x + 2, true);
      if (id === 1) { let q = x + 4; if (usize === 0xFFFFFFFF) { usize = Number(cd.getBigUint64(q, true)); q += 8; } if (csize === 0xFFFFFFFF) { csize = Number(cd.getBigUint64(q, true)); q += 8; } if (loff === 0xFFFFFFFF) loff = Number(cd.getBigUint64(q, true)); }
      x += 4 + sz; }
    out.push({name, flags, method, csize, usize, loff}); p += 46 + nl + xl + cl;
  }
  return out;
}
const zipEntry = (zf, en) => ({name: en.name.split('/').pop(), size: en.usize, path: en.name, async arrayBuffer() {
  if (en.flags & 1) throw new Error('This ZIP is password-protected.');
  const h = new DataView(await zf.slice(en.loff, en.loff + 30).arrayBuffer());
  if (h.getUint32(0, true) !== 0x04034b50) throw new Error('Damaged ZIP entry.');
  const st = en.loff + 30 + h.getUint16(26, true) + h.getUint16(28, true), blob = zf.slice(st, st + en.csize);
  if (en.method === 0) return blob.arrayBuffer();
  if (en.method === 8) { if (typeof DecompressionStream === 'undefined') throw new Error('Update your browser to unzip this file, or unzip it first.');
    return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }
  throw new Error('This ZIP uses an unsupported compression method.');
}});
async function walk(en, out) {
  if (en.isFile) { try { const f = await new Promise((res, rej) => en.file(res, rej)); f._path = en.fullPath.replace(/^\//, ''); out.push(f); } catch (e) {} }
  else if (en.isDirectory) { const r = en.createReader(); let b; do { b = await new Promise(res => r.readEntries(res, () => res([]))); for (const c of b) await walk(c, out); } while (b.length); }
}
async function ingest(files) {
  const raws = [], zips = [];
  for (const f of files) { if (!f || !f.size) continue; const path = f._path || f.webkitRelativePath || f.name; if (junk(path)) continue; if (isZip(f)) zips.push(f); else if (isRaw(f.name)) raws.push(f); }
  const other = files.map(f => sisterFor(f && f.name)).find(Boolean);
  if (!raws.length && !zips.length) { if (other) suggestSister(other); else toast(`No ${LABEL} files found`); return; }
  if (other) setTimeout(() => suggestSister(other), 400);
  if (raws.length) addFiles(raws.map(f => ({src: f, name: f.name, dir: dirOf(f._path || f.webkitRelativePath || '')})));
  for (const z of zips) {
    const ph = {id: ++seq, status: 'unzip', name: z.name}; items.push(ph); render();
    try {
      const ents = (await readZip(z)).filter(e => !e.name.endsWith('/') && isRaw(e.name) && !junk(e.name) && e.usize > 0);
      drop(ph);
      const base = z.name.replace(/\.zip$/i, '');
      if (ents.length) addFiles(ents.map(e => ({src: zipEntry(z, e), name: e.name.split('/').pop(), dir: [base, dirOf(e.name)].filter(Boolean).join('/')})));
      else { render(); toast(`No ${LABEL} files in ${z.name}`); }
    } catch (err) { drop(ph); render(); toast(err.message || 'Couldn’t open that ZIP'); }
  }
}
/* files from another camera brand: point to the sister site that converts them */
const SISTERS = {nef: 'nef2jpg', nrw: 'nef2jpg', arw: 'arw2jpg', srf: 'arw2jpg', sr2: 'arw2jpg', crw: 'crw2jpg', cr2: 'crw2jpg', cr3: 'crw2jpg', dng: 'dng2jpg', raf: 'raf2jpg', orf: 'orf2jpg', ori: 'orf2jpg', pef: 'pef2jpg'};
const sisterFor = n => { const x = ((n || '').match(/\.(\w+)$/) || [])[1]; if (!x) return null; const k = x.toLowerCase(), s = SISTERS[k];
  return s && !EXT.includes(k) ? {site: s, ext: k.toUpperCase()} : null; };
const suggestSister = o => toast(`These look like ${o.ext} files. ${o.site.toUpperCase()}.com converts them, the same way.`, {label: `Open ${o.site.toUpperCase()}`, run: () => { location.href = `https://${o.site}.com/`; }});
const drop = it => { const i = items.indexOf(it); if (i > -1) items.splice(i, 1); };
function addFiles(list) {
  autoOpen = !!MODE && !items.some(i => i.status === 'done');
  for (const f of list) { const it = {id: ++seq, src: f.src, name: f.name, dir: f.dir || '', status: 'wait', rating: 0, flag: 0, orient: 1}; items.push(it); chain = chain.then(() => process(it)); }
  track('convert', list.length); render();
}
async function getJ(it) {
  if (cache.has(it.id)) { const j = cache.get(it.id); cacheSet(it.id, j); return j; }
  const r = extract(await it.src.arrayBuffer()); if (!r.jpeg) throw new Error('No preview in this file'); cacheSet(it.id, r.jpeg); return r.jpeg;
}
async function process(it) {
  if (!items.includes(it)) return;
  try {
    const r = extract(await it.src.arrayBuffer());
    if (!r.jpeg) return await processRawOnly(it, r.meta);
    cacheSet(it.id, r.jpeg);
    Object.assign(it, {w: r.w, h: r.h, meta: r.meta, orient: r.meta.orient});
    if (r.meta.fmt === 'crw' || !r.meta.raw || (!r.meta.ex.exp && !r.meta.ex.iso)) { try { await rawMeta(it); } catch (e) {} }
    crwFocal(r.meta);
    synthExif(r.meta);
    it.small = !!(r.meta.raw && r.w * r.h < r.meta.raw.w * r.meta.raw.h * .8);
    const pv = hasExif(r.jpeg) ? previewOrient(r.jpeg) : 0;
    it.drawO = pv ? 1 : it.orient; it.effO = pv || it.orient;
    const bmp = await createImageBitmap(new Blob([r.jpeg], {type: 'image/jpeg'}));
    const g = plan(it, {id: 'custom'}, bmp.width, bmp.height, it.drawO); const s = Math.min(1, 640 / Math.max(g.cw, g.ch));
    const c = paint(bmp, it.drawO, {...g, s, ow: Math.round(g.cw * s), oh: Math.round(g.ch * s)});
    Object.assign(it, analyse(c));
    it.thumb = URL.createObjectURL(await toBlob(c, 'image/jpeg', .82));
    bmp.close && bmp.close(); c.width = c.height = 0;
    it.status = 'done';
  } catch (e) { it.status = 'error'; it.err = e.message || 'Couldn’t read this file.'; }
  schedule();
  if (autoOpen && it.status === 'done' && vw.hidden) { autoOpen = false; openViewer(it.id); }
}

async function processRawOnly(it, meta) { // no JPEG inside the file: develop the RAW for the thumbnail and every download
  try {
    Object.assign(it, {meta, orient: 1, drawO: 1, effO: 1, rawOnly: true, small: true});
    try { await rawMeta(it); } catch (e) {} crwFocal(meta); synthExif(meta);
    const c0 = await develop(it, true); it.w = c0.width; it.h = c0.height;
    if (!meta.raw) meta.raw = {w: c0.width * 2, h: c0.height * 2};
    const s = Math.min(1, 640 / Math.max(c0.width, c0.height)), c = paint(c0, 1, {cx: 0, cy: 0, cw: c0.width, ch: c0.height, s, ow: Math.round(c0.width * s), oh: Math.round(c0.height * s)});
    c0.width = c0.height = 0;
    Object.assign(it, analyse(c)); it.thumb = URL.createObjectURL(await toBlob(c, 'image/jpeg', .82)); c.width = c.height = 0;
    it.status = 'done';
  } catch (e) { it.status = 'error'; it.err = 'This file has no preview and its RAW data couldn’t be read.'; }
  schedule();
  if (autoOpen && it.status === 'done' && vw.hidden) { autoOpen = false; openViewer(it.id); }
}

/* ---------- output ---------- */
async function build(it) {
  const P = preset(), wm = opt.wm.on && (opt.wm.text || opt.artist).trim();
  const useRaw = it.rawOnly || (it.small && opt.raw), j = it.rawOnly ? null : await getJ(it);
  if (P.id === 'original' && !wm && !useRaw) {
    const seg = buildExif(it, {orient: it.effO});
    return {blob: new Blob([insertSeg(stripExif(j), seg)], {type: 'image/jpeg'}), ext: 'jpg'};
  }
  let src = null, o = it.drawO;
  if (useRaw) { try { src = await develop(it, false); o = 1; } catch (e) { toast(e.message); } }
  if (!src && !j) throw new Error('This file couldn’t be developed.');
  if (!src) src = await createImageBitmap(new Blob([j], {type: 'image/jpeg'}));
  const c = paint(src, o, plan(it, P, src.width, src.height, o)); src.close ? src.close() : (src.width = src.height = 0);
  watermark(c);
  let fmt = P.id === 'custom' ? opt.fmt : (P.fmt || 'jpg'); if (!enc[fmt]) fmt = 'jpg';
  const mime = fmt === 'jpg' ? 'image/jpeg' : 'image/' + fmt;
  let q = (P.id === 'custom' ? opt.q : P.q || 95) / 100, blob = await toBlob(c, mime, q);
  if (P.maxMB) while (blob.size > P.maxMB * 1048576 && q > .72) { q -= .05; blob = await toBlob(c, mime, q); }
  if (fmt === 'jpg') { const u = new Uint8Array(await blob.arrayBuffer()); blob = new Blob([insertSeg(stripExif(u), buildExif(it, {orient: 1, srgb: true, w: c.width, h: c.height}))], {type: mime}); }
  c.width = c.height = 0;
  return {blob, ext: fmt};
}
function outName(it, i, ext) {
  const d = it.meta?.ex?.dto || '', map = {name: it.name.replace(/\.[^.]+$/, ''), date: d ? d.slice(0, 10).replace(/:/g, '-') : '', time: d ? d.slice(11, 19).replace(/:/g, '') : '',
    camera: (it.meta?.model || '').replace(/^(NIKON|Canon|SONY|FUJIFILM|OLYMPUS|OM Digital Solutions|PENTAX|RICOH|Apple|DJI|LEICA)\s+/i, '').replace(/\s+/g, '-'), seq: String(i + 1).padStart(4, '0'), rating: String(it.rating || 0), shutter: String(it.meta?.shutter ?? '')};
  let s = (opt.pattern || '{name}').replace(/\{(\w+)\}/g, (m, k) => k in map ? map[k] : m);
  s = s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').replace(/-{2,}/g, '-').replace(/^[-_. ]+|[-_. ]+$/g, '') || map.name || 'photo';
  return s + '.' + ext;
}
function presetWarn(it) {
  const P = preset(); if (!P.minMP || !it.w) return '';
  const big = (it.small && opt.raw) || it.rawOnly, g = big ? plan(it, P, it.meta.raw.w, it.meta.raw.h, it.effO) : plan(it, P, it.w, it.h, it.drawO), mp = g.ow * g.oh / 1e6;
  return mp < P.minMP ? `${mp.toFixed(1)} MP is below ${P.label}’s ${P.minMP} MP minimum` : '';
}

/* ---------- ZIP writer (blobs stay out of memory where the browser allows) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
async function zip(files) {
  const te = new TextEncoder(), parts = [], cen = [], d = new Date(); let off = 0;
  const tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files) {
    const u = new Uint8Array(await f.blob.arrayBuffer()), n = te.encode(f.name), c = crc32(u), L = u.length, h = new DataView(new ArrayBuffer(30)), z = new DataView(new ArrayBuffer(46));
    [[0,0x04034b50,4],[4,20],[6,0x800],[10,tm],[12,dt],[14,c,4],[18,L,4],[22,L,4],[26,n.length]].forEach(([o,v,s]) => s ? h.setUint32(o,v,true) : h.setUint16(o,v,true));
    [[0,0x02014b50,4],[4,20],[6,20],[8,0x800],[12,tm],[14,dt],[16,c,4],[20,L,4],[24,L,4],[28,n.length],[42,off,4]].forEach(([o,v,s]) => s ? z.setUint32(o,v,true) : z.setUint16(o,v,true));
    parts.push(h.buffer, n, f.blob); cen.push(z.buffer, n); off += 30 + n.length + L;
  }
  const cs = cen.reduce((a, b) => a + b.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, e.buffer], {type: 'application/zip'});
}
function xmp(it) {
  const r = it.flag === -1 ? -1 : (it.rating || 0), lab = it.flag === 1 ? '\n    xmp:Label="Pick"' : '';
  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="NEF2JPG">\n <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n  <rdf:Description rdf:about=""\n    xmlns:xmp="http://ns.adobe.com/xap/1.0/"\n    xmp:Rating="${r}"${lab}/>\n </rdf:RDF>\n</x:xmpmeta>\n<?xpacket end="w"?>\n`;
}

/* ---------- downloads ---------- */
const anchorSave = {save: async ({filename, data}) => {
  const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = document.createElement('a');
  a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return {status: 'saved'};
}};
async function doSave(filename, data, n) {
  try { await dl.save({filename, data}); track('download', n || 1); return true; }
  catch (e) { const c = e && e.code; if (c !== 'declined') toast(c === 'rate_limited' ? 'A download prompt is already open' : c === 'host_unavailable' ? 'Open the page in a browser to download' : c === 'rejected_extension' ? 'This file type can’t be saved here' : 'Download failed'); return false; }
}
const visible = () => items.filter(it => it.status !== 'done' ? opt.filter === 'all'
  : opt.filter === 'all' || (opt.filter === 'picks' ? it.flag === 1 : opt.filter === 'rated' ? it.rating > 0 : it.flag !== -1));
async function downloadAll() {
  const list = visible().filter(i => i.status === 'done'); if (!list.length || !dl) return;
  const b = $('#all'), lab = b.querySelector('small'), was = lab.textContent; b.disabled = true;
  try {
    const files = [], used = new Set();
    for (let k = 0; k < list.length; k++) {
      lab.textContent = `${k + 1} / ${list.length}`;
      const it = list[k], r = await build(it);
      let name = outName(it, k, r.ext), path = (opt.keepDirs && it.dir ? it.dir + '/' : '') + name, n = 2;
      while (used.has(path.toLowerCase())) path = (opt.keepDirs && it.dir ? it.dir + '/' : '') + name.replace(/(\.\w+)$/, `-${n++}$1`);
      used.add(path.toLowerCase()); files.push({name: path, blob: r.blob});
    }
    lab.textContent = 'Zipping…';
    if (await doSave(`nef2jpg-${list.length}-photos.zip`, await zip(files), list.length)) list.forEach(i => i.saved = true);
  } catch (err) { toast(err.message); }
  lab.textContent = was; render();
}
async function downloadOne(it, btn) {
  if (btn) { btn.disabled = true; btn.innerHTML = '<svg class="spin" viewBox="0 0 40 40" aria-hidden="true" style="width:20px;height:20px"><circle cx="20" cy="20" r="16" fill="none" stroke-width="4" stroke-linecap="round"/></svg>'; }
  try { const r = await build(it); if (await doSave(outName(it, items.filter(i => i.status === 'done').indexOf(it), r.ext), r.blob)) it.saved = true; }
  catch (err) { toast(err.message); }
  render();
}
async function exportXmp() {
  const list = items.filter(i => i.status === 'done' && (i.rating || i.flag)); if (!list.length) { toast('Rate or flag some photos first (open the viewer)'); return; }
  const used = new Set(), files = list.map(it => { let p = (it.dir ? it.dir + '/' : '') + it.name.replace(/\.[^.]+$/, '') + '.xmp'; while (used.has(p)) p = p.replace(/\.xmp$/, '_.xmp'); used.add(p); return {name: p, blob: new Blob([xmp(it)], {type: 'application/rdf+xml'})}; });
  await doSave('nef2jpg-ratings-xmp.zip', await zip(files), 0);
}

/* ---------- toast ---------- */
let tt;
function toast(msg, action) {
  const t = $('#toast'); $('#toastT').textContent = msg; const b = $('#toastB');
  b.hidden = !action; if (action) { b.textContent = action.label; b.onclick = () => { action.run(); t.classList.remove('on'); }; }
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), action ? 6000 : 3400);
}

/* ---------- render ---------- */
let raf = 0; const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
function render() {
  bursts();
  const done = items.filter(i => i.status === 'done'), vis = visible();
  const box = $('#box'); box.classList.toggle('empty', !items.length);
  $('#empty').hidden = !!items.length; $('#grid').hidden = !items.length;
  box.tabIndex = items.length ? -1 : 0; box.setAttribute('role', items.length ? 'region' : 'button');
  $('#clear').disabled = !items.length; $('#view').disabled = !done.length; $('#sharp').disabled = !done.some(i => i.burst);
  $('#xmp').disabled = !done.length; $('#all').disabled = !vis.some(i => i.status === 'done') || !dl;
  $('#all small').textContent = opt.filter === 'all' ? 'Download all' : `Download ${vis.filter(i => i.status === 'done').length}`;
  const P = preset();
  $('#grid').innerHTML = vis.map(it => {
    if (it.status === 'unzip' || it.status === 'wait') return `<figure class="card" style="margin:0;cursor:default" title="${esc(it.status === 'unzip' ? 'Unzipping ' + it.name : it.name)}"><div class="ctr"><svg class="spin" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke-width="3" stroke-linecap="round"/></svg></div></figure>`;
    if (it.status === 'error') return `<figure class="card bad" style="margin:0" title="${esc(it.name + ': ' + it.err)}"><div class="ctr">${ic('broken')}</div><div class="acts"><button type="button" class="ib" data-rm="${it.id}" aria-label="Remove ${esc(it.name)}" title="Remove">${ic('x')}</button></div></figure>`;
    const o = it.effO, sw = o >= 5 && o <= 8, W = sw ? it.h : it.w, H = sw ? it.w : it.h, b = [];
    if (MODE === 'shutter') b.push(`<span class="bd p" title="Shutter count">${it.meta.shutter != null ? nf.format(it.meta.shutter) + ' shots' : 'No count'}</span>`);
    if (it.flag === 1) b.push(`<span class="bd p" title="Pick">${ic('flag')}Pick</span>`);
    const pw = presetWarn(it); if (pw) b.push(`<span class="bd w" title="${esc(pw)}">${ic('warn')}${(W * H / 1e6).toFixed(1)} MP</span>`);
    if (it.small) b.push(opt.raw || it.rawOnly ? `<span class="bd s" title="The camera only stored a ${(W * H / 1e6).toFixed(1)} MP preview, so this photo is developed from the RAW data at full size (${(it.meta.raw.w * it.meta.raw.h / 1e6).toFixed(1)} MP) when you download it">${ic('cam')}RAW</span>`
      : `<span class="bd w" title="This camera only stored a reduced-size preview. Turn on Full RAW to develop it at full size.">${ic('warn')}Small</span>`);
    else if (!it.meta.raw && W * H < 2e6) b.push(`<span class="bd w" title="Only a small preview is stored in this file">${ic('warn')}Small</span>`);
    if (it.hi > .02) b.push(`<span class="bd w" title="${(it.hi * 100).toFixed(1)}% of the photo is blown out">${ic('sun')}${Math.round(it.hi * 100)}%</span>`);
    if (it.burst) b.push(`<span class="bd s" title="Burst of ${it.burst.n}${it.burst.best ? ' · sharpest' : ''}">${ic('layers')}${it.burst.i}/${it.burst.n}${it.burst.best ? ' ★' : ''}</span>`);
    const tip = `${it.name} · ${W}×${H}${it.meta.ex.dto ? ' · ' + it.meta.ex.dto.slice(0, 16).replace(/:/, '-').replace(/:/, '-') : ''}`;
    const fresh = !it.shown; it.shown = true;
    return `<figure class="card${it.flag === -1 ? ' rej' : ''}${fresh ? ' fresh' : ''}" style="margin:0" tabindex="0" data-open="${it.id}" title="${esc(tip)}"><img src="${it.thumb}" alt="${esc(it.name)}" loading="lazy">
      <div class="badges">${b.join('')}</div>${it.rating ? `<span class="stars" aria-label="${it.rating} stars">${'★'.repeat(it.rating)}</span>` : ''}
      <div class="acts"><button type="button" class="ib" data-dl="${it.id}" aria-label="Download ${esc(it.name)}" title="Download">${ic(it.saved ? 'ok' : 'dl')}</button><button type="button" class="ib" data-rm="${it.id}" aria-label="Remove ${esc(it.name)}" title="Remove">${ic('x')}</button></div></figure>`;
  }).join('') + (items.length ? `<button type="button" class="add" id="add" aria-label="Add more files" title="Add more">${ic('plus')}</button>` : '');
  syncControls();
  if (!vw.hidden) vwSide();
}
function syncControls() {
  const P = preset();
  $('#presetL').textContent = P.label;
  $('#custom').hidden = P.id !== 'custom';
  const fmt = P.id === 'custom' ? opt.fmt : (P.fmt && enc[P.fmt] ? P.fmt : 'jpg');
  const sum = P.id === 'original' ? (opt.wm.on ? 'JPG · 95% (watermark)' : 'JPG · untouched') : P.id === 'custom' ? '' :
    `${fmt.toUpperCase()} · ${P.q}%${P.ig ? ' · 1080 px' : P.max ? ` · ${P.max} px` : ''}${P.minMP ? ` · min ${P.minMP} MP` : ''}${P.maxMB ? ` · <${P.maxMB} MB` : ''}`;
  $('#sum').textContent = sum; $('#sum').hidden = !sum;
  $$('#fmt button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.f === opt.fmt); b.hidden = !enc[b.dataset.f]; });
  $('#q').value = opt.q; $('#qL').textContent = `Quality ${opt.q}%`;
  const mi = Math.max(0, SIZES.indexOf(+opt.max)); $('#max').value = mi; $('#mL').textContent = mi ? `${SIZES[mi]} px` : 'Full size';
  $('#q').setAttribute('aria-valuetext', `${opt.q} percent`); $('#max').setAttribute('aria-valuetext', $('#mL').textContent);
  $('#rawB').setAttribute('aria-pressed', opt.raw);
  $('#cam').setAttribute('aria-pressed', opt.cam); $('#gps').setAttribute('aria-pressed', opt.noGps);
  $('#cr').setAttribute('aria-pressed', !!(opt.artist || opt.copyright)); $('#wmB').setAttribute('aria-pressed', opt.wm.on);
  $('#ren').setAttribute('aria-pressed', opt.pattern !== '{name}' || opt.keepDirs);
  $('#filterL').textContent = {all: 'Show all', picks: 'Picks', rated: 'Rated', unrejected: 'Not rejected'}[opt.filter];
  $('#filt').setAttribute('aria-pressed', opt.filter !== 'all');
}

/* ---------- popovers ---------- */
let popOpen = null;
function openPop(btn, id) {
  const p = $('#' + id); if (popOpen === p) { closePop(); return; } closePop();
  fillPop(id); p.hidden = false; popOpen = p; btn.setAttribute('aria-expanded', 'true'); p._btn = btn;
  const r = btn.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight, vw_ = innerWidth, vh = innerHeight;
  let left = r.left + r.width / 2 - pw / 2, top = r.bottom + 8;
  if (btn.closest('.left')) { left = r.right + 8; top = r.top; } else if (btn.closest('.right')) { left = r.left - pw - 8; top = r.top; }
  if (top + ph > vh - 8) top = Math.max(8, r.top - ph - 8);
  if (left < 8 || left + pw > vw_ - 8) left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), vw_ - pw - 8);
  if (top + ph > vh - 8) top = Math.max(8, vh - ph - 8);
  p.style.left = left + 'px'; p.style.top = top + 'px';
  const f = p.querySelector('input,button'); f && f.focus({preventScroll: true});
}
function closePop() { if (!popOpen) return; popOpen.hidden = true; popOpen._btn && popOpen._btn.setAttribute('aria-expanded', 'false'); popOpen = null; }
document.addEventListener('pointerdown', e => { if (popOpen && !popOpen.contains(e.target) && !e.target.closest('[data-pop]')) closePop(); });
function fillPop(id) {
  if (id === 'pPreset') $('#pPreset .list').innerHTML = PRESETS.map(p => `<button type="button" class="opt" data-preset="${p.id}" aria-pressed="${p.id === opt.preset}"><b>${p.label}</b><span>${p.desc}${p.fmt === 'webp' && !enc.webp ? ' (JPG in this browser)' : ''}</span></button>`).join('');
  if (id === 'pFilter') $('#pFilter .list').innerHTML = [['all', 'Show all', 'Every photo, rejected ones dimmed'], ['picks', 'Picks', 'Only photos flagged as picks'], ['rated', 'Rated', 'Photos with at least one star'], ['unrejected', 'Not rejected', 'Hide rejected photos']]
    .map(([k, l, d]) => `<button type="button" class="opt" data-filter="${k}" aria-pressed="${k === opt.filter}"><b>${l}</b><span>${d}</span></button>`).join('');
  if (id === 'pCr') { $('#artist').value = opt.artist; $('#copyright').value = opt.copyright; }
  if (id === 'pWm') { $('#wmOn').checked = opt.wm.on; $('#wmText').value = opt.wm.text; $('#wmText').placeholder = opt.artist ? `© ${opt.artist}` : '© Your name';
    $('#wmSize').value = opt.wm.size; $('#wmOp').value = opt.wm.op; $$('#wmPos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === opt.wm.pos)); }
  if (id === 'pRen') { $('#pattern').value = opt.pattern; $('#keepDirs').checked = opt.keepDirs; renPreview(); }
}
function renPreview() {
  const it = items.find(i => i.status === 'done') || {name: 'DSC_0042.NEF', meta: {model: 'NIKON Z 8', shutter: 12345, ex: {dto: '2026:11:24 14:05:09'}}, rating: 3, dir: 'Shoot'};
  $('#renEx').textContent = (opt.keepDirs && it.dir ? it.dir + '/' : '') + outName(it, 0, 'jpg');
}

/* ---------- viewer ---------- */
const vw = $('#vw'); let vList = [], vI = 0, vUrl = '', zoom = false, clip = false, vFull = false;
async function vwRaw(it, half) { // show the photo developed from RAW (half size to browse, full size for 100% zoom)
  const msg = $('#vMsg'); msg.textContent = half ? 'Developing RAW…' : 'Developing full size…'; msg.hidden = false;
  try {
    const c = await develop(it, half); if (cur() !== it) return;
    const b = await toBlob(c, 'image/jpeg', .9); c.width = c.height = 0; if (cur() !== it) return;
    const u = URL.createObjectURL(b); if (vUrl) URL.revokeObjectURL(vUrl); vUrl = u; $('#vImg').src = u; vFull = !half;
  } catch (e) { toast(e.message || 'Couldn’t develop this RAW file'); }
  finally { if (cur() === it || !cur()) msg.hidden = true; }
}
function openViewer(id) {
  vList = visible().filter(i => i.status === 'done').map(i => i.id);
  if (!vList.length) return; vI = Math.max(0, vList.indexOf(id ?? vList[0]));
  vw.hidden = false; document.body.style.overflow = 'hidden'; vwLoad(); track('view'); $('#vClose').focus();
}
function closeViewer() { vw.hidden = true; document.body.style.overflow = ''; setZoom(false); if (vUrl) URL.revokeObjectURL(vUrl); vUrl = ''; $('#vImg').removeAttribute('src'); render(); }
const cur = () => items.find(i => i.id === vList[vI]);
async function vwLoad() {
  const it = cur(); if (!it) return closeViewer();
  vwSide(); setZoom(false);
  const img = $('#vImg'); img.alt = it.name; img.src = it.thumb; vFull = false;
  if (it.rawOnly) { await vwRaw(it, true); showMask(); return; }
  try {
    const j = await getJ(it); if (cur() !== it) return;
    const u = URL.createObjectURL(new Blob([insertSeg(stripExif(j), buildExif(it, {orient: it.effO, full: false}))], {type: 'image/jpeg'}));
    if (vUrl) URL.revokeObjectURL(vUrl); vUrl = u; img.src = u;
    if (it.small && opt.raw) await vwRaw(it, true);
  } catch (e) {}
  showMask();
  const nx = items.find(i => i.id === vList[vI + 1]); if (nx) getJ(nx).catch(() => {});
}
async function showMask() {
  const it = cur(), m = $('#vMask'); m.hidden = !clip; if (!clip || !it) return;
  if (!it.mask) {
    const bmp = it.rawOnly ? await createImageBitmap(await (await fetch(it.thumb)).blob()) : await createImageBitmap(new Blob([await getJ(it)], {type: 'image/jpeg'}));
    const g = plan(it, {id: 'custom'}, bmp.width, bmp.height, it.drawO), s = Math.min(1, 1600 / Math.max(g.cw, g.ch));
    const c = paint(bmp, it.drawO, {...g, s, ow: Math.round(g.cw * s), oh: Math.round(g.ch * s)}); bmp.close && bmp.close();
    const x = c.getContext('2d', {willReadFrequently: true}), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const mx = Math.max(p[i], p[i + 1], p[i + 2]);
      if (mx >= 250) { p[i] = 255; p[i + 1] = 40; p[i + 2] = 60; p[i + 3] = 230; } else if (mx <= 6) { p[i] = 40; p[i + 1] = 110; p[i + 2] = 255; p[i + 3] = 230; } else p[i + 3] = 0; }
    x.putImageData(d, 0, 0); it.mask = URL.createObjectURL(await toBlob(c, 'image/png')); c.width = c.height = 0;
  }
  if (cur() === it) m.src = it.mask;
}
const MAKES = {nikon: 'Nikon', canon: 'Canon', sony: 'Sony', fujifilm: 'Fujifilm', olympus: 'Olympus', 'om digital': 'OM System', pentax: 'Pentax', ricoh: 'Ricoh', apple: 'Apple', dji: 'DJI', leica: 'Leica', google: 'Google', samsung: 'Samsung', hasselblad: 'Hasselblad', panasonic: 'Panasonic'};
function makeName(s) { const l = (s || '').toLowerCase(); for (const k in MAKES) if (l.startsWith(k)) return MAKES[k]; const t = (s || '').trim().split(/\s+/)[0] || ''; return t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : ''; }
function fmtExp(r) { if (!r || !r[1]) return ''; const v = r[0] / r[1]; return v >= 1 ? `${+v.toFixed(1)} s` : `1/${Math.round(r[1] / r[0])} s`; }
const PROG = {1: 'Manual', 2: 'Program', 3: 'Aperture priority', 4: 'Shutter priority', 5: 'Creative', 6: 'Action', 7: 'Portrait', 8: 'Landscape'};
const METER = {1: 'Average', 2: 'Centre-weighted', 3: 'Spot', 5: 'Matrix', 6: 'Partial', 0: ''};
function details(it) {
  const m = it.meta, x = m.ex, o = it.effO, sw = o >= 5 && o <= 8, W = sw ? it.h : it.w, H = sw ? it.w : it.h, rows = [];
  const make = makeName(m.make), model = (m.model || '').replace(new RegExp('^(' + (m.make || '').split(/\s/)[0] + '|' + make + ')\\s*', 'i'), '').trim();
  if (m.shutter != null || BRAND === 'nikon') rows.push(['Shutter count', m.shutter != null ? nf.format(m.shutter) : 'Not recorded in this file', m.shutter != null ? 'big' : '']);
  rows.push(['Camera', [make, model].filter(Boolean).join(' ') || 'Unknown']);
  if (m.serial) rows.push(['Serial number', m.serial]);
  if (x.lens || m.lensRange) rows.push(['Lens', x.lens || m.lensRange]);
  const exp = [fmtExp(x.exp), x.fn ? `f/${+x.fn.toFixed(1)}` : '', x.iso ? `ISO ${x.iso}` : '', x.bias ? `${x.bias > 0 ? '+' : ''}${+x.bias.toFixed(1)} EV` : ''].filter(Boolean).join(' · ');
  if (exp) rows.push(['Exposure', exp]);
  if (x.fl) rows.push(['Focal length', `${+x.fl.toFixed(1)} mm${x.fl35 && Math.round(x.fl35) !== Math.round(x.fl) ? ` (${x.fl35} mm full-frame)` : ''}`]);
  const mode = [PROG[x.prog], METER[x.meter] ? METER[x.meter] + ' metering' : '', x.flash != null ? (x.flash & 1 ? 'Flash fired' : 'No flash') : ''].filter(Boolean).join(' · ');
  if (mode) rows.push(['Mode', mode]);
  if (x.dto) { const t = when(it); rows.push(['Taken', t != null ? new Date(t).toLocaleString('en-GB', {timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'medium'}) + (x.tz ? ` (UTC${x.tz})` : '') : x.dto]); }
  if (m.software) rows.push(['Firmware', m.software]);
  if (x.owner) rows.push(['Owner', x.owner]);
  if (it.rawOnly) { rows.push(['Embedded JPEG', 'None in this file']); if (m.raw) rows.push(['Sensor', `${m.raw.w} × ${m.raw.h} px (${(m.raw.w * m.raw.h / 1e6).toFixed(1)} MP)`]);
    rows.push(['Full size?', '<span class="ok">Developed from the RAW data</span>', '', true]); }
  else rows.push(['Embedded JPEG', `${W} × ${H} px (${(W * H / 1e6).toFixed(1)} MP)`]);
  if (m.raw && !it.rawOnly) { const pct = W * H / (m.raw.w * m.raw.h); rows.push(['Sensor', `${m.raw.w} × ${m.raw.h} px (${(m.raw.w * m.raw.h / 1e6).toFixed(1)} MP)`]);
    rows.push(['Full size?', pct >= .8 ? '<span class="ok">Yes, full resolution</span>' : `<span class="no">Preview is ${Math.round(pct * 100)}% of the sensor</span>` + (opt.raw ? '<br>Downloads are developed from the RAW data at full size' : '<br>Turn on Full RAW for full-size downloads'), '', true]); }
  rows.push(['File size', `${(m.fileSize / 1048576).toFixed(1)} MB`]);
  if (m.gps) { const {lat, lon, alt} = m.gps, url = `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=15/${lat.toFixed(5)}/${lon.toFixed(5)}`;
    rows.push(['Location', `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(5)}° ${lon >= 0 ? 'E' : 'W'}${alt != null ? ` · ${Math.round(alt)} m` : ''}<br><a class="map" href="${url}" target="_blank" rel="noopener">Open map</a>${opt.noGps ? ' · <span class="no">removed from downloads</span>' : ''}`, '', true]); }
  else rows.push(['Location', 'None recorded']);
  if (it.burst) rows.push(['Burst', `${it.burst.i} of ${it.burst.n}${it.burst.best ? ' · <span class="ok">sharpest</span>' : ''}`, '', true]);
  return rows;
}
function vwSide() {
  const it = cur(); if (!it) return;
  $('#vName').textContent = it.name; $('#vCnt').textContent = `${vI + 1} / ${vList.length}`;
  $$('#vStars .st').forEach((b, k) => { b.classList.toggle('on', k < it.rating); b.setAttribute('aria-pressed', k < it.rating); });
  $('#vPick').setAttribute('aria-pressed', it.flag === 1); $('#vRej').setAttribute('aria-pressed', it.flag === -1);
  $('#vDet').innerHTML = details(it).map(([k, v, cls, raw]) => `<dt>${k}</dt><dd class="${cls || ''}">${raw ? v : esc(v)}</dd>`).join('');
  $('#vClipL').innerHTML = `<span><i style="background:#ff283c"></i>Highlights ${(it.hi * 100).toFixed(1)}%</span><span><i style="background:#286eff"></i>Shadows ${(it.lo * 100).toFixed(1)}%</span>`;
  drawHist(it);
  $('#vPrev').disabled = vI === 0; $('#vNext').disabled = vI >= vList.length - 1;
  $('#vZoom').setAttribute('aria-pressed', zoom); $('#vClip').setAttribute('aria-pressed', clip);
}
function drawHist(it) {
  const c = $('#vHist'), W = c.clientWidth || 300, H = c.clientHeight || 110, dpr = devicePixelRatio || 1;
  c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, W, H);
  const h = it.hist; let mx = 1; for (let i = 3; i < 1021; i++) if (i % 256 > 2 && i % 256 < 253) mx = Math.max(mx, h[i]);
  const ch = [['rgba(255,70,80,.55)', 0], ['rgba(60,190,110,.55)', 256], ['rgba(70,120,255,.55)', 512], ['rgba(91,63,122,.35)', 768]];
  x.globalCompositeOperation = 'multiply';
  for (const [col, o] of ch) { x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
    for (let i = 0; i < 256; i++) x.lineTo(i / 255 * W, H - Math.min(1, h[o + i] / mx) * (H - 6)); x.lineTo(W, H); x.closePath(); x.fill(); }
  x.globalCompositeOperation = 'source-over';
}
function setZoom(z, ev) {
  zoom = z; { const it = cur(); if (z && it && (it.rawOnly || (it.small && opt.raw)) && !vFull) vwRaw(it, false); } const st = $('#stage'), img = $('#vImg'); st.classList.toggle('zoom', z); $('#vZoom').setAttribute('aria-pressed', z);
  if (z) { const r = img.getBoundingClientRect(); requestAnimationFrame(() => {
    const fx = ev ? (ev.clientX - r.left) / r.width : .5, fy = ev ? (ev.clientY - r.top) / r.height : .5;
    st.scrollLeft = img.offsetWidth * fx - st.clientWidth / 2; st.scrollTop = img.offsetHeight * fy - st.clientHeight / 2; }); }
}
function rate(n) { const it = cur(); if (!it) return; it.rating = it.rating === n ? 0 : n; vwSide(); }
function flag(f) { const it = cur(); if (!it) return; it.flag = it.flag === f ? 0 : f; vwSide(); }
function step(d) { const n = vI + d; if (n < 0 || n >= vList.length) return; vI = n; vwLoad(); }
function pickSharpest() {
  const groups = new Set(items.filter(i => i.burst).map(i => i.burst.members)); if (!groups.size) return;
  const before = items.map(i => [i, i.flag]);
  groups.forEach(g => g.forEach(it => it.flag = it.burst.best ? 1 : -1));
  render(); toast(`Picked the sharpest photo in ${groups.size} burst${groups.size > 1 ? 's' : ''}`, {label: 'Undo', run: () => { before.forEach(([i, f]) => i.flag = f); render(); }});
}

/* ---------- events ---------- */
const file = $('#file'), dir = $('#dir'), zipIn = $('#zipIn');
const pick = () => file.click();
$('#box').addEventListener('click', e => { if (!items.length && !e.target.closest('button')) pick(); });
$('#box').addEventListener('keydown', e => { if (!items.length && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(); } });
$('#bFiles').addEventListener('click', pick);
$('#bZip').addEventListener('click', () => zipIn.click());
$('#bDir').addEventListener('click', () => dir.click());
if (!('webkitdirectory' in dir)) $('#bDir').hidden = true;
for (const inp of [file, dir, zipIn]) inp.addEventListener('change', () => { ingest([...inp.files]); inp.value = ''; });
const over = $('#over'); let depth = 0;
const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); depth++; over.classList.add('on'); });
addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
addEventListener('dragleave', e => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) over.classList.remove('on'); });
addEventListener('drop', e => {
  e.preventDefault(); depth = 0; over.classList.remove('on'); const dt = e.dataTransfer; if (!dt) return;
  const ents = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (ents.some(en => en.isDirectory)) (async () => { const out = []; for (const en of ents) await walk(en, out); ingest(out); })();
  else ingest([...dt.files]);
});

$('#grid').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) {
    if (b.id === 'add') return pick();
    if (b.dataset.rm) { const it = items.find(x => x.id == b.dataset.rm); if (it) { drop(it); it.thumb && URL.revokeObjectURL(it.thumb); it.mask && URL.revokeObjectURL(it.mask); cache.delete(it.id); render(); } return; }
    if (b.dataset.dl) { const it = items.find(x => x.id == b.dataset.dl); if (it && dl) downloadOne(it, b); return; }
  }
  const c = e.target.closest('[data-open]'); if (c) openViewer(+c.dataset.open);
});
$('#grid').addEventListener('keydown', e => { const c = e.target.closest('[data-open]'); if (c && (e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); openViewer(+c.dataset.open); } });

$$('[data-pop]').forEach(b => b.addEventListener('click', () => openPop(b, b.dataset.pop)));
$('#pPreset').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if (!b) return; opt.preset = b.dataset.preset; save(); closePop(); render(); });
$('#pFilter').addEventListener('click', e => { const b = e.target.closest('[data-filter]'); if (!b) return; opt.filter = b.dataset.filter; closePop(); render(); });
$('#fmt').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; opt.fmt = b.dataset.f; save(); syncControls(); });
$('#q').addEventListener('input', e => { opt.q = +e.target.value; save(); syncControls(); });
$('#max').addEventListener('input', e => { opt.max = SIZES[+e.target.value] || 0; save(); syncControls(); });
$('#rawB').addEventListener('click', () => { opt.raw = !opt.raw; save(); render(); if (!vw.hidden) vwLoad();
  toast(opt.raw ? 'Photos with a small camera preview will be developed from the RAW data at full size' : 'The camera’s own preview will be used, even when it’s small'); });
$('#cam').addEventListener('click', () => { opt.cam = !opt.cam; save(); syncControls(); toast(opt.cam ? 'Camera details will be kept in your JPGs' : 'Camera details will be removed from your JPGs'); });
$('#gps').addEventListener('click', () => { opt.noGps = !opt.noGps; save(); syncControls(); if (!vw.hidden) vwSide(); toast(opt.noGps ? 'Location will be removed from downloads' : 'Location will be kept in downloads'); });
$('#artist').addEventListener('input', e => { opt.artist = e.target.value; save(); syncControls(); });
$('#copyright').addEventListener('input', e => { opt.copyright = e.target.value; save(); syncControls(); });
$('#crYear').addEventListener('click', () => { const n = opt.artist.trim() || 'Your name'; opt.copyright = `© ${new Date().getFullYear()} ${n}. All rights reserved.`; $('#copyright').value = opt.copyright; save(); syncControls(); });
$('#wmOn').addEventListener('change', e => { opt.wm.on = e.target.checked; save(); syncControls(); });
$('#wmText').addEventListener('input', e => { opt.wm.text = e.target.value; if (e.target.value) { opt.wm.on = true; $('#wmOn').checked = true; } save(); syncControls(); });
$('#wmSize').addEventListener('input', e => { opt.wm.size = +e.target.value; save(); });
$('#wmOp').addEventListener('input', e => { opt.wm.op = +e.target.value; save(); });
$('#wmPos').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; opt.wm.pos = b.dataset.p; save(); fillPop('pWm'); });
$('#pattern').addEventListener('input', e => { opt.pattern = e.target.value || '{name}'; save(); syncControls(); renPreview(); });
$('#tokens').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const p = $('#pattern'), s = p.selectionStart ?? p.value.length;
  p.value = p.value.slice(0, s) + b.dataset.t + p.value.slice(p.selectionEnd ?? s); opt.pattern = p.value; save(); syncControls(); renPreview(); p.focus(); });
$('#renReset').addEventListener('click', () => { opt.pattern = '{name}'; $('#pattern').value = opt.pattern; save(); syncControls(); renPreview(); });
$('#keepDirs').addEventListener('change', e => { opt.keepDirs = e.target.checked; save(); syncControls(); renPreview(); });
$('#view').addEventListener('click', () => openViewer());
$('#sharp').addEventListener('click', pickSharpest);
$('#xmp').addEventListener('click', exportXmp);
$('#all').addEventListener('click', downloadAll);
$('#clear').addEventListener('click', () => {
  const removed = items.splice(0); render();
  toast(`Cleared ${removed.length} photo${removed.length === 1 ? '' : 's'}`, {label: 'Undo', run: () => { items.push(...removed); render(); }});
  setTimeout(() => { if (!items.length || !items.includes(removed[0])) removed.forEach(it => { it.thumb && URL.revokeObjectURL(it.thumb); it.mask && URL.revokeObjectURL(it.mask); cache.delete(it.id); }); }, 6500);
});

/* viewer events */
$('#vClose').addEventListener('click', closeViewer);
$('#vPrev').addEventListener('click', () => step(-1)); $('#vNext').addEventListener('click', () => step(1));
$('#vZoom').addEventListener('click', () => setZoom(!zoom));
$('#vClip').addEventListener('click', () => { clip = !clip; vwSide(); showMask(); });
$('#vStars').addEventListener('click', e => { const b = e.target.closest('.st'); if (b) rate(+b.dataset.n); });
$('#vPick').addEventListener('click', () => flag(1)); $('#vRej').addEventListener('click', () => flag(-1));
$('#vDl').addEventListener('click', () => { const it = cur(); if (it && dl) downloadOne(it); });
$('#vCopy').addEventListener('click', async () => { const it = cur(); if (!it) return;
  const txt = it.name + '\n' + details(it).map(([k, v]) => `${k}: ${String(v).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '')}`).join('\n');
  try { await navigator.clipboard.writeText(txt); toast('Details copied'); } catch (e) { toast('Couldn’t copy here'); } });
const stage = $('#stage'); let drag = null, moved = false;
stage.addEventListener('pointerdown', e => { if (!zoom) return; drag = {x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop}; moved = false; stage.classList.add('drag'); stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; stage.scrollLeft = drag.l - dx; stage.scrollTop = drag.t - dy; });
stage.addEventListener('pointerup', () => { drag = null; stage.classList.remove('drag'); });
stage.addEventListener('click', e => { if (moved) { moved = false; return; } if (e.target.id === 'vImg' || zoom) setZoom(!zoom, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (popOpen) { closePop(); return; } if (!vw.hidden) { closeViewer(); return; } }
  if (vw.hidden || e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowright') step(1); else if (k === 'arrowleft') step(-1);
  else if (/^[0-5]$/.test(k)) { const it = cur(); if (it) { it.rating = +k; vwSide(); } }
  else if (k === 'p') flag(1); else if (k === 'x') flag(-1); else if (k === 'u') { const it = cur(); if (it) { it.flag = 0; vwSide(); } }
  else if (k === 'z') setZoom(!zoom); else if (k === 'c') $('#vClip').click(); else return;
  e.preventDefault();
});
addEventListener('beforeunload', e => { if (items.some(i => i.status === 'done' && (i.rating || i.flag))) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- start ---------- */
(async () => {
  for (const f of ['webp', 'avif']) { try { const c = document.createElement('canvas'); c.width = c.height = 2; const b = await toBlob(c, 'image/' + f, .8); enc[f] = b.type === 'image/' + f; } catch (e) {} }
  syncControls();
})();
/* ---------- quote of the week + Unsplash photo of the day ---------- */
const QUOTES = [
  ['If your pictures aren’t good enough, you’re not close enough.', 'Robert Capa'],
  ['There is nothing worse than a sharp image of a fuzzy concept.', 'Ansel Adams'],
  ['The camera is an instrument that teaches people how to see without a camera.', 'Dorothea Lange'],
  ['Which of my photographs is my favourite? The one I’m going to take tomorrow.', 'Imogen Cunningham'],
  ['You can’t use up creativity. The more you use, the more you have.', 'Maya Angelou'],
  ['Twelve significant photographs in any one year is a good crop.', 'Ansel Adams'],
  ['Inspiration exists, but it has to find you working.', 'Pablo Picasso'],
  ['Look and think before opening the shutter. The heart and mind are the true lens of the camera.', 'Yousuf Karsh'],
  ['The best camera is the one that’s with you.', 'Chase Jarvis'],
  ['Seeing is not enough; you have to feel what you photograph.', 'André Kertész'],
  ['Photography takes an instant out of time, altering life by holding it still.', 'Dorothea Lange'],
  ['Creativity takes courage.', 'Henri Matisse'],
  ['Don’t shoot what it looks like. Shoot what it feels like.', 'David Alan Harvey'],
  ['Your first 10,000 photographs are your worst.', 'Henri Cartier-Bresson'],
  ['Have no fear of perfection — you’ll never reach it.', 'Salvador Dalí'],
  ['In photography there is a reality so subtle that it becomes more real than reality.', 'Alfred Stieglitz'],
  ['Creativity is just connecting things.', 'Steve Jobs'],
  ['Taking pictures is savouring life intensely, every hundredth of a second.', 'Marc Riboud'],
  ['I never have taken a picture I’ve intended. They’re always better or worse.', 'Diane Arbus'],
  ['To me, photography is an art of observation.', 'Elliott Erwitt'],
  ['The world just does not fit conveniently into the format of a 35mm camera.', 'W. Eugene Smith'],
  ['Photography is the simplest thing in the world, but it is incredibly complicated to make it really work.', 'Martin Parr'],
  ['A photograph is a secret about a secret. The more it tells you the less you know.', 'Diane Arbus'],
  ['Photography is a way of feeling, of touching, of loving.', 'Aaron Siskind'],
];
{ const d = new Date(), t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()), wk = Math.floor((t / 864e5 + 3) / 7); // weeks since the epoch, changes on Mondays
  const [q, by] = QUOTES[((wk % QUOTES.length) + QUOTES.length) % QUOTES.length]; if ($('#qText')) { $('#qText').textContent = q; $('#qBy').textContent = by; } }
(async () => {
  const box = $('#potd'); if (!box) return;
  const api = (/(^|\.)nef2jpg\.com$/.test(location.hostname) ? '' : 'https://nef2jpg.com') + '/api/photo-of-the-day';
  try {
    const r = await fetch(api); if (!r.ok) return; const p = await r.json(); if (!p || !p.img) return;
    const a = $('#potdLink'), img = $('#potdImg'); a.href = p.link; a.style.background = p.color;
    img.src = p.img; img.srcset = `${p.img2} 700w, ${p.img} 1400w`; img.sizes = '(max-width:900px) 100vw, 60vw'; img.alt = p.alt;
    const by = $('#potdBy'); by.textContent = 'Photo by ';
    const n = document.createElement('a'); n.href = p.profile; n.target = '_blank'; n.rel = 'noopener'; n.textContent = p.name;
    const u = document.createElement('a'); u.href = p.unsplash; u.target = '_blank'; u.rel = 'noopener'; u.textContent = 'Unsplash';
    by.append(n, ' on ', u);
    const e = p.exif || {}, cam = [e.make && !String(e.model).toLowerCase().startsWith(String(e.make).toLowerCase().split(' ')[0]) ? makeName(e.make) : '', e.model].filter(Boolean).join(' ');
    $('#potdExif').textContent = [cam, e.focal ? `${e.focal} mm` : '', e.aperture ? `f/${e.aperture}` : '', e.exposure ? `${e.exposure} s` : '', e.iso ? `ISO ${e.iso}` : '', p.location].filter(Boolean).join(' · ');
    if (p.theme) box.querySelector('.tag').textContent = `Photo of the day · ${p.theme}`;
    box.hidden = false;
  } catch (err) {}
})();

/* ---------- donate (PayPal.me) + message / feature idea (Netlify Forms) ---------- */
{
  const PAYPAL = 'https://paypal.me/QuestLabLTD', form = $('#dnForm');
  if (form) {
    let amt = 5;
    const pay = $('#dnPay'), own = $('#dnOwn'), note = $('#dnNote');
    const setAmt = (v, chip) => {
      amt = Math.max(1, Math.min(500, Math.round(+v) || 5));
      $$('.dn-amounts .chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
      if (chip !== $('#dnRand')) $('#dnRand').textContent = 'Surprise me';
      pay.href = `${PAYPAL}/${amt}GBP`; $('#dnPayL').textContent = `Donate £${amt} with PayPal`; $('#dnAmt').value = amt;
    };
    setAmt(5, form.querySelector('[data-a="5"]'));
    form.querySelectorAll('[data-a]').forEach(c => c.addEventListener('click', () => { own.value = ''; setAmt(c.dataset.a, c); }));
    $('#dnRand').addEventListener('click', e => {
      const b = e.currentTarget, target = 2 + Math.floor(Math.random() * 19); let n = 0; own.value = '';
      const spin = setInterval(() => { b.textContent = `£${2 + Math.floor(Math.random() * 19)}`; if (++n > 8) { clearInterval(spin); b.textContent = `Surprise: £${target}`; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); setAmt(target, b); } }, 60);
    });
    own.addEventListener('input', () => { if (+own.value >= 1) setAmt(own.value, null); });
    const sendMsg = async () => {
      const body = new URLSearchParams(new FormData(form)).toString();
      const r = await fetch('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body, keepalive: true});
      if (!r.ok) throw new Error('send failed'); return true;
    };
    pay.addEventListener('click', () => {
      $('#dnAmt').value = amt; track('donate', amt);
      if ($('#dnMsg').value.trim()) sendMsg().then(() => { form.reset(); setAmt(amt, null); }).catch(() => {});
      note.className = 'dn-note ok'; note.textContent = 'Thank you! PayPal has opened in a new tab.';
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!$('#dnMsg').value.trim()) { note.className = 'dn-note bad'; note.textContent = 'Write a message or idea first.'; $('#dnMsg').focus(); return; }
      const b = $('#dnSend'); b.disabled = true; b.textContent = 'Sending…'; $('#dnAmt').value = '';
      try { await sendMsg(); form.reset(); setAmt(amt, form.querySelector(`[data-a="${amt}"]`)); note.className = 'dn-note ok'; note.textContent = 'Thank you! Your message has been sent.'; }
      catch (err) { note.className = 'dn-note bad'; note.textContent = 'Sorry, that didn’t send. Please try again in a moment.'; }
      b.disabled = false; b.textContent = 'Just send the message';
    });
  }
}

if (/[?&]debug\b/.test(location.search)) window.__app = {extract, items, develop, build, render};
const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
render();

/* cookie-free visit stats → /api/e (skipped off-site and for Do Not Track / GPC) */
const canTrack = location.protocol === 'https:' && !/claude|anthropic|usercontent|localhost/.test(location.hostname) && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl;
function track(e, n) {
  if (!canTrack) return;
  try { const q = new URLSearchParams(location.search);
    const body = JSON.stringify({e, n, p: location.pathname, r: document.referrer, l: navigator.language, s: q.get('utm_source') || q.get('ref') || '', u: q.get('utm_campaign') || ''});
    navigator.sendBeacon ? navigator.sendBeacon('/api/e', body) : fetch('/api/e', {method: 'POST', body, keepalive: true}); } catch (err) {}
}
track('pv');
/* hide the floating bottom bar's shadow once the guide is reached (keeps headings clear) */
{ const g = document.getElementById('guide'), bb = document.querySelector('.bottom'); let r = 0;
  const chk = () => { r = 0; if (g && bb) bb.style.position = g.getBoundingClientRect().top < innerHeight - 40 ? 'static' : ''; };
  addEventListener('scroll', () => { if (!r) r = requestAnimationFrame(chk); }, {passive: true}); chk(); }

/* downloads: Claude's download capability inside Claude, a normal browser download everywhere else */
if (window.claude && typeof window.claude.use === 'function') Promise.resolve(window.claude.use('downloads')).then(d => { dl = d || anchorSave; render(); }).catch(() => { dl = anchorSave; render(); });
else { dl = anchorSave; render(); }
})();
