// Recolours the real models: the wood grain, leather creases and stitching stay, only the colour and cloth change.
import * as THREE from 'three';
import { WOODS, FABRICS, ACCENTS, WEAVES, TOPS } from './data.js';
const TL = new THREE.TextureLoader(), T = {};
function tex(name, srgb) { return T[name] ??= new Promise((ok, no) => TL.load(`tex/${name}.webp`, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, no)); }
//               metres per tile, bump, roughness, sheen, weave contrast, crease contrast
const CLOTH = { boucle: [.30, 5, 1, .25, 1.5, .3], corduroy: [.30, 2.4, .95, .35, .8, .3], velvet: [.35, .22, .78, .9, .5, .35], linen: [.32, .9, .95, .12, 1.1, .3], leather: [.45, .16, .44, 0, .35, .42] };
const V = 'varying vec3 vWP; varying vec3 vWN;';
const TRI = `uniform sampler2D fabT; uniform vec3 uFab; uniform vec3 uWood; uniform vec4 uC; uniform vec4 uM; ${V}
vec4 tri(sampler2D t, float s){ vec3 b=pow(abs(normalize(vWN)),vec3(6.)); b/=b.x+b.y+b.z; return texture2D(t,vWP.zy*s)*b.x+texture2D(t,vWP.xz*s)*b.y+texture2D(t,vWP.xy*s)*b.z; }
float gM; float gH;`;
/* mode: 0 cloth, 1 tinted wood, 2 both on one texture (mask in the blue channel), 3 plain tint */
function dress(m, { mode, fab, fabT, kind = 'linen', wood, mean = 0, meanWood = 0 }) {
  const c = CLOTH[kind], u = { fabT: { value: fabT }, uFab: { value: fab || new THREE.Color() }, uWood: { value: wood || new THREE.Color() }, uC: { value: new THREE.Vector4(1 / c[0], c[4], c[5], c[1]) }, uM: { value: new THREE.Vector4(mean, meanWood || mean, c[2], 0) } };
  m.userData.u = u; m.defines = { ...m.defines, MODE: mode };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V).replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=mat3(modelMatrix)*objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TRI)
      .replace('#include <map_fragment>', `float bl=1.;
#ifdef USE_MAP
 bl=dot(texture2D(map,vMapUv).rgb,vec3(.2126,.7152,.0722));
#endif
 gM=1.;
#if MODE==2
 gM=smoothstep(.3,.7,texture2D(metalnessMap,vMetalnessMapUv).b);
#endif
#if MODE==1||MODE==3
 gM=0.;
#endif
 gH=0.; vec3 cc=vec3(0.),cw=vec3(0.);
#if MODE==0||MODE==2
 vec4 ft=tri(fabT,uC.x); gH=ft.b; float fl=pow(ft.g,2.2)/.4; float cr=uM.x>0.?clamp(pow(bl/uM.x,uC.z),.5,1.55):1.; cc=uFab*max(mix(1.,fl*(.72+.5*gH),uC.y),.12)*cr;
#endif
#if MODE==1||MODE==2
 cw=uWood*min(pow(bl/max(uM.y,.0005),.75),2.2);
#endif
#if MODE==3
 cw=uWood*min(pow(bl/max(uM.y,.0005),1.),1.6);
#endif
 diffuseColor.rgb*=mix(cw,cc,gM);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#if MODE==0||MODE==2
 roughnessFactor=mix(roughnessFactor,uM.z*mix(1.,roughnessFactor,uM.w),gM);
#endif`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#if MODE==0||MODE==2
 { vec3 sx=dFdx(vWP),sy=dFdy(vWP); float px=length(sx)+length(sy); vec3 vn=normalize(normal); vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition); vec3 r1=cross(vy,vn),r2=cross(vn,vx); float dt=dot(vx,r1); float k=uC.w*.0032*gM*smoothstep(.013,.003,px); vec3 g=sign(dt)*(dFdx(gH)*k*r1+dFdy(gH)*k*r2); normal=normalize(abs(dt)*vn-g); }
