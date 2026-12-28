// Pages, options, saved designs and WhatsApp messages. The 3D code loads only when a piece is opened.
import { ROOMS, PIECES, WOODS, FABRICS, ACCENTS, WEAVES, TOPS, WHATSAPP, piece as byId, room as roomOf, defaults, clean } from './data.js';
const $ = id => document.getElementById(id), cv = $('cv'), narrow = matchMedia('(max-width:900px)');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('adarsh2.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('adarsh2.' + k, JSON.stringify(v)); } catch {} } };
const memory = store.get('designs', {}); let saved = store.get('saved', []).filter(s => byId(s.id)).map(s => ({ ...s, cfg: clean(byId(s.id), s.cfg) }));
let P = null, cfg = null, studio = null, starting = null, measuring = false, view = '', shown = 0;
const img = p => `img/cat_${p.img}.webp`;

/* ---------- words ---------- */
const sizeOf = (p, c) => p.sizes.find(s => s.id === c.size), dim = s => `W ${s.w} × D ${s.d} × H ${s.h} cm`, inch = s => [s.w, s.d, s.h].map(n => Math.round(n / 2.54)).join(' × ') + ' in';
function lines(p, c) {
  const s = sizeOf(p, c), has = k => p.parts.includes(k), o = [`${p.name}${p.sizes.length > 1 ? ', ' + s.label : ''} (${p.note ? p.note.toLowerCase() + ' ' : ''}${dim(s)})`];
  if (has('weave')) o.push('Weave: ' + WEAVES[c.weave][0]); if (has('wood')) o.push((p.woodLabel || 'Wood') + ': ' + WOODS[c.wood][0]); if (has('top')) o.push('Top: ' + TOPS[c.top][0]);
  if (has('fabric')) o.push(`Upholstery: ${FABRICS[c.kind].name}, ${FABRICS[c.kind].colors[c.color][0]}`); if (has('accent')) o.push((p.accentLabel || 'Cushions') + ': ' + ACCENTS[c.accent][0]); return o;
}
const wa = t => `https://wa.me/${WHATSAPP}?text=` + encodeURIComponent(t);
const waLink = L => wa('Hello Adarsh Furniture, I designed this on your 3D website:\n\n' + L.map((x, i) => (L.length > 1 ? `${i + 1}. ` : '') + lines(x.p, x.c).join('\n')).join('\n\n') + '\n\nPlease share the price and delivery time.');

/* ---------- pages ---------- */
const card = p => { const n = [p.parts.includes('wood') && `${Object.keys(WOODS).length} woods`, p.parts.includes('fabric') && `${Object.values(FABRICS).reduce((a, f) => a + Object.keys(f.colors).length, 0)} fabrics`, p.sizes.length > 1 && `${p.sizes.length} sizes`, p.parts.includes('top') && `${Object.keys(TOPS).length} tops`].filter(Boolean).join(', '); return `<a href="#${p.id}"><div class="pic" style="--tone:${roomOf(p.room).tone}"><img loading="lazy" src="${img(p)}" width="840" height="630" alt=""></div><h3>${p.name}</h3><p>${n}</p></a>`; };
const PAGES = [['fabrics', 'Fabrics and woods'], ['showroom', 'Showroom']];
$('nav').innerHTML = ROOMS.map(r => `<a href="#${r.id}">${r.name}</a>`).join('') + '<hr>' + PAGES.map(([i, n]) => `<a href="#${i}">${n}</a>`).join('');
$('fRooms').innerHTML = ROOMS.map(r => `<a href="#${r.id}">${r.name}</a>`).join('');
$('rooms').innerHTML = ROOMS.map(r => `<a href="#${r.id}"><img loading="lazy" src="img/room_${r.id}.webp" width="1600" height="900" alt=""><h3>${r.name}</h3><p>${r.line}</p></a>`).join('');
const strips = (name, text, L) => `<section class="cloth"><div><h2 style="font-size:30px">${name}</h2><p>${text}</p></div><div class="strips" style="--n:${L.length}">${L.map(([attr, n, hex, t]) => `<button type="button" ${attr}><i style="background-color:${hex};background-image:url(tex/chip_${t}.webp)"></i>${n}</button>`).join('')}</div></section>`;
$('cloths').innerHTML = Object.entries(FABRICS).map(([k, f]) => strips(f.name, f.about, Object.entries(f.colors).map(([c, v]) => [`data-kind="${k}" data-color="${c}"`, v[0], v[1], k]))).join('') + strips('Wood finishes', 'For frames, legs, beds, tables and storage.', Object.entries(WOODS).map(([k, v]) => [`data-wood="${k}"`, v[0], '#fff', k]));
$('cloths').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const p = byId('wood-frame-armchair'), c = clean(p, memory[p.id]), d = b.dataset; if (d.wood) c.wood = d.wood; else { c.kind = d.kind; c.color = d.color; } memory[p.id] = c; location.hash = p.id; });

