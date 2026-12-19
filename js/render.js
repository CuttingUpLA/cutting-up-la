// Rendering: road-bend shader hook, wet-road reflections, bloom and the final film-grade pass.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { damp } from './mesh.js';

// The game logic treats the freeway as perfectly straight. Curves and hills are added here, in the vertex
// shader, as a parabola that grows with distance ahead. x = sideways bend, y = vertical bend.
export const bend = { value: new THREE.Vector4(0, 0, 0, 1) };
const noBend = { value: new THREE.Vector4(0, 0, 0, 0) };

THREE.ShaderChunk.common += '\nuniform vec4 uBend;\n';
THREE.ShaderChunk.project_vertex = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
float bendD = uBend.z - mvPosition.z;
float bendQ = bendD * bendD * uBend.w;
mvPosition.x += uBend.x * bendQ;
mvPosition.y += uBend.y * bendQ;
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;
export function bendShader(shader) { shader.uniforms.uBend = bend; }
THREE.Material.prototype.onBeforeCompile = bendShader;
/** For the sky: never bent. */
export function unbent(mat) { mat.onBeforeCompile = s => { s.uniforms.uBend = noBend; }; return mat; }
/** Additive glow that fades to nothing in fog instead of picking up the fog colour. */
export function additive(opts) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...opts });
  m.onBeforeCompile = s => {
    bendShader(s);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float ff = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
        gl_FragColor.rgb *= 1.0 - ff;
      #endif`);
  };
  return m;
}

export const wet = { tRefl: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uS: { value: 0 }, uWet: { value: 1 }, uOn: { value: 1 } };

/** Asphalt/concrete that mirrors the scene with a blurry, rain-slick streak. */
export function wetMaterial(map, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .62, metalness: 0, envMapIntensity: .25, color: o.color ?? 0xffffff });
  m.onBeforeCompile = s => {
    bendShader(s); Object.assign(s.uniforms, wet);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRd = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vRd; uniform sampler2D tRefl; uniform vec2 uRes; uniform float uS, uWet, uOn;
      float h21(vec2 p){ p = fract(p*vec2(123.34,345.45)); p += dot(p,p+34.345); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
      float gWet;`)
      .replace('#include <roughnessmap_fragment>', `
      vec2 wp = vec2(vRd.x, vRd.y - uS);
      float n1 = vn(wp*vec2(.55,.13)) * .65 + vn(wp*vec2(1.9,.6)) * .35;
      gWet = smoothstep(.36,.68,n1) * uWet;
      float roughnessFactor = mix(.72, .2, gWet);
      diffuseColor.rgb *= mix(1., .5, gWet);`)
      .replace('#include <opaque_fragment>', `
      if (uOn > .5) {
        vec2 suv = gl_FragCoord.xy / uRes;
        vec3 V = normalize(vViewPosition);
        float fres = .05 + .95 * pow(1. - clamp(dot(normal, V), 0., 1.), 3.2);
        float fine = vn(wp*vec2(9.,5.)) - .5;
        float dist = length(vViewPosition);
        vec2 jit = vec2(fine * .012, (vn(wp*vec2(5.,2.)) - .5) * .03) * mix(1.8, .45, gWet) * (6. / (6. + dist * .25));
        float spread = mix(.075, .012, gWet) * (9. / (9. + dist * .35));
        float rnd = h21(gl_FragCoord.xy + fract(uS)) ;
        vec3 acc = vec3(0.); float ws = 0.;
        for (int i = 0; i < 9; i++) {
          float t = (float(i) + rnd - 4.5) / 4.5; float w = 1. - abs(t) * .75;
          vec3 rs = texture2D(tRefl, suv + jit + vec2(0., t * spread)).rgb; if (isnan(rs.r + rs.g + rs.b) || isinf(rs.r + rs.g + rs.b)) rs = vec3(0.); acc += clamp(rs, vec3(0.), vec3(7.)) * w; ws += w;
        }
        outgoingLight += acc / ws * fres * mix(.42, 1., gWet) * ${(o.gain ?? 1).toFixed(2)};
      }
      #include <opaque_fragment>`);
  };
  return m;
}

