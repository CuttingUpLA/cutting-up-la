// Decal studio: stickers and graphics projected onto any part of the body, windows included.
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { cellUV, LIVERIES, STICKERS } from './cosmetics.js';
import { save } from './save.js';
import { lerp } from './mesh.js';

export const MAX_DECALS = 12;
const ITEM = (kind, id) => (kind === 'livery' ? LIVERIES : STICKERS).find(o => o.id === id);
export const decalsOf = id => ((save.style[id] ??= { own: [] }).decals ??= []);
const _o = new THREE.Object3D(), _p = new THREE.Vector3(), _n = new THREE.Vector3();

/** Project one decal onto the body mesh it was placed on. Everything is in the body's own space. */
export function buildDecal(model, d) {
  const target = model.body.children.find(m => m.isMesh && m.name === d.on && !m.userData.decal), item = ITEM(d.kind, d.id); if (!target || !item) return null;
  const tmp = new THREE.Mesh(target.geometry); tmp.updateMatrixWorld(true);
  _p.fromArray(d.p); _n.fromArray(d.n).normalize(); _o.position.copy(_p); _o.lookAt(_p.clone().add(_n)); _o.rotateZ(d.rot || 0);
  const L = d.kind === 'livery', g = new DecalGeometry(tmp, _p, _o.rotation.clone(), new THREE.Vector3(L ? d.size * 4 : d.size, d.size, Math.max(.12, d.size * .6)));
  if (!g.attributes.position.count) return null;
  const uv = cellUV(d.kind, item.i), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, lerp(uv[0], uv[2], U.getX(i)), lerp(uv[1], uv[3], U.getY(i)));
  const m = new THREE.Mesh(g, model.mats[L ? 'livery' : 'sticker']); m.userData.decal = d; m.renderOrder = 4; m.frustumCulled = false; return m;
}
export function applyDecals(model, list) {
  const key = JSON.stringify(list); if (model.root.userData.decalKey === key) return; model.root.userData.decalKey = key;
  for (const m of model.body.children.filter(c => c.userData.decal)) { model.body.remove(m); m.geometry.dispose(); }
  for (const d of list) { const m = buildDecal(model, d); if (m) model.body.add(m); }
}

export class Studio {
  constructor(r, getModel) { this.r = r; this.model = getModel; this.ray = new THREE.Raycaster(); this.active = false; this.sel = -1; this.pick = null; this.dragging = false; this.onChange = null; }
  ndc(e) { const b = this.r.gl.domElement.getBoundingClientRect(); return new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); }
  cast(e, decals) {
    const m = this.model(); m.root.updateMatrixWorld(true); this.ray.setFromCamera(this.ndc(e), this.r.camera);
    const list = m.body.children.filter(c => c.isMesh && (decals ? c.userData.decal : !c.userData.decal && c.visible)); return this.ray.intersectObjects(list, false)[0];
  }
  place(hit, d) { const body = this.model().body, n = hit.face.normal.clone(); d.on = hit.object.name; d.p = body.worldToLocal(hit.point.clone()).toArray().map(v => +v.toFixed(4)); d.n = n.toArray().map(v => +v.toFixed(4)); }
  /** Returns true when the studio used the press, so the camera doesn't orbit. */
  down(e, carId) {
    if (!this.active) return false; const list = decalsOf(carId);
    if (this.pick && list.length < MAX_DECALS) { const h = this.cast(e); if (!h) return false; const d = { kind: this.pick.kind, id: this.pick.id, rot: 0, size: this.pick.kind === 'livery' ? .32 : .3 }; this.place(h, d); list.push(d); this.sel = list.length - 1; this.pick = null; this.dragging = true; this.carId = carId; this.onChange?.(); return true; }
    const hd = this.cast(e, true); if (hd) { this.sel = list.indexOf(hd.object.userData.decal); this.dragging = this.sel >= 0; this.carId = carId; this.onChange?.(); return true; }
    return false;
  }
  move(e) { if (!this.dragging) return; const list = decalsOf(this.carId), d = list[this.sel]; if (!d) return; const h = this.cast(e); if (!h) return; this.place(h, d); this.onChange?.(true); }
  up() { if (this.dragging) { this.dragging = false; this.onChange?.(); } }
}
