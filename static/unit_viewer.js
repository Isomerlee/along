// The unit in 3D on Use It Freely (11/30, 경석 "자유 사용 화면 배경에 하얀 바탕, 만지는 대로 제품이 360도 돌아가게, 토크는 그대로,
// 그것만 배경에 깔아"). Loaded by scenario.html as a module; draws while #side has .free and not .live.
// Model: media/unit_model.json + .bin (code/unit_model.py: 모델링모델 v3's outside parts, thinned). Colours and finishes as
// ordered, the same materials as the product films (05_graduation-show/video/along_light.html). three.js r160 is served from
// this laptop (vendor/three), so the tablet needs no internet for it.
// Touch: it turns only under the finger (경석 "회전은 시키지 마": no turning on its own, no drifting after the finger lets go),
// left-right all the way round, up-down tilts; it follows the finger smoothly. Each time the screen opens: the touch plate's
// three-quarter view again. Under it, always (경석 "가이드 돌려 보세요 이거 계속 뜨게"): "Drag to turn 360° / 끌어서 360° 돌려 보세요".
// 12/8 (경석 "아이콘을 손 모양으로, 360도 화살표 없애도, 제품을 살짝 더 아래로, 제품 내부 보기 기능 너무 안 무거우면"): a hand
// before the words (Lucide "pointer", ISC licence; no box, they are not a button), the ring with its arrows gone, the unit
// lower (TIP, DROP), and an Outside | Inside switch beside the words (segmented, like EN | KR): Inside clears the shell, pad,
// touch plate and hook to glass as in the product films' x-ray shot (along_light.html ?shot=xray, the same materials) and
// the parts inside show (media/unit_inside.*, code/unit_model.py --inside, 3.8 MB, loaded the first time it is chosen); the
// change is at once (a 0.8 s cross-dissolve the same day stuttered on the tablet). The words and the switch sit in their own row on #side (.u3row), over the layers.
// (The same night a version with 120 rendered stills was tried in its place, by a misreading: 99_archive/v3_along/tablet-free-turntable_1130/)
// Also sets the middle box between the top row and the title (--mid-top, --mid-h on #side): the unit sits in it, and the working
// prototype (.live) shows the unit's camera there (경석 "카메라가 찍고 있는 거를 중간 화면에", scenario.html .camview).
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/three/RoomEnvironment.js";

const MODEL_V = "1130d";          // bump when unit_model.* is rebuilt
const INSIDE_V = "1208a";         // bump when unit_inside.* is rebuilt
const FILL = 1.15;                // the unit's diagonal as a share of the room above the guide
const TIP = 44;                   // room at the bottom of the box for the guide's row (34 px pills at the very bottom; 62 with the ring, before 12/8)
const DROP = 20;                 // 12/8 (경석 "제품을 살짝 더 아래쪽으로"): the unit's middle this many px lower than the middle of that room
const K = 0.0085;                 // rad per pixel of finger travel
const EASE = 0.35;                // how fast the unit catches up with the finger (per animation frame)
// sharpness (11/30, 경석 "360도 모델 화질 더 높일 수 없어?"): drawn at STILL x the screen's own pixels when it stands still (once,
// when the finger stops), at MOVE x while it turns, so turning stays smooth on the tablet. Capped (the Galaxy Tab's screen is x2)
const STILL = 2, MOVE = 1, STILL_MAX = 3, MOVE_MAX = 2;
const START = { yaw: -0.75, pitch: 0.1 };   // the product films' three-quarter view, the touch plate toward the visitor
// checks: /scenario?step=8&unityaw=0.5 opens at that turn, &unitpitch= its tilt
const QS = new URLSearchParams(location.search);
if (QS.has("unityaw")) { START.yaw = +QS.get("unityaw"); START.pitch = +(QS.get("unitpitch") || START.pitch); }