function route(first) {
  const h = location.hash.slice(1), r = roomOf(h), p = byId(h), name = p ? 'piece' : r ? 'room' : h === 'fabrics' || h === 'showroom' ? h : 'home';
  if (!p && !r && name === 'home' && h && h !== 'home') { if (document.getElementById(h)) return; }
  const moved = view !== name + h; view = name + h; document.querySelectorAll('[data-view]').forEach(v => v.hidden = v.dataset.view !== name); document.body.classList.toggle('in3d', !!p); $('nav').classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', false);
  const cur = p ? p.room : h; $('nav').querySelectorAll('a').forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const tone = p ? roomOf(p.room).tone : r ? r.tone : ''; tone ? document.documentElement.style.setProperty('--tone', tone) : document.documentElement.style.removeProperty('--tone');
  if (r) { $('roomImg').src = `img/room_${r.id}.webp`; $('roomName').textContent = r.name; $('roomText').textContent = r.text; const L = PIECES.filter(q => q.room === r.id); $('roomGrid').className = 'grid' + (L.length % 4 ? L.length % 3 === 2 ? ' g5' : '' : ' g4'); $('roomGrid').innerHTML = L.map(card).join(''); $('roomNext').innerHTML = 'Next room' + ROOMS.filter(q => q !== r).map(q => `<a href="#${q.id}">${q.name}</a>`).join(''); }
  if (p) open(p); if (moved && !first) scrollTo(0, 0);
}
addEventListener('hashchange', () => route());
$('menuBtn').onclick = () => $('menuBtn').setAttribute('aria-expanded', $('nav').classList.toggle('open'));

/* ---------- options panel ---------- */
const sw = (n, id, label, hex, t, on) => `<label class="sw" title="${label}"><input type="radio" name="${n}" id="${n}-${id}" value="${id}" aria-label="${label}"${on ? ' checked' : ''}><i style="background-color:${hex};${t ? `background-image:url(tex/chip_${t}.webp)` : ''}"></i></label>`;
const pill = (n, id, label, on) => `<label class="pill"><input type="radio" name="${n}" id="${n}-${id}" value="${id}"${on ? ' checked' : ''}><span>${label}</span></label>`;
const group = (title, key, body) => `<fieldset><legend>${title}</legend><span class="val" id="v-${key}"></span>${body}</fieldset>`, row = s => `<div class="row">${s}</div>`, each = (o, f) => Object.entries(o).map(f).join('');
function panel() {
  const p = P, c = cfg, has = k => p.parts.includes(k); let h = `<h1>${p.name}</h1><p class="d">${p.desc}</p><p class="size" id="dimline"></p>`;
  if (p.sizes.length > 1) h += group('Size', 'size', row(p.sizes.map(z => pill('size', z.id, z.label, z.id === c.size)).join('')));
  if (has('weave')) h += group('Weave', 'weave', row(each(WEAVES, ([k, v]) => sw('weave', k, v[0], v[1], 'weave', k === c.weave))));
  if (has('top')) h += group('Top', 'top', row(each(TOPS, ([k, v]) => sw('top', k, v[0], v[1], '', k === c.top))));
  const wood = has('wood') ? group(p.woodLabel || 'Wood', 'wood', row(each(WOODS, ([k, v]) => sw('wood', k, v[0], '#fff', k, k === c.wood)))) : '';
  if (p.parts[0] === 'wood') h += wood;
  if (has('fabric')) h += group('Upholstery', 'color', row(each(FABRICS, ([k, v]) => pill('kind', k, v.name, k === c.kind))) + row(each(FABRICS[c.kind].colors, ([k, v]) => sw('color', k, v[0], v[1], c.kind, k === c.color))));
  if (has('accent')) h += group(p.accentLabel || 'Cushions', 'accent', row(each(ACCENTS, ([k, v]) => sw('accent', k, v[0], v[1], 'linen', k === c.accent))));
  if (p.parts[0] !== 'wood') h += wood; $('opts').innerHTML = h; words();
}
function words() {
  const p = P, c = cfg, s = sizeOf(p, c), set = (k, t) => { const e = $('v-' + k); if (e) e.textContent = t; };
  $('dimline').textContent = `${p.note ? p.note + ' ' : ''}${dim(s)} (${inch(s)})`; set('size', s.label); set('wood', WOODS[c.wood][0]); set('weave', WEAVES[c.weave][0]); set('top', TOPS[c.top][0]); set('color', FABRICS[c.kind].colors[c.color][0]); set('accent', ACCENTS[c.accent][0]);
  $('wa').href = waLink([{ p, c }]); $('save').lastElementChild.textContent = 'Save';
}
$('opts').addEventListener('change', e => {
  const { name, value } = e.target; cfg[name] = value; if (name === 'kind') { cfg.color = Object.keys(FABRICS[value].colors)[0]; const y = $('opts').scrollTop; panel(); $('opts').scrollTop = y; $('kind-' + value)?.focus({ preventScroll: true }); } else words();
  memory[P.id] = cfg; store.set('designs', memory); if (studio?.piece && shown === P.id) name === 'size' ? draw(false) : studio.repaint(P, cfg); else draw(true);
});

