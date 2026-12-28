// The 3D studio: lighting, soft shadows, camera, rotation and close-up.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';
import { material } from './materials.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOV = 24, GL = new GLTFLoader(), cache = {};
const bytes = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
// models are stored as text (base64 GLB plus .webp textures) so every host and share link will serve them
export const load = f => cache[f] ??= fetch(`models/${f}.json`).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }).then(j => GL.parseAsync(bytes(j.glb), 'models/')).then(g => { loaded.add(f); return g.scene; }, e => { delete cache[f]; throw e; });
export const loaded = new Set();
export class Studio {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.42; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearAlpha(0);
    const s = this.scene = new THREE.Scene(); s.environmentIntensity = .5; s.environmentRotation.y = 2.1;
    this.ready = fetch('tex/studio.json').then(r => r.json()).then(j => { const d = new HDRLoader().parse(bytes(j.hdr)), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.needsUpdate = true; t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); this.dirty = true; });
    this.keys = [[0, 0], [.34, .1], [-.2, .3], [.1, -.32]].map(([x, z]) => { const k = new THREE.DirectionalLight('#fff9f1', .52); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 4; k.shadow.bias = -.0005; k.shadow.normalBias = .014; k.userData = { x, z }; s.add(k, k.target); return k; }); // four offset lamps make one soft-edged shadow
    const fill = new THREE.DirectionalLight('#dfe8f5', .45); fill.position.set(4, 2.4, 3); s.add(fill);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .2, color: '#2a160c' })); this.floor.receiveShadow = true; s.add(this.floor);
    this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 60);
    this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: !REDUCED, dampingFactor: .07, enablePan: false, enableZoom: false, minPolarAngle: .55, maxPolarAngle: 1.555, rotateSpeed: .75 });
    canvas.style.touchAction = 'pan-y';
    this.ctl.addEventListener('change', () => this.dirty = true);
    this.contactSetup(); this.shift = { x: 0, y: 0, w: 1, h: 1 }; this.zoom = 1; this.zoomTo = 1; this.turn = 0; this.w = this.h = 1; this.dirty = true;
  }
  contactSetup() {
    const N = 512, S = this.CS = 1, g = this.contact = new THREE.Group(); g.position.y = .002; this.scene.add(g);
    this.rtA = new THREE.WebGLRenderTarget(N, N); this.rtB = new THREE.WebGLRenderTarget(N, N); this.rtA.texture.generateMipmaps = this.rtB.texture.generateMipmaps = false;
    const pg = new THREE.PlaneGeometry(S, S).rotateX(Math.PI / 2), pl = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: this.rtA.texture, opacity: .62, transparent: true, depthWrite: false, toneMapped: false })); pl.scale.y = -1; pl.renderOrder = 1; g.add(pl);
    this.bl = new THREE.Mesh(pg); this.bl.visible = false; g.add(this.bl);
    this.cc = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 0, .42); this.cc.rotation.x = Math.PI / 2; g.add(this.cc);
    const d = this.dm = new THREE.MeshDepthMaterial(); d.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( .13, .07, .04, pow( 1.0 - fragCoordZ, 1.6 ) );'); }; d.depthTest = d.depthWrite = false; d.blending = THREE.CustomBlending; d.blendEquation = THREE.MaxEquation; d.blendSrc = d.blendDst = THREE.OneFactor;
    this.hb = new THREE.ShaderMaterial(HorizontalBlurShader); this.vb = new THREE.ShaderMaterial(VerticalBlurShader); this.hb.depthTest = this.vb.depthTest = false;
  }
  contactRender() {
    const r = this.r, s = this.scene, vis = this.floor.visible, sh = r.shadowMap.needsUpdate; const size = Math.max(this.size.x, this.size.z) * 1.35 + .3; this.contact.scale.set(size, 1, size);
    this.floor.visible = false; this.contact.children[0].visible = false; r.shadowMap.needsUpdate = false; s.overrideMaterial = this.dm;
    const env = null; r.setRenderTarget(this.rtA); r.clear(); r.render(s, this.cc); s.overrideMaterial = null;
    const blur = a => { this.bl.visible = true; const gvis = this.piece.visible; this.piece.visible = false; this.bl.material = this.hb; this.hb.uniforms.tDiffuse.value = this.rtA.texture; this.hb.uniforms.h.value = a / 256; r.setRenderTarget(this.rtB); r.clear(); r.render(s, this.cc); this.bl.material = this.vb; this.vb.uniforms.tDiffuse.value = this.rtB.texture; this.vb.uniforms.v.value = a / 256; r.setRenderTarget(this.rtA); r.clear(); r.render(s, this.cc); this.bl.visible = false; this.piece.visible = gvis; };
    blur(2.6 / size); blur(1.1 / size); r.setRenderTarget(null); this.floor.visible = vis; this.contact.children[0].visible = true; r.shadowMap.needsUpdate = sh;
  }
  resize(w, h, pr) { if (pr) this.r.setPixelRatio(pr); this.w = w; this.h = h; this.r.setSize(w, h, false); this.frame(); this.dirty = true; }
  /* keep: the free part of the canvas (fractions) where the piece should sit */
  keep(x, y, w, h) { this.shift = { x, y, w, h }; this.frame(); this.dirty = true; }
  frame() {
    const { x, y, w, h } = this.shift, c = this.cam; c.aspect = this.w / this.h; c.setViewOffset(this.w, this.h, (.5 - (x + w / 2)) * this.w, (.5 - (y + h / 2)) * this.h, this.w, this.h); if (!this.size) return;
    const S = this.size, half = Math.tan(FOV / 2 * Math.PI / 180), R = Math.hypot(S.x, S.z) / 2;
    const needH = (S.y / 2 + S.z * .17 + .03) / (half * h), needW = (R * .93 + .03) / (half * c.aspect * w); this.base = Math.max(needH, needW) + S.z * .3;
    const d = this.cam.position.clone().sub(this.ctl.target); this.ctl.target.set(0, S.y * .47, 0); this.cam.position.copy(this.ctl.target).add(d); this.place();
  }
  place() { const c = this.cam, t = this.ctl.target, d = c.position.clone().sub(t); if (d.lengthSq() < 1e-6) d.set(0, .2, 1); c.position.copy(t).add(d.setLength(this.base / this.zoom)); }
  async paint(root, cfg) { // one material per role and source, shared by every mesh that uses it
    const M = new Map(), jobs = []; root.traverse(m => { if (!m.isMesh) return; const src = m.userData.src ??= m.material, col = !!m.geometry.attributes.color && !/^(wood|cane|dark|brass)/.test(src.name), k = src.uuid + col; if (!M.has(k)) M.set(k, material(src.name.split('.')[0], src, cfg, col)); jobs.push(M.get(k).then(x => [m, x])); });
    return Promise.all(jobs);
  }
  put(pairs) { const old = this.mats || new Set(); this.mats = new Set(); for (const [m, x] of pairs) { m.material = x; m.castShadow = x.opacity === 1; m.receiveShadow = true; this.mats.add(x); } for (const x of old) if (!this.mats.has(x)) x.dispose(); }
  async show(p, cfg, reset) {
    const job = this.job = {}; await this.ready; const parts = p.files(cfg), scenes = await Promise.all(parts.map(q => load(q.f))); if (job !== this.job) return false;
    const g = new THREE.Group(); parts.forEach((q, i) => { const c = scenes[i].clone(); c.traverse(m => { if (m.isMesh) m.userData = { src: m.material }; }); const h = new THREE.Group(); h.add(c); h.position.set(q.x, 0, q.z); h.rotation.y = q.r; g.add(h); });
    const pairs = await this.paint(g, { ...cfg, desk: p.id === 'executive-desk' }); if (job !== this.job) return false;
    if (this.piece) this.scene.remove(this.piece); this.put(pairs); this.piece = g; this.scene.add(g);
    const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); g.position.set(-c.x, -b.min.y, -c.z); this.size = b.getSize(new THREE.Vector3());
    const m = Math.max(this.size.x, this.size.z, this.size.y) * .85 + .25; for (const k of this.keys) { k.position.set((-1.15 + k.userData.x) * m - .5, 2.7 * m + .8, (1.35 + k.userData.z) * m + .6); Object.assign(k.shadow.camera, { left: -m * 1.15, right: m * 1.15, top: m * 1.15, bottom: -m * 1.15, near: .1, far: 9 * m + 3 }); k.shadow.camera.updateProjectionMatrix(); }
    this.r.shadowMap.needsUpdate = true;
    if (reset) { const a = p.az ?? -.56, e = p.el ?? .19; this.turn = 0; this.ctl.target.set(0, 0, 0); this.cam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); this.zoom = this.zoomTo = 1; }
    this.frame(); this.contactRender(); this.dirty = true; return true;
  }
  async repaint(p, cfg) { // change finish without rebuilding, easing the colour across
    const job = this.job = {}, was = new Map(); this.piece.traverse(m => m.isMesh && was.set(m, m.material)); const pairs = await this.paint(this.piece, { ...cfg, desk: p.id === 'executive-desk' }); if (job !== this.job) return;
    this.fade = []; const seen = new Set(); if (!REDUCED) for (const [m, x] of pairs) { const u = x.userData.u, v = was.get(m).userData.u; if (!u || !v || seen.has(x)) continue; seen.add(x); for (const k of ['uFab', 'uWood']) { const to = u[k].value.clone(), from = v[k].value.clone(); u[k].value.copy(from); this.fade.push([u[k].value, from, to]); } }
    this.fadeT = 0; this.put(pairs); this.dirty = true;
  }
  rotate(a) { if (REDUCED) { this.spin(a); } else this.turn += a; this.dirty = true; }
  spin(a) { const t = this.ctl.target, p = this.cam.position.sub(t).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); p.add(t); this.cam.lookAt(t); this.dirty = true; }
  setZoom(z) { this.zoomTo = z; if (REDUCED) this.zoom = z; this.dirty = true; }
  tick(dt) {
    if (Math.abs(this.turn) > .0005) { const k = this.turn * Math.min(1, dt * 6); this.spin(k); this.turn -= k; }
    if (Math.abs(this.zoom - this.zoomTo) > .002) { this.zoom += (this.zoomTo - this.zoom) * Math.min(1, dt * 7); this.place(); this.dirty = true; }
    if (this.fade?.length) { this.fadeT = Math.min(1, this.fadeT + dt / .35); for (const [c, a, b] of this.fade) c.lerpColors(a, b, this.fadeT); if (this.fadeT === 1) this.fade = null; this.dirty = true; }
    this.ctl.update(); if (!this.dirty) return false; this.dirty = false; this.draw(); return true;
  }
  draw() { this.cam.lookAt(this.ctl.target); this.r.render(this.scene, this.cam); }
  dispose() { this.ctl.dispose(); this.r.dispose(); }
  project(v) { const p = v.clone().project(this.cam); return [(p.x + 1) / 2 * this.w, (1 - p.y) / 2 * this.h]; }
}