const Grade = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uSpeed: { value: 0 }, uDeath: { value: 0 }, uFlash: { value: 0 }, uWarp: { value: 0 }, uMenu: { value: 0 }, uAspect: { value: 1.7 }, uVig: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT,uSpeed,uDeath,uFlash,uAspect,uVig,uWarp,uMenu;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv - vec2(.5,.52); float r = length(c*vec2(uAspect*.62,1.));
      vec3 col = vec3(0.); float amt = uSpeed * smoothstep(.22,.85,r) * .085 + uDeath * .012;
      if (amt > .0015) { float j = h(gl_FragCoord.xy + uT); for (int i=0;i<7;i++){ float t=(float(i)+j)/7.; col += texture2D(tDiffuse, vUv - c*amt*t).rgb; } col /= 7.; }
      else col = texture2D(tDiffuse, vUv).rgb;
      if (uMenu > .01) { vec3 b = col; float rad = .012 * uMenu; for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 o = vec2(cos(a) / uAspect, sin(a)); b += texture2D(tDiffuse, vUv + o * rad).rgb + texture2D(tDiffuse, vUv + o * rad * .5).rgb; } col = mix(col, b / 25., uMenu); }
      float ca = (.0009 + uSpeed*.0022 + uDeath*.003) * r;
      col.r = mix(col.r, texture2D(tDiffuse, vUv + c*ca*2.).r, .75); col.b = mix(col.b, texture2D(tDiffuse, vUv - c*ca*2.).b, .75);
      float l = dot(col, vec3(.3,.59,.11));
      col = mix(col, mix(vec3(.02,.035,.045), vec3(1.04,.97,.86), smoothstep(0.,1.,l)), .10);      // cool shadows, warm highlights
      col = mix(col, min(vec3(l), vec3(.62))*vec3(.92,.64,.58), uDeath*.8);
      col *= 1. - smoothstep(.38,1.05,r) * (.62 + uDeath*.3) * uVig;
      col += (h(gl_FragCoord.xy*.71 + uT*61.) - .5) * (.028 + uDeath*.03);
      float wl = dot(col, vec3(.3,.59,.11)); col = mix(col, vec3(wl)*vec3(.55,.85,1.25) + col*vec3(.1,.25,.45), uWarp*.7); col *= 1. - smoothstep(.3,.95,r) * uWarp * .55;
      col = mix(col, vec3(dot(col, vec3(.3,.59,.11))) * .55, uMenu * .55);
      col += uFlash * vec3(1.,.82,.6);
      gl_FragColor = vec4(col,1.);
    }`,
};

export const QUALITY = {
  low: { ratio: .75, refl: 0, bloom: .5, samples: 0, label: 'Low' },
  medium: { ratio: 1, refl: .35, bloom: .6, samples: 0, label: 'Medium' },
  high: { ratio: 1.25, refl: .5, bloom: .6, samples: 4, label: 'High' },
  ultra: { ratio: 2, refl: .75, bloom: .6, samples: 4, label: 'Ultra' },
};

export class Renderer {
  constructor(canvas) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = 1.12;
    this.gl.info.autoReset = false;
    this.scene = new THREE.Scene(); this.world = new THREE.Group(); this.scene.add(this.world);
    this.camera = new THREE.PerspectiveCamera(62, 1, .12, 1400);
    this.scene.fog = new THREE.FogExp2(0x1b120b, .006);
    this.refl = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    wet.tRefl.value = this.refl.texture;
    this.noReflect = []; // things lying on the ground that must not appear in the mirror image
    this.scale = 1; this.slow = 0; this.fast = 0;
    this.setQuality('high');
  }
  setQuality(name) {
    this.q = QUALITY[name] || QUALITY.high; this.scale = 1; wet.uOn.value = this.q.refl ? 1 : 0;
    if (this.composer) { this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose(); this.bloom.dispose(); }
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.q.samples });
    this.composer = new EffectComposer(this.gl, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // safety net: a single broken pixel would otherwise be smeared into a black block by the bloom
    this.composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform sampler2D tDiffuse; void main(){ vec4 c = texture2D(tDiffuse, vUv); bvec3 bad = bvec3(isnan(c.r) || isinf(c.r), isnan(c.g) || isinf(c.g), isnan(c.b) || isinf(c.b)); c.rgb = any(bad) ? vec3(0.) : min(max(c.rgb, vec3(0.)), vec3(300.)); gl_FragColor = vec4(c.rgb, 1.); }' }));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.q.bloom, .55, .82); this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade);
    this.resize();
  }
  resize() {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); this.sized = [innerWidth, innerHeight]; const pr = Math.max(.4, Math.min(devicePixelRatio || 1, this.q.ratio) * this.scale);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.gl.setPixelRatio(pr); this.gl.setSize(w, h, false);
    this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    const W = Math.floor(w * pr), H = Math.floor(h * pr); wet.uRes.value.set(W, H);
    this.refl.setSize(Math.max(2, Math.floor(W * this.q.refl)), Math.max(2, Math.floor(H * this.q.refl)));
    this.grade.uniforms.uAspect.value = w / h;
  }
  /** Drops or restores internal resolution to hold the frame rate. */
  adapt(dt) {
    this.age = (this.age || 0) + dt; if (this.age < 6 || dt > .25) return; // ignore loading hitches and the first seconds after startup
    if (dt > 1 / 42) { this.slow += dt; this.fast = 0; } else { this.slow = Math.max(0, this.slow - dt * .5); if (dt < 1 / 57) this.fast += dt; }
    if (this.slow > 1.4 && this.scale > .5) { this.scale = Math.max(.5, this.scale - .12); this.slow = 0; this.fast = -20; this.resize(); }
    else if (this.fast > 12 && this.scale < 1) { this.scale = Math.min(1, this.scale + .08); this.fast = 0; this.resize(); }
  }
  render(dt, fx) {
    const g = this.grade.uniforms; this.gl.info.reset();
    g.uT.value = (g.uT.value + dt) % 10;
    g.uSpeed.value = damp(g.uSpeed.value, fx.speed, 6, dt); g.uDeath.value = fx.death; g.uFlash.value = fx.flash; g.uWarp.value = damp(g.uWarp.value, fx.warp || 0, 7, dt || .016); g.uMenu.value = damp(g.uMenu.value, fx.menu || 0, 14, dt || .016); g.uVig.value = fx.vignette ?? 1;
    if (this.q.refl) {
      for (const o of this.noReflect) { o.userData.vis = o.visible; o.visible = false; }
      this.world.scale.y = -1; this.world.updateMatrixWorld(true);
      this.gl.setRenderTarget(this.refl); this.gl.render(this.scene, this.camera); this.gl.setRenderTarget(null);
      this.world.scale.y = 1; this.world.updateMatrixWorld(true);
      for (const o of this.noReflect) o.visible = o.userData.vis;
    }
    this.composer.render(dt);
  }
}

/** Night-time environment map: bands of lamps overhead so reflections roll across the paint as you drive. */
export function nightEnvironment(gl) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0a0c);
  const add = (w, h, d, x, y, z, c, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(7, .7, .1, 0, Math.cos(a) * 10, Math.sin(a) * 10, 0xffa04a, 9); }
  for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; add(2.2, 1.1, .1, sd * 9, Math.cos(a) * 5, Math.sin(a) * 5, i % 2 ? 0xff7a30 : 0x3f8fc0, 2.6); }
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