const side = document.getElementById("side"), bg = side.querySelector(".bg");
const box = document.createElement("div");
box.className = "u3d";
box.innerHTML = `<canvas></canvas>`;
bg.insertBefore(box, bg.querySelector(".veil"));
const canvas = box.querySelector("canvas");
const HAND = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"
  stroke-linejoin="round" aria-hidden="true"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/>
  <path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/>
  <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>`;
// 12/8 (경석 "드래그 투 턴은 박스 굳이 넣지 말고, 클릭하는 게 아니니까", "씨 아웃사이드도 토글처럼"): the hint is plain words,
// Outside | Inside is a segmented switch like EN | KR in the top row (the dark thumb slides to the one shown)
const row = document.createElement("div");
row.className = "u3row";
row.innerHTML = `<div class="tip">${HAND}<span class="en">Drag to turn 360°</span><span class="ko">끌어서 360° 돌려 보세요</span></div>
  <div class="vseg" role="tablist"><span class="thumb"></span>
    <button type="button" role="tab" data-v="out"><span class="en">Outside</span><span class="ko">겉모습</span></button>
    <button type="button" role="tab" data-v="in"><span class="en">Inside</span><span class="ko">내부</span></button></div>`;
side.appendChild(row);
const vseg = row.querySelector(".vseg");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer), 0.04).texture;
[[2.4, 160, 220, 260], [2.6, -260, 120, -80], [1.6, 260, 40, -120]].forEach(([i, x, y, z]) => {
  const l = new THREE.DirectionalLight(0xffffff, i); l.position.set(x, y, z); scene.add(l); });
scene.add(new THREE.HemisphereLight(0xffffff, 0x5a5852, 0.25));
const camera = new THREE.PerspectiveCamera(18, 1, 5, 5000);

// ---- materials (as along_light.html) ----
const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.35 });
const matte = (c, r = 0.6) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, envMapIntensity: 0.3 });
function fresnelGlass(c, a0, a1, d, p = 1.0) {   // see-through in the middle, denser at the edges: the resin hook
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06,
                                             envMapIntensity: 1, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
      float fr = pow(1.0 - clamp(abs(dot(geometryNormal, geometryViewDir)), 0.0, 1.0), ${p.toFixed(3)});
      gl_FragColor = vec4(outgoingLight * (1.0 - ${d.toFixed(3)} * fr), mix(${a0.toFixed(3)}, ${a1.toFixed(3)}, fr));`);
  };
  return m;
}
const SURF = {
  gloss, matte: c => matte(c), soft: c => matte(c, 0.8),
  paint: c => Object.assign(matte(c, 0.8), { toneMapped: false }),
  metal: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 1, envMapIntensity: 0.9 }),
  chrome: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, metalness: 1, envMapIntensity: 1.3 }),
  lens: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.8, iridescenceIOR: 1.6, envMapIntensity: 1.2 }),
  resin: c => fresnelGlass(c, 0.1, 0.95, 0.85),
  // the parts inside (12/8, as along_light.html)
  satin: c => matte(c, 0.38),
  film: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.35 }),
};
// See Inside (12/8): these parts clear to glass, as in the product films' x-ray shot (along_light.html xray, the same values);
// the screw posts with the shell, the touch plate's flex almost clear, or it hides the inside
const GLASS = {
  shell: () => fresnelGlass("#FFFFFF", 0.04, 0.62, 0.55, 1.6), pad: () => fresnelGlass("#FFFFFF", 0.04, 0.6, 0.55, 1.6),
  touch_plate: () => fresnelGlass("#FFF4CF", 0.10, 0.7, 0.45, 1.6), hook_M: () => fresnelGlass("#E6ECEF", 0.04, 0.6, 0.6, 1.6),
  shell_bosses: () => fresnelGlass("#FFFFFF", 0.04, 0.62, 0.55, 1.6), touch_fpc: () => fresnelGlass("#FFFFFF", 0.0, 0.12, 0.3, 1.6),
};