/* ---------- studio ---------- */
function open(p) {
  P = p; cfg = clean(p, memory[p.id]); memory[p.id] = cfg; const L = PIECES.filter(q => q.room === p.room);
  $('rail').innerHTML = L.map(q => `<a href="#${q.id}"${q === p ? ' aria-current="page"' : ''}><img src="${img(q)}" alt="">${q.short}</a>`).join(''); const on = $('rail').querySelector('[aria-current]'); if (narrow.matches) $('rail').scrollLeft = on.offsetLeft - 60; else on.scrollIntoView({ block: 'nearest' });
  $('alsoH').textContent = 'More for the ' + { living: 'living area', bedroom: 'bedroom', dining: 'dining room', office: 'office', outdoor: 'outdoors' }[p.room]; $('also').innerHTML = L.filter(q => q !== p).slice(0, 3).map(card).join('');
  $('poster').src = img(p); panel(); $('opts').scrollTop = 0; zoom(false); $('stage').classList.add('loading'); $('dims').innerHTML = ''; layout(); draw(true);
}
let code = null; const engine = () => code ??= import('./studio.js');
const light = navigator.connection?.saveData, ahead = new Set();
async function fetchPiece(p) { // download a piece before it is opened
  if (!p || ahead.has(p.id) || light) return; ahead.add(p.id);
  try { const { load } = await engine(); await Promise.all([...new Set(p.files(clean(p, memory[p.id])).map(q => q.f))].map(load)); } catch { ahead.delete(p.id); }
}
let queue = 0; async function warm(L) { const me = ++queue; for (const p of L) { if (me !== queue) return; await fetchPiece(p); } } // one at a time, so the open piece always comes first
for (const ev of ['pointerover', 'focusin', 'touchstart']) document.addEventListener(ev, e => { const a = e.target.closest?.('a[href^="#"]'), p = a && byId(a.hash.slice(1)); if (p) fetchPiece(p); }, { passive: true });
async function start() {
  const { Studio } = await engine(); const s = new Studio(cv); studio = s; layout(); new ResizeObserver(layout).observe($('stage'));
  let last = performance.now(); const loop = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; if (!$('stage').offsetParent && !$('stage').offsetWidth) return requestAnimationFrame(loop); if (s.piece && s.tick(dt) && measuring) dims(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); window.adarsh = s;
}
async function draw(reset) {
  const p = P; queue++; try { await (starting ??= start()); const fresh = shown !== p.id; if (!await studio.show(p, cfg, reset) || p !== P) return; shown = p.id; if (measuring) studio.setZoom(.82); $('stage').classList.remove('loading'); warm(PIECES.filter(q => q.room === p.room && q !== p)); if (reset && fresh) { studio.spin(-.6); studio.rotate(.6); } }
  catch (err) { console.error(err); $('stage').classList.add('loading'); $('wait').textContent = 'The 3D view could not load here. You can still choose options and send them on WhatsApp.'; }
}
function layout() {
  const r = $('stage').getBoundingClientRect(), w = r.width, h = r.height; if (!w || !h) return; let k;
  if (narrow.matches) k = [.05, .06, .90, .74]; else { const l = 132, pn = $('panel').offsetWidth + 58; k = [l / w, 34 / h, (w - l - pn) / w, (h - 34 - 92) / h]; $('tools').style.left = (l + (w - l - pn) / 2) + 'px'; }
  Object.assign($('poster').style, { left: k[0] * w + 'px', top: k[1] * h + 'px', width: k[2] * w + 'px', height: k[3] * h + 'px' }); Object.assign($('wait').style, { left: (k[0] + k[2] / 2) * w + 'px', top: '16px' });
  if (studio) { studio.shift = { x: k[0], y: k[1], w: k[2], h: k[3] }; studio.resize(w, h, Math.min(devicePixelRatio || 1, narrow.matches ? 2 : 1.75)); if (studio.piece) { studio.place(); studio.draw(); } }
}
function zoom(on) { $('zoom').setAttribute('aria-pressed', on); $('studio').classList.toggle('close', on); studio?.setZoom(on ? 2.1 : measuring ? .82 : 1); }
$('zoom').onclick = () => { if (measuring) $('meas').click(); zoom($('zoom').getAttribute('aria-pressed') !== 'true'); };
$('left').onclick = () => studio?.rotate(-Math.PI / 4); $('right').onclick = () => studio?.rotate(Math.PI / 4);
$('meas').onclick = () => { measuring = !measuring; $('meas').setAttribute('aria-pressed', measuring); zoom(false); if (studio) studio.dirty = true; if (!measuring) $('dims').innerHTML = ''; };
cv.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); studio?.rotate(k * Math.PI / 8); } });
function dims() { // measured from the model on screen
  const s = studio.size, V = studio.ctl.target, Q = (x, y, z) => studio.project(V.clone().set(x, y, z)), w = s.x / 2, d = s.z / 2, g = .07, cam = studio.cam.position, fx = cam.x > 0 ? 1 : -1, fz = cam.z > 0 ? 1 : -1, extra = P.note ? ' with chairs' : '';
  const L = [[Q(-w, 0, fz * (d + g)), Q(w, 0, fz * (d + g)), s.x], [Q(fx * (w + g), 0, -d), Q(fx * (w + g), 0, d), s.z], [Q(-fx * (w + g), 0, fz * d), Q(-fx * (w + g), s.y, fz * d), s.y]];
  $('dims').innerHTML = L.map(([a, b, m], i) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 26) return ''; const nx = -dy / l * 6, ny = dx / l * 6; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>${[a, b].map(q => `<line x1="${q[0] - nx}" y1="${q[1] - ny}" x2="${q[0] + nx}" y2="${q[1] + ny}"/>`).join('')}<text x="${(a[0] + b[0]) / 2}" y="${(a[1] + b[1]) / 2}">${Math.round(m * 100)} cm${i ? '' : extra}</text>`; }).join('');
}

/* ---------- saved designs ---------- */
function grab() { const { x, y, w, h } = studio.shift, c = Object.assign(document.createElement('canvas'), { width: 320, height: 240 }), W = cv.width * w, H = cv.height * h, k = Math.min(320 / W, 240 / H); studio.draw(); c.getContext('2d').drawImage(cv, cv.width * x, cv.height * y, W, H, (320 - W * k) / 2, (240 - H * k) / 2, W * k, H * k); return c.toDataURL('image/webp', .8); }
function list() {
  $('count').textContent = saved.length; $('waAll').hidden = !saved.length; if (saved.length) $('waAll').href = waLink(saved.map(s => ({ p: byId(s.id), c: s.cfg }))); const L = $('list'); L.innerHTML = saved.length ? '' : '<p class="none">Nothing saved yet. Open a piece and press Save to keep your design here.</p>';
  saved.forEach((s, i) => { const p = byId(s.id), a = document.createElement('article'); a.style.setProperty('--c', roomOf(p.room).tone); a.innerHTML = `<img alt=""><div><h3>${p.name}</h3><p>${[...(p.sizes.length > 1 ? [sizeOf(p, s.cfg).label] : []), ...lines(p, s.cfg).slice(1)].join('<br>')}</p><button type="button" data-open="${i}">Open</button><button type="button" data-del="${i}">Remove</button></div>`; a.firstChild.src = /^data:image\//.test(s.img || '') ? s.img : img(p); L.append(a); });
}
$('save').onclick = () => { const key = JSON.stringify([P.id, cfg]); if (!saved.some(s => JSON.stringify([s.id, s.cfg]) === key)) { saved.unshift({ id: P.id, cfg: { ...cfg }, img: shown === P.id ? grab() : '' }); saved = saved.slice(0, 12); store.set('saved', saved); list(); } $('save').lastElementChild.textContent = 'Saved'; };
$('savedBtn').onclick = () => { list(); $('saved').showModal(); }; $('closeSaved').onclick = () => $('saved').close();
$('saved').addEventListener('click', e => { if (e.target === $('saved')) return $('saved').close(); const { open: o, del } = e.target.dataset; if (o) { const s = saved[o]; $('saved').close(); memory[s.id] = { ...s.cfg }; if (location.hash === '#' + s.id) route(); else location.hash = s.id; } if (del) { saved.splice(del, 1); store.set('saved', saved); list(); } });

/* ---------- enquiry ---------- */
$('form').addEventListener('submit', e => { e.preventDefault(); const t = `Hello Adarsh Furniture, I am ${$('f-name').value.trim()}.\n\nEnquiry: ${$('f-topic').value}\n${$('f-msg').value.trim()}`; const o = $('f-out'); o.textContent = 'Your message is ready. '; const a = document.createElement('a'); a.href = wa(t); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open it in WhatsApp'; a.style.fontWeight = 600; o.append(a); a.focus(); });

list(); route(true);
if (!P) addEventListener('load', () => setTimeout(() => { if (!P) { fetch('tex/studio.json').catch(() => {}); warm([byId('modular-sofa'), byId('wood-frame-armchair')]); } }, 600));