#endif`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_SHEEN\n material.sheenColor*=gM;\n#endif');
  };
  m.customProgramCacheKey = () => 'adarsh' + mode; return m;
}
const C = h => new THREE.Color(h);
export async function material(role, src, cfg, hasColor) { // src: the model's own scanned material
  const e = src.userData || {}, o = { normalMap: src.normalMap, aoMap: src.aoMap, map: src.map, roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap, vertexColors: hasColor, side: src.side }, P = x => { const k = {}; for (const q in x) if (x[q] !== undefined && x[q] !== null) k[q] = x[q]; return new THREE.MeshPhysicalMaterial(k); };
  if (src.normalScale) o.normalScale = src.normalScale.clone();
  const cloth = async (kind, hex, mode = 0) => { const c = CLOTH[kind], h = C(hex).getHSL({}), col = C(hex).offsetHSL(0, h.l > .6 ? .04 : -.05, 0).multiplyScalar({ boucle: 1.5, linen: 1.18 }[kind] || 1), m = P({ ...o, roughness: 1, metalness: 0, sheen: c[3], sheenRoughness: kind === 'velvet' ? .38 : .7, sheenColor: col.clone().lerp(C('#ffffff'), .12) }); return dress(m, { mode, fab: col, fabT: await tex('fab_' + kind), kind, wood: C(WOODS[cfg.wood][1]), mean: o.map ? e.mean : 0, meanWood: e.meanWood }); };
  switch (role) {
    case 'fabric': return cloth(cfg.kind, FABRICS[cfg.kind].colors[cfg.color][1]);
    case 'mix': return cloth(cfg.kind, FABRICS[cfg.kind].colors[cfg.color][1], 2);
    case 'accent': case 'cushion': return cloth('linen', ACCENTS[cfg.accent][1]);
    case 'sheet': return cloth('linen', '#ece7dd');
    case 'wood': case 'wood2': case 'body':
      if (o.map && role !== 'body') return dress(P({ ...o, roughness: 1, metalness: 0 }), { mode: 1, wood: C(WOODS[cfg.wood][1]), mean: e.mean });
      return veneer(P({ ...o, map: await tex('wood_' + cfg.wood, true), roughnessMap: null, metalnessMap: null, roughness: .46, metalness: 0 }), role === 'body');
    case 'top':
      if (src.map && cfg.desk) return veneer(P({ ...o, map: await tex('wood_' + cfg.wood, true), roughnessMap: null, metalnessMap: null, roughness: .4, metalness: 0 }), true);
      return dress(P({ ...o, roughness: 1, metalness: 0 }), { mode: 3, wood: C(TOPS[cfg.top][1]).multiplyScalar(.8), mean: e.mean });
    case 'weave': { const [a, b] = await Promise.all([tex('weave', true), tex('weave_n')]); return veneer(P({ ...o, map: a, normalMap: b, color: C(WEAVES[cfg.weave][1]), roughness: .62 }), false, .42); }
    case 'cane': return veneer(P({ ...o, map: await tex('cane', true), roughness: .6 }), false, .11);
    case 'glass': return P({ color: '#dfe6e4', roughness: .05, transparent: true, opacity: .22, depthWrite: false });
    case 'brass': return P({ color: '#a97f42', metalness: 1, roughness: .32 });
    case 'dark': return P({ color: '#15120f', roughness: .85 });
    case 'metal': return P(o.map ? { ...o, metalness: 1, roughness: 1 } : { ...o, color: '#b58a5c', metalness: 1, roughness: .32 });
    case 'metal2': return P(o.map ? { ...o, metalness: 1, roughness: 1, color: '#cfcfcf' } : { ...o, color: '#171615', metalness: .4, roughness: .42 });
    default: return P({ ...o, roughness: 1, metalness: 0 });
  }
}
/* scanned veneer or weave repeated at true size */
function veneer(m, box, metres = 1.4) {
  m.userData.keepMap = true; m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V + '\nvarying vec2 vRaw;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=mat3(modelMatrix)*objectNormal; vRaw=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + V + '\nvarying vec2 vRaw; vec2 tileUv(){' + (box ? 'vec3 b=abs(normalize(vWN)); return (b.y>b.x&&b.y>b.z?vWP.xz:b.x>b.z?vWP.yz:vWP.yx)/' + metres.toFixed(3) + ';' : 'return vec2(vRaw.x,1.-vRaw.y)/' + metres.toFixed(3) + ';') + '}')
      .replace('#include <map_fragment>', 'vec2 tuv=tileUv(); diffuseColor*=texture2D(map,tuv);');
    if (!box) for (const k of ['normal_fragment_begin', 'normal_fragment_maps']) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, THREE.ShaderChunk[k].replace(/vNormalMapUv/g, 'tuv'));
  };
  m.customProgramCacheKey = () => 'veneer' + box + metres; return m;
}