// ---- the unit: yaw (round the upright axis) inside pitch (tilt toward the viewer) ----
const pitchG = new THREE.Group(), yawG = new THREE.Group(), product = new THREE.Group();
scene.add(pitchG); pitchG.add(yawG); yawG.add(product);
product.rotation.set(0, 0, 0.05);
let size = 50, ready = false;
const outer = {};   // the outside parts by name (See Inside swaps some of their materials)
async function loadParts(name, v, into, made) {   // a model from code/unit_model.py: json (parts) + bin (vertices, then indices)
  const [info, buf] = await Promise.all([
    fetch(`static/media/${name}.json?v=${v}`).then(r => r.json()),
    fetch(`static/media/${name}.bin?v=${v}`).then(r => r.arrayBuffer())]);
  const nv = info.parts.reduce((a, p) => a + p.v[1], 0), ib = nv * 12;
  for (const p of info.parts) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(buf, p.v[0] * 12, p.v[1] * 3), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, ib + p.i[0] * 4, p.i[1]), 1));   // each part's indices count from its own first vertex
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, made(p));
    if (p.kind === "resin" || m.material.transparent) m.renderOrder = 1;   // the see-through ones after the solid body
    m.userData = { name: p.name, base: m.material };
    into.add(m);
  }
  return info;
}
loadParts("unit_model", MODEL_V, product, p => (SURF[p.kind] || SURF.matte)(p.colour)).then(info => {
  product.children.forEach(m => { outer[m.userData.name] = m; });
  size = info.size; ready = true; dirty = true; kick();
});

// ---- Outside | Inside (12/8) ----
// inside: what is drawn; want: what the switch shows (it moves at the tap, the picture follows)
// The change is at once (12/8, 경석 "태블릿에서는 부드럽게 전환이 안 됨, 덜 무겁게, 부드러운 애니메이션 없애"): the 0.8 s
// cross-dissolve (a copy of the picture fading out over the new one) stuttered on the Galaxy Tab and is gone
let inside = false, want = false, insideG = null, busy = false, glass = null;
const frames = n => new Promise(r => { const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); });
function viewState() {
  vseg.classList.toggle("in", want);
  vseg.classList.toggle("loading", want && !insideG);   // the first time, while the parts inside come in
  vseg.querySelectorAll("button").forEach(b => { const on = (b.dataset.v === "in") === want; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
}
function applyInside(on) {   // the materials and the inside parts, at once
  inside = on;
  if (on && !glass) glass = Object.fromEntries(Object.entries(GLASS).map(([k, f]) => [k, f()]));
  for (const [n, m] of Object.entries(outer)) { m.material = on && glass[n] ? glass[n] : m.userData.base; m.renderOrder = m.material.transparent ? 1 : 0; }
  if (insideG) insideG.visible = on;
  dirty = true;
}
async function setInside(on) {
  if (!ready) return;
  want = on; viewState();
  if (busy) return;   // the change under way picks up `want` when it ends
  busy = true;
  try {
    while (want !== inside) {
      const to = want;
      if (to && !insideG) {
        const g = new THREE.Group();
        await loadParts("unit_inside", INSIDE_V, g, p => GLASS[p.name] ? GLASS[p.name]() : (SURF[p.kind] || SURF.matte)(p.colour));
        g.visible = false; product.add(g); insideG = g; viewState();
        continue;
      }
      applyInside(to); kick();   // drawn on the next frame
      await frames(2);
    }
  } catch (e) { console.warn("Inside", e); want = inside; viewState(); }
  busy = false; kick();
}
vseg.addEventListener("click", e => { const b = e.target.closest("button"); if (b) setInside(b.dataset.v === "in"); });
viewState();

// ---- the middle box: under the top row, over the title ----
// measured from the layout, not the screen: the words rise into place when a screen opens (a moving transform)
const absTop = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
function layout() {
  const top = side.querySelector(".top"), title = side.querySelector("#cardin .title");
  if (!side.offsetHeight || !top || !title) return;
  const s0 = absTop(side), t = absTop(top) - s0 + top.offsetHeight + 10, b = absTop(title) - s0 - 30;
  side.style.setProperty("--mid-top", Math.round(t) + "px");
  side.style.setProperty("--mid-h", Math.max(120, Math.round(b - t)) + "px");
}

// ---- size and framing ----
let W = 0, H = 0, ratio = 0;
function fit(moving) {
  const r = canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  const pr = moving ? Math.min(MOVE_MAX, d * MOVE) : Math.min(STILL_MAX, d * STILL);
  if (!r.width || !r.height || (r.width === W && r.height === H && pr === ratio)) return;
  W = r.width; H = r.height; ratio = pr;
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.setViewOffset(W, H, 0, TIP / 2 - DROP, W, H);   // the unit's middle in the room above the guide, DROP lower (12/8)
  dirty = true;
}
function aim() {
  const d = size / (FILL * ((H - TIP) / H) * 2 * Math.tan(camera.fov * Math.PI / 360));
  camera.position.set(0, 0.12, 1).normalize().multiplyScalar(d); camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}

// ---- touch: it turns only under the finger ----
let yaw = START.yaw, pitch = START.pitch, tYaw = yaw, tPitch = pitch, drag = null, dirty = true;
const on = () => side.classList.contains("free") && !side.classList.contains("live") && !side.classList.contains("chat");  // 12/6: not in the talk chapter (the chat scrolls)
side.addEventListener("pointerdown", e => {
  if (!on() || e.target.closest("button, a, input, .top, .hs, .answer, .seg")) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  try { side.setPointerCapture(e.pointerId); } catch (err) {}
  kick();
});
side.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  tYaw += (e.clientX - drag.x) * K; tPitch = Math.max(-1.2, Math.min(1.2, tPitch + (e.clientY - drag.y) * K));
  drag.x = e.clientX; drag.y = e.clientY; drag.moved = true;
  kick();
});
const end = e => { if (drag && e.pointerId === drag.id) drag = null; };
side.addEventListener("pointerup", end); side.addEventListener("pointercancel", end);

// ---- drawing: only when something changed, only while Use It Freely shows ----
let running = false;
function kick() { if (!running && on()) { running = true; requestAnimationFrame(frame); } }
function frame() {
  if (!on()) { running = false; return; }
  const dy = tYaw - yaw, dp = tPitch - pitch;
  if (Math.abs(dy) > 1e-4 || Math.abs(dp) > 1e-4) { yaw += dy * EASE; pitch += dp * EASE; dirty = true; }
  else { yaw = tYaw; pitch = tPitch; }
  fit(!!(drag && drag.moved) || yaw !== tYaw || pitch !== tPitch);   // the sharp drawing once it stands still
  if (ready && dirty) { yawG.rotation.y = yaw; pitchG.rotation.x = pitch; aim(); renderer.render(scene, camera); dirty = false; }
  if (drag || yaw !== tYaw || pitch !== tPitch || !ready) requestAnimationFrame(frame); else running = false;
}

// ---- each time Use It Freely opens: the three-quarter view again ----
let wasOn = false;
new MutationObserver(() => {
  layout();
  const now = on();
  if (now && !wasOn) { yaw = tYaw = START.yaw; pitch = tPitch = START.pitch; W = H = 0; dirty = true; want = false; if (inside) applyInside(false); viewState(); }  // 12/8: the outside again
  wasOn = now; kick();
}).observe(side, { attributes: true, attributeFilter: ["class"] });
new MutationObserver(() => { layout(); W = H = 0; kick(); }).observe(document.getElementById("cardin"), { childList: true });   // the words drawn again (language, live)
new ResizeObserver(() => { layout(); W = H = 0; kick(); }).observe(side);
document.fonts && document.fonts.ready.then(() => { layout(); W = H = 0; kick(); });
layout(); kick();
