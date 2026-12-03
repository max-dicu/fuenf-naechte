'use strict';
// 5 NÄCHTE MIT RUSLAN – Welt: extrem lange Garage, riesiger Keller, geheimer Keller, Dachboden. Einheiten = Meter.
(function () {
  const T = THREE;
  const GW = 22; // Breite der Garage
  const W = window.W = { boxes: [], items: [], hides: [], creaks: [], lamps: [], nodes: [], nodesB: [], doors: {}, deco: [] };
  let seed = 4711; const rr = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const R = (a, b) => a + rr() * (b - a);
  W.rnd = R;
  // ---------- Texturen (prozedural, dreckig, alt) ----------
  function tex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.encoding = T.sRGBEncoding; if (rep) t.repeat.set(rep[0], rep[1]); return t; }
  const grime = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } };
  const blot = (g, x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const TX = W.TX = {
    concrete: tex(256, 256, (g) => { g.fillStyle = '#6f6c66'; g.fillRect(0, 0, 256, 256); grime(g, 256, 256, 9000, .12); for (let i = 0; i < 10; i++) blot(g, Math.random() * 256, Math.random() * 256, 20 + Math.random() * 50, 'rgba(30,25,18,.35)'); g.strokeStyle = 'rgba(20,20,20,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (Math.random() - .5) * 30; y += (Math.random() - .5) * 30; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256); }),
    brick: tex(256, 256, (g) => { g.fillStyle = '#4a4540'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { const o = r % 2 ? 16 : 0; g.fillStyle = `hsl(${12 + Math.random() * 10},${18 + Math.random() * 14}%,${26 + Math.random() * 12}%)`; g.fillRect(c * 32 + o + 1, r * 16 + 1, 30, 14); } grime(g, 256, 256, 6000, .15); for (let i = 0; i < 8; i++) blot(g, Math.random() * 256, Math.random() * 256, 30 + Math.random() * 40, 'rgba(10,8,5,.4)'); }),
    metal: tex(128, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#7a7e82'); gr.addColorStop(1, '#4a4e52'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, 128, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + 2, 128, 1); } grime(g, 128, 128, 2500, .15); for (let i = 0; i < 5; i++) blot(g, Math.random() * 128, Math.random() * 128, 18, 'rgba(110,50,10,.45)'); }),
    wood: tex(128, 128, (g) => { g.fillStyle = '#5a4128'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(25,15,5,.4)'; for (let i = 0; i < 40; i++) { g.beginPath(); const y = Math.random() * 128; g.moveTo(0, y); g.bezierCurveTo(40, y + 5, 80, y - 5, 128, y); g.stroke(); } grime(g, 128, 128, 1500, .15); }),
    plank: tex(128, 128, (g) => { g.fillStyle = '#4a3622'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(28,${30 + Math.random() * 10}%,${18 + Math.random() * 8}%)`; g.fillRect(0, i * 32 + 1, 128, 30); } grime(g, 128, 128, 2000, .2); }),
    blood: tex(128, 128, (g) => { for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${60 + Math.random() * 40 | 0},0,0,${.5 + Math.random() * .4})`; g.beginPath(); g.ellipse(64 + (Math.random() - .5) * 60, 64 + (Math.random() - .5) * 60, 4 + Math.random() * 22, 3 + Math.random() * 16, Math.random() * 3, 0, 7); g.fill(); } for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(70,0,0,.7)'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 10 + Math.random() * 30); } }),
    oil: tex(64, 64, (g) => { blot(g, 32, 32, 30, 'rgba(10,10,12,.8)'); }),
    solar: tex(64, 64, (g) => { g.fillStyle = '#0c1a3a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7a8ab0'; g.lineWidth = 1; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, 0, 64, 8); }),
    web: tex(128, 128, (g) => { g.strokeStyle = 'rgba(230,230,230,.55)'; g.lineWidth = 1; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 70, 64 + Math.sin(a) * 70); g.stroke(); } for (let r = 8; r < 64; r += 8) { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; const rr2 = r + Math.sin(i * 3) * 2; if (i) g.lineTo(64 + Math.cos(a) * rr2, 64 + Math.sin(a) * rr2); else g.moveTo(64 + Math.cos(a) * rr2, 64 + Math.sin(a) * rr2); } g.stroke(); } })
  };
  const STD = {}; function M(key, color, rx, ry, extra) { const k = key + color + rx + ry; if (STD[k]) return STD[k]; let map = null; if (key) { map = TX[key].clone(); map.needsUpdate = true; map.repeat.set(rx || 1, ry || 1); } const m = new T.MeshStandardMaterial(Object.assign({ color: color === undefined ? 0xffffff : color, map, roughness: .85, metalness: 0 }, extra || {})); return (STD[k] = m); }
  W.M = M;
  let scene = null; const geoU = new T.BoxGeometry(1, 1, 1);
  function boxGeo(w, h, d, s) { const g = new T.BoxGeometry(w, h, d); const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s); } return g; }
  function mesh(x0, y0, z0, x1, y1, z1, m, s, par) { const w = x1 - x0, h = y1 - y0, d = z1 - z0; const o = s ? new T.Mesh(boxGeo(w, h, d, s), m) : new T.Mesh(geoU, m); if (!s) o.scale.set(w, h, d); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; (par || scene).add(o); return o; }
  function B(x0, y0, z0, x1, y1, z1, m, s, o) { o = o || {}; const me = m ? mesh(x0, y0, z0, x1, y1, z1, m, s) : null; const b = { x0, y0, z0, x1, y1, z1, mesh: me, tag: o.tag || '', area: o.area || '' }; if (!o.nocol) W.boxes.push(b); return b; }
  W.B = B; W.mesh = mesh;
  function decal(x, y, z, sx, sz, key, rot) { const m = new T.Mesh(new T.PlaneGeometry(sx, sz), new T.MeshStandardMaterial({ map: TX[key], transparent: true, depthWrite: false, roughness: .3, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.rotation.z = rot || 0; m.position.set(x, y + .01, z); scene.add(m); return m; }
  function cyl(x, y, z, r, h, m, seg) { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg || 16), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }
  // Leuchtstoffröhre (mit Solarstrom) – Ruslan kann den Strom abschalten
  function lamp(x, y, z, area) { const tube = new T.Mesh(new T.BoxGeometry(.12, .06, 1.4), new T.MeshStandardMaterial({ color: 0xe8f0ff, emissive: 0xd8e8ff, emissiveIntensity: 1.2 })); tube.position.set(x, y, z); scene.add(tube); const l = new T.PointLight(0xdfe8ff, 0, 16, 1.6); l.position.set(x, y - .3, z); scene.add(l); W.lamps.push({ tube, l, area, base: area === 'keller' ? .55 : 1.1, flick: rr() * 10 }); }
  W.GW = GW; W.AREAS = { garage: { x0: 0, x1: GW, z0: 0, z1: 110, y: 0 }, keller: { x0: -8, x1: 22, z0: 26, z1: 104, y: -4 }, tief: { x0: -16, x1: -8, z0: 36, z1: 50, y: -8 }, dach: { x0: 0, x1: GW, z0: 60, z1: 108, y: 4.3 } };
  W.areaAt = (x, y, z) => { if (y < -6) return 'tief'; if (y < -1.5) return 'keller'; if (y > 3.5) return 'dach'; return 'garage'; };

  // Knarrende Stellen (ab Normal), nur Garage und Dachboden
  W.makeCreaks = function (diff) { W.creaks.length = 0; const n = [0, 8, 16, 24][diff] || 0; for (let i = 0; i < n; i++) { const att = Math.random() < .3; W.creaks.push({ x: 1 + Math.random() * (GW - 2), y: att ? 4.5 : 0, z: att ? 62 + Math.random() * 46 : 4 + Math.random() * 102, r: .6 + Math.random() * .5 }); } };
  W.build = function (sc, diff) {
    scene = sc;
    const conc = M('concrete', 0xb8b4aa, 1, 1), brick = M('brick', 0xffffff, 1, 1), metal = M('metal', 0xffffff, 1, 1, { metalness: .5, roughness: .55 }), wood = M('wood', 0xffffff), plank = M('plank', 0xffffff);
    const S = 3; // Texturgröße in Metern
    // ===== GARAGE (14 × 110 m, 4,2 m hoch) =====
    const GH = 4.2;
    // Boden mit Loch für die Kellertreppe (x 0.3–2.3, z 28–36)
    mesh(2.3, -.25, 0, GW, 0, 110, conc, 4, null); mesh(0, -.25, 0, 2.3, 0, 28, conc, 4, null); mesh(0, -.25, 36, 2.3, 0, 110, conc, 4, null); mesh(0, -.25, 28, .3, 0, 36, conc, 4, null);
    // Warnstreifen ums Kellerloch + Licht über der Treppe
    { const ys = M('', 0xd8b020, 1, 1, { roughness: .6 }), bk = M('', 0x151515); for (let i = 0; i < 8; i++) { mesh(2.3, .001, 28 + i, 2.42, .012, 28.5 + i, ys); mesh(2.3, .001, 28.5 + i, 2.42, .012, 29 + i, bk); } mesh(.3, .001, 27.88, 2.42, .012, 28, ys); { const bl = new T.Mesh(new T.SphereGeometry(.07, 10, 8), new T.MeshBasicMaterial({ color: 0xffe0a0 })); bl.position.set(.38, -1.0, 32.5); scene.add(bl); const pl = new T.PointLight(0xffd8a0, .9, 8, 2); pl.position.set(.6, -1.0, 32.5); scene.add(pl); } }
    B(2.3, -.25, 0, GW, 0, 110, null); B(0, -.25, 0, 2.3, 0, 28, null); B(0, -.25, 36, 2.3, 0, 110, null);
    { const holeCover = mesh(.3, -.24, 28, 2.3, .002, 36, new T.MeshBasicMaterial({ color: 0x000000 })); holeCover.visible = false; }
    // Wände
    B(-.3, 0, -.3, 0, GH, 110.3, brick, S); B(0, 0, -.3, GW, GH, 0, brick, S);
    // Ende mit Ausgangstür (x 6.2–7.6)
    B(0, 0, 110, 10.3, GH, 110.3, brick, S); B(11.7, 0, 110, GW, GH, 110.3, brick, S); B(10.3, 2.2, 110, 11.7, GH, 110.3, brick, S);
    const door = mesh(10.3, 0, 110.02, 11.7, 2.2, 110.12, M('wood', 0x6a5a4a)); W.doors.main = { x: 11, y: 1, z: 109.4, mesh: door, locks: 0, open: false, name: 'Ausgangstür' };
    // Lange Wand mit 3 Garagentoren (x = 14)
    let z = 0; for (const [a, b2] of [[18, 26], [48, 56], [78, 86]]) { B(GW, 0, z, GW + .3, GH, a, brick, S); B(GW, 3.4, a, GW + .3, GH, b2, brick, S); const gd = mesh(GW - .05, 0, a, GW + .05, 3.4, b2, metal, 1); gd.userData.garage = true; B(GW - .1, 0, a, GW + .3, 3.4, b2, null); z = b2; } B(GW, 0, z, GW + .3, GH, 110.3, brick, S);
    // kleine Tür im mittleren Tor (nur Deko innen, Ruslan hat abgeschlossen)
    mesh(GW - .12, 0, 51, GW - .05, 2, 52.2, M('metal', 0x5a5e62, 1, 1, { metalness: .5, roughness: .5 })); { const lk = mesh(GW - .18, 1, 51.1, GW - .12, 1.12, 51.25, M('', 0xc8a040, 1, 1, { metalness: .9, roughness: .3 })); void lk; }
    // Decke mit Loch für die Leiter (x 11.5–13.5, z 92–94)
    const ceilM = M('concrete', 0x8a8780, 1, 1); mesh(0, GH, 0, GW, GH + .3, 110, ceilM, 4).visible = true; B(0, GH, 0, GW, GH + .3, 60, null); B(0, GH, 60, 11.5, GH + .3, 110, null); B(13.5, GH, 60, GW, GH + .3, 110, null); B(11.5, GH, 60, 13.5, GH + .3, 92, null); B(11.5, GH, 94, 13.5, GH + .3, 110, null);
    // Leiter
    { const lg = new T.Group(); const lm = M('', 0x9a9ea2, 1, 1, { metalness: .7, roughness: .4 }); for (const s of [-1, 1]) { const r = new T.Mesh(new T.BoxGeometry(.06, 4.6, .06), lm); r.position.set(s * .25, 2.3, 0); lg.add(r); } for (let i = 0; i < 12; i++) { const st = new T.Mesh(new T.BoxGeometry(.5, .04, .05), lm); st.position.set(0, .3 + i * .36, 0); lg.add(st); } lg.position.set(12.5, 0, 93.6); lg.rotation.x = -.12; scene.add(lg); W.ladder = { x: 12.5, z: 93.3, y0: 0, y1: 4.3 }; }
    // Kellertreppe (steigt entlang +z ab)
    for (let i = 0; i < 16; i++) { const y = -(i + 1) * .25, zz = 28 + i * .5; B(.3, y - .25, zz, 2.3, y, zz + .5, conc, 2); }
    B(2.3, 0, 28, 2.45, 1, 36, M('', 0x5a5e62, 1, 1, { metalness: .6 }), 0); // Geländer
    B(.3, -4.25, 36, 2.3, -4, 38, conc, 2);
    // Garagenboden-Deko: Blut, Öl
    for (let i = 0; i < 22; i++) decal(R(1, GW - 1), 0, R(3, 108), R(.6, 2.2), R(.6, 2.2), rr() < .6 ? 'blood' : 'oil', R(0, 6));
    // Lampen Garage
    for (let zz = 8; zz < 110; zz += 16) { lamp(6, GH - .1, zz, 'garage'); lamp(16, GH - .1, zz + 8, 'garage'); }
    // ===== Einrichtung Garage =====
    // Beton-Kaminrohre (Verstecke) – gestapelt bis zur Decke
    const pipeM = M('concrete', 0xa8a49a, 1, 1);
    const stack = (x, zz, n, h) => { for (let i = 0; i < n; i++) for (let k = 0; k < h; k++) { const o = cyl(x + i * .85, k * 1.0, zz, .42, 1.0, pipeM, 18); o.rotation.y = rr(); } B(x - .42, 0, zz - .42, x + (n - 1) * .85 + .42, h, zz + .42, null, 0, { tag: 'pipes' }); W.hides.push({ x: x + (n - 1) * .425, z: zz, w: (n - 1) * .85 + 1.2 }); };
    void stack; W.hz = [];
    // Große Blöcke aus Paletten mit Beton-Kaminrohren – nur in den Ecken, mit schmalem Schlitz zur Wand (du passt durch, Ruslan ist zu breit)
    const palM = M('plank', 0x8a6a48, 1, 1), holeM = new T.MeshBasicMaterial({ color: 0x080706 });
    const palletBlock = (x0, z0, x1, z1, slits) => { const cols = [], st = .9; for (let x = x0 + .45; x <= x1 - .44; x += st) for (let zz = z0 + .45; zz <= z1 - .44; zz += st) cols.push([x, zz]);
      const L3 = 3, n = cols.length * L3; const pipes = new T.InstancedMesh(new T.CylinderGeometry(.42, .42, 1, 18), pipeM, n), pals = new T.InstancedMesh(new T.BoxGeometry(.86, .14, .86), palM, n), holes = new T.InstancedMesh(new T.CircleGeometry(.3, 14), holeM, cols.length);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), s1 = new T.Vector3(1, 1, 1); let i = 0, hI = 0; for (const [x, zz] of cols) { for (let k = 0; k < L3; k++) { const y = k * 1.16; m4.compose(new T.Vector3(x, y + .07, zz), q.setFromAxisAngle(new T.Vector3(0, 1, 0), rr() * .3), s1); pals.setMatrixAt(i, m4); m4.compose(new T.Vector3(x, y + .64, zz), q.setFromAxisAngle(new T.Vector3(0, 1, 0), rr() * 6), s1); pipes.setMatrixAt(i, m4); i++; } m4.compose(new T.Vector3(x, L3 * 1.16 + .005, zz), q.setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), s1); holes.setMatrixAt(hI++, m4); }
      pipes.castShadow = pipes.receiveShadow = pals.castShadow = true; scene.add(pipes); scene.add(pals); scene.add(holes);
      B(x0, 0, z0, x1, L3 * 1.16, z1, null, 0, { tag: 'pipes' }); for (const s of slits) W.hz.push(Object.assign({ y: 0, slit: true }, s)); };
    palletBlock(.78, 100.6, 7.6, 109.2, [{ x0: 0, z0: 100.6, x1: .78, z1: 110 }, { x0: 0, z0: 109.2, x1: 7.6, z1: 110 }]);
    palletBlock(15.2, .78, 21.22, 6.8, [{ x0: 15.2, z0: 0, x1: 22, z1: .78 }, { x0: 21.22, z0: 0, x1: 22, z1: 6.8 }]);
    // Fahrzeuge in zwei Ecken: großer Traktor und ein aufgebocktes Auto – drunter kriechen (Taste X) und verstecken
    // Rasenmäher-Traktor
    { const g = new T.Group(); const red = M('', 0xb82a20, 1, 1, { metalness: .4, roughness: .45 }), blk = M('', 0x161616, 1, 1); const b1 = new T.Mesh(new T.BoxGeometry(1.1, .5, 1.9), red); b1.position.y = .65; g.add(b1); const hood = new T.Mesh(new T.BoxGeometry(.9, .4, .8), red); hood.position.set(0, .95, .6); g.add(hood); const seat = new T.Mesh(new T.BoxGeometry(.5, .3, .45), blk); seat.position.set(0, 1.05, -.45); g.add(seat); const sw = new T.Mesh(new T.TorusGeometry(.18, .025, 6, 16), blk); sw.position.set(0, 1.35, .05); sw.rotation.x = -1; g.add(sw); for (const [x, zz, r] of [[-.6, .65, .28], [.6, .65, .28], [-.62, -.6, .38], [.62, -.6, .38]]) { const w = new T.Mesh(new T.CylinderGeometry(r, r, .22, 16), blk); w.rotation.z = Math.PI / 2; w.position.set(x, r, zz); g.add(w); } g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.visible = false; }
    // Autos
    const car = (x, zz, col, ry) => { const g = new T.Group(); const p = M('', col, 1, 1, { metalness: .6, roughness: .35 }), gl = new T.MeshStandardMaterial({ color: 0x0a1218, metalness: .9, roughness: .1 }), blk = M('', 0x111111); const b1 = new T.Mesh(new T.BoxGeometry(1.8, .7, 4.3), p); b1.position.y = .65; g.add(b1); const b2 = new T.Mesh(new T.BoxGeometry(1.6, .55, 2.2), gl); b2.position.set(0, 1.25, -.2); g.add(b2); for (const [sx, sz] of [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]]) { const w = new T.Mesh(new T.CylinderGeometry(.34, .34, .24, 18), blk); w.rotation.z = Math.PI / 2; w.position.set(sx * .88, .34, sz); g.add(w); } g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.position.set(x, 0, zz); g.rotation.y = ry; scene.add(g); B(x - 1.1, 0, zz - 2.3, x + 1.1, 1.6, zz + 2.3, null); };
    void car;
    { // Rasenmäher-Traktor (vorne links): grau-silber, ohne Dach, auf Holzklötzen aufgebockt – drunter kriechen
      const g = new T.Group(), sil = M('', 0xa8adb2, 1, 1, { metalness: .75, roughness: .32 }), dg = M('', 0x4a4e52, 1, 1, { metalness: .5, roughness: .5 }), blk = M('', 0x141414), rub = M('', 0x1c1c1c, 1, 1, { roughness: .9 }), wd = M('wood', 0x8a6a48), wht = new T.MeshStandardMaterial({ color: 0xf0f0e8, emissive: 0x30302a, roughness: .2 });
      const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      const bs = .62; // Unterkante Rahmen (auf Klötzen)
      add(new T.BoxGeometry(1.0, .12, 2.7), dg, 0, bs + .06, 0); // Rahmen
      add(new T.BoxGeometry(.96, .42, 1.1), sil, 0, bs + .33, .78); add(new T.BoxGeometry(.86, .1, 1.05), sil, 0, bs + .58, .76); // Motorhaube
      add(new T.BoxGeometry(.8, .3, .04), blk, 0, bs + .3, 1.34); for (const x of [-.28, .28]) add(new T.BoxGeometry(.16, .08, .03), wht, x, bs + .5, 1.35); // Kühlergrill + Scheinwerfer
      add(new T.BoxGeometry(1.25, .22, 1.0), sil, 0, bs + .38, -.72); for (const x of [-.6, .6]) add(new T.BoxGeometry(.32, .08, .95), sil, x, bs + .7, -.75); // Heck + Kotflügel
      add(new T.BoxGeometry(.52, .12, .46), blk, 0, bs + .58, -.55); add(new T.BoxGeometry(.52, .42, .1), blk, 0, bs + .8, -.8); // Sitz (kein Dach)
      { const col = add(new T.CylinderGeometry(.03, .03, .62, 8), blk, 0, bs + .7, .2); col.rotation.x = -.55; const sw = add(new T.TorusGeometry(.17, .025, 8, 20), blk, 0, bs + .98, .06); sw.rotation.x = -1.05; }
      add(new T.BoxGeometry(1.4, .1, .85), dg, 0, bs + .02, .05); // Mähwerk
      { const ex = add(new T.CylinderGeometry(.035, .035, .3, 8), dg, .32, bs + .75, .55); void ex; }
      for (const x of [-.74, .74]) { const w = add(new T.CylinderGeometry(.42, .42, .3, 22), rub, x, bs + .08, -.75); w.rotation.z = Math.PI / 2; const h = add(new T.CylinderGeometry(.2, .2, .31, 14), sil, x, bs + .08, -.75); h.rotation.z = Math.PI / 2; }
      for (const x of [-.6, .6]) { const w = add(new T.CylinderGeometry(.27, .27, .2, 18), rub, x, bs + .04, .9); w.rotation.z = Math.PI / 2; const h = add(new T.CylinderGeometry(.12, .12, .21, 12), sil, x, bs + .04, .9); h.rotation.z = Math.PI / 2; }
      for (const [x, zz] of [[-.42, -1.1], [.42, -1.1], [-.42, 1.1], [.42, 1.1]]) add(new T.BoxGeometry(.28, bs, .28), wd, x, bs / 2, zz); // Holzklötze
      g.position.set(2.4, 0, 3.6); scene.add(g);
      B(1.75, .62, 2.25, 3.05, 1.9, 4.95, null, 0, { tag: 'veh' }); for (const [x, zz] of [[1.98, 2.5], [2.82, 2.5], [1.98, 4.7], [2.82, 4.7]]) B(x - .14, 0, zz - .14, x + .14, .62, zz + .14, null, 0, { tag: 'veh' });
      W.hz.push({ x0: 1.8, z0: 2.3, x1: 3.0, z1: 4.9, y: 0, under: true }); }
    { // Aufgebocktes Auto (hinten rechts): ohne Räder auf Böcken – man kriecht drunter
      const g = new T.Group(), p = M('', 0x5a1a1a, 1, 1, { metalness: .55, roughness: .4 }), gl = new T.MeshStandardMaterial({ color: 0x0a1218, metalness: .9, roughness: .1 }), blk = M('', 0x111111), rs = M('metal', 0x8a5a3a, 1, 1, { metalness: .5, roughness: .7 });
      const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      add(new T.BoxGeometry(1.8, .62, 4.4), p, 0, .95, 0); add(new T.BoxGeometry(1.6, .55, 2.3), gl, 0, 1.53, -.2); add(new T.BoxGeometry(1.7, .06, 4.3), blk, 0, .63, 0);
      for (const [sx, sz] of [[-1, 1.4], [1, 1.4], [-1, -1.4], [1, -1.4]]) { add(new T.CylinderGeometry(.06, .2, .64, 4), rs, sx * .7, .32, sz); const wh = add(new T.CylinderGeometry(.34, .34, .24, 18), blk, sx * .9 + sx * .5, .34, sz * 1.1); wh.rotation.x = Math.PI / 2; wh.position.y = .12; }
      g.position.set(19.3, 0, 105.3); scene.add(g); B(18.4, .64, 103.1, 20.2, 1.85, 107.5, null, 0, { tag: 'veh' });
      W.hz.push({ x0: 18.55, z0: 103.3, x1: 20.05, z1: 107.3, y: 0, under: true }); }
    // Fahrräder und E-Roller (Deko, laden am Solarstrom)
    const bike = (x, zz, ry) => { const g = new T.Group(); const fm = M('', 0x2a6a9a, 1, 1, { metalness: .6, roughness: .4 }), blk = M('', 0x111111); for (const s of [-.5, .5]) { const w = new T.Mesh(new T.TorusGeometry(.33, .03, 8, 20), blk); w.position.set(0, .35, s); w.rotation.y = Math.PI / 2; g.add(w); } const bar = new T.Mesh(new T.BoxGeometry(.04, .04, 1), fm); bar.position.set(0, .6, 0); bar.rotation.x = .2; g.add(bar); const st = new T.Mesh(new T.BoxGeometry(.04, .5, .04), fm); st.position.set(0, .55, -.2); g.add(st); g.position.set(x, 0, zz); g.rotation.y = ry; scene.add(g); };
    for (let i = 0; i < 4; i++) bike(.6, 50 + i * .5, 0); for (let i = 0; i < 3; i++) { const g = new T.Group(); const d = new T.Mesh(new T.BoxGeometry(.18, .06, .9), M('', 0x222222)); d.position.y = .12; g.add(d); const s = new T.Mesh(new T.BoxGeometry(.04, 1, .04), M('', 0x555555, 1, 1, { metalness: .7 })); s.position.set(0, .6, .4); g.add(s); const led = new T.Mesh(new T.BoxGeometry(.05, .03, .02), new T.MeshBasicMaterial({ color: 0x30ff60 })); led.position.set(0, 1.05, .42); g.add(led); g.position.set(.6, 0, 58 + i * .8); scene.add(g); }
    // Solarpaneele (stehen an den Wänden, versorgen alles mit Strom) + Stromkasten
    for (let i = 0; i < 18; i++) { if ((i % 2 === 0 && 5 + i * 5.8 < 8) || (i % 2 === 1 && 5 + i * 5.8 > 99)) continue; const p = new T.Mesh(new T.BoxGeometry(1.0, 1.6, .05), new T.MeshStandardMaterial({ map: TX.solar, metalness: .6, roughness: .2 })); p.position.set(i % 2 ? .35 : GW - .4, .9, 5 + i * 5.8); p.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; p.rotation.x = -.25; scene.add(p); }
    { const bx = mesh(.02, 1.2, 9, .3, 2.2, 10, M('metal', 0x8a8e92, 1, 1, { metalness: .6 })); void bx; W.breaker = { x: .5, y: 1.6, z: 9.5 }; }
    // Regale, Werkbank, Kisten
    for (let i = 0; i < 6; i++) { const zz = 72 + i * 4; B(.3, 0, zz, 1.1, 2.4, zz + 3, null); for (let k = 0; k < 4; k++) mesh(.3, k * .6 + .5, zz, 1.1, k * .6 + .55, zz + 3, wood); for (let k = 0; k < 6; k++) mesh(.4, Math.floor(k / 2) * .6 + .55, zz + .3 + (k % 2) * 1.4, 1, Math.floor(k / 2) * .6 + .95, zz + 1.2 + (k % 2) * 1.4, M('wood', 0x8a6a4a)); }
    B(GW - 1.2, 0, 60, GW - .1, .95, 66, wood, 2); mesh(GW - 1.15, .95, 60.4, GW - .2, 1.0, 65.6, M('', 0x2a2a2a));
    for (let i = 0; i < 16; i++) { const x = R(1.5, GW - 1.5), zz = R(3, 106); if (Math.abs(x - 1.3) < 1.6 && zz > 27 && zz < 37) continue; if ((zz < 8 && (x < 5.5 || x > 14)) || (zz > 99 && (x < 9 || x > 17))) continue; const s = R(.5, 1); B(x, 0, zz, x + s, s, zz + s, M('wood', 0x7a5a3a), 1); }
    // Flaggen an den Wänden (Russland, Israel, Ukraine) – ausgeblichen, schief, verstaubt
    const flagTex = (kind) => tex(192, 128, (g) => { if (kind === 'ru') { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 192, 43); g.fillStyle = '#1c3c8c'; g.fillRect(0, 43, 192, 43); g.fillStyle = '#b8261e'; g.fillRect(0, 86, 192, 42); } else if (kind === 'ua') { g.fillStyle = '#1e5ab4'; g.fillRect(0, 0, 192, 64); g.fillStyle = '#f0c818'; g.fillRect(0, 64, 192, 64); } else { g.fillStyle = '#ece8e0'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#1a3c9c'; g.fillRect(0, 16, 192, 14); g.fillRect(0, 98, 192, 14); g.strokeStyle = '#1a3c9c'; g.lineWidth = 5; const cx = 96, cy = 64, r = 26; for (const rot of [0, Math.PI]) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = rot - Math.PI / 2 + i * Math.PI * 2 / 3; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.stroke(); } } grime(g, 192, 128, 2500, .22); for (let i = 0; i < 6; i++) blot(g, Math.random() * 192, Math.random() * 128, 20 + Math.random() * 30, 'rgba(40,30,15,.35)'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 4, 128); });
    W.flags = [];
    const flag = (x, y, z, ry, kind) => { const geo = new T.PlaneGeometry(2.4, 1.6, 12, 6); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: flagTex(kind), side: T.DoubleSide, roughness: .95 })); m.position.set(x, y, z); m.rotation.y = ry; m.rotation.z = (Math.random() - .5) * .08; scene.add(m); W.flags.push({ m, base: geo.attributes.position.array.slice(), ph: Math.random() * 6 }); };
    flag(.05, 2.6, 16, Math.PI / 2, 'ru'); flag(.05, 2.6, 40, Math.PI / 2, 'il'); flag(.05, 2.6, 64, Math.PI / 2, 'ua'); flag(GW - .05, 3.6, 36, -Math.PI / 2, 'ua'); flag(GW - .05, 3.6, 66, -Math.PI / 2, 'ru'); flag(GW - .05, 3.6, 96, -Math.PI / 2, 'il'); flag(8, 2.6, 109.9, Math.PI, 'ru'); flag(14, 2.6, 109.9, Math.PI, 'il'); flag(GW / 2, 3, .06, 0, 'ua');
    // Selbstgebaute lange Tische und Regale aus altem Holz – voll mit Werkzeug, Kabeln, Dosen
    const oldW = M('plank', 0x7a6a58, 1, 1), darkW = M('wood', 0x4a3a2a, 1, 1), steel = M('', 0x7a7e84, 1, 1, { metalness: .8, roughness: .35 }), rust = M('metal', 0x8a5a3a, 1, 1, { metalness: .4, roughness: .7 });
    const tool = (x, y, z) => { const k = Math.floor(rr() * 7); let o;
      if (k === 0) { o = new T.Group(); const h = new T.Mesh(new T.BoxGeometry(.03, .03, .3), darkW); o.add(h); const hd = new T.Mesh(new T.BoxGeometry(.1, .035, .035), steel); hd.position.z = .15; o.add(hd); }
      else if (k === 1) { o = new T.Mesh(new T.TorusGeometry(.12, .03, 6, 18), M('', [0xd83a20, 0x222222, 0xe8c020][Math.floor(rr() * 3)], 1, 1, { roughness: .6 })); o.rotation.x = Math.PI / 2; }
      else if (k === 2) { o = new T.Mesh(new T.CylinderGeometry(.08, .08, .16, 12), rust); }
      else if (k === 3) { o = new T.Mesh(new T.BoxGeometry(.32, .02, .07), steel); }
      else if (k === 4) { o = new T.Mesh(new T.BoxGeometry(.3, .14, .16), M('', [0xb82a20, 0x2a5aa8][Math.floor(rr() * 2)], 1, 1, { metalness: .5, roughness: .5 })); }
      else if (k === 5) { o = new T.Mesh(new T.BoxGeometry(.06, .06, .22), M('', 0x2a2a2a)); }
      else { o = new T.Mesh(new T.CylinderGeometry(.02, .02, .25, 6), M('', 0xd8c040)); o.rotation.z = Math.PI / 2; }
      o.position.set(x, y + .04, z); o.rotation.y = rr() * 6; o.traverse((q) => { if (q.isMesh) q.castShadow = true; }); scene.add(o); };
    const cableDown = (x, y, z) => { const pts = []; for (let i = 0; i < 6; i++) pts.push(new T.Vector3(x + Math.sin(i) * .12, y - i * (y / 5.2), z + i * .08)); const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .015, 5, false), M('', 0x161616)); scene.add(t); };
    const bench = (x0, z0, len, side) => { const d = 1.0, h = .95; const x1 = x0 + d; B(x0, h - .07, z0, x1, h, z0 + len, oldW, 1.5); for (let k = 0; k <= len; k += 1.8) for (const xx of [x0 + .06, x1 - .12]) B(xx, 0, z0 + k, xx + .06, h - .07, z0 + k + .08, darkW, 1); B(x0, .25, z0, x1, .3, z0 + len, oldW, 1.5); // untere Ablage
      const sx = side < 0 ? x0 - .02 : x1 - .3; for (const y of [1.6, 2.2]) B(side < 0 ? x0 : x1 - .4, y, z0, side < 0 ? x0 + .4 : x1, y + .05, z0 + len, oldW, 1.5); void sx;
      for (let i = 0; i < len * 3; i++) tool(R(x0 + .1, x1 - .1), h, R(z0 + .1, z0 + len - .1)); for (let i = 0; i < len; i++) tool(side < 0 ? R(x0 + .05, x0 + .35) : R(x1 - .35, x1 - .05), R(0, 1) < .5 ? 1.65 : 2.25, R(z0 + .1, z0 + len - .1));
      for (let i = 0; i < len / 3; i++) cableDown(side < 0 ? x1 - .05 : x0 + .05, h, R(z0 + .3, z0 + len - .3)); for (let i = 0; i < len; i++) tool(R(x0 + .1, x1 - .1), .3, R(z0 + .1, z0 + len - .1)); };
    bench(.15, 12, 9, -1); bench(.15, 37, 8, -1); bench(GW - 1.15, 8.5, 10, 1); bench(GW - 1.15, 42, 4.5, 1); bench(GW - 1.15, 88, 8, 1);
    // Staub in der Luft
    { const N = 700, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = R(0, GW); p[i * 3 + 1] = R(.2, 4); p[i * 3 + 2] = R(0, 110); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); W.dust = new T.Points(g, new T.PointsMaterial({ color: 0xbfb6a0, size: .03, transparent: true, opacity: .5, depthWrite: false })); scene.add(W.dust); }
    // ===== KELLER (y = −4) =====
    const KY = -4, KH = 3.6, kf = M('concrete', 0x5a5650, 1, 1), kw = M('brick', 0x6a6058, 1, 1);
    mesh(-8, KY - .25, 26, 22, KY, 104, kf, 4); B(-8, KY - .25, 26, 22, KY, 104, null);
    B(-8.3, KY, 26, -8, -.25, 40, kw, S); B(-8.3, KY, 41.6, -8, -.25, 104, kw, S); B(-8.3, KY + 2.2, 40, -8, -.25, 41.6, kw, S);
    B(22, KY, 26, 22.3, -.25, 104, kw, S); B(-8, KY, 25.7, 22, -.25, 26, kw, S); B(-8, KY, 104, 2, -.25, 104.3, kw, S); B(3.6, KY, 104, 22, -.25, 104.3, kw, S); B(2, KY + 2.2, 104, 3.6, -.25, 104.3, kw, S);
    const kdoor = mesh(2, KY, 104.02, 3.6, KY + 2.2, 104.12, M('metal', 0x4a4e52, 1, 1, { metalness: .5 })); W.doors.keller = { x: 2.8, y: KY + 1, z: 103.4, mesh: kdoor, locks: 0, open: false, name: 'Kellertür nach draußen' };
    // Treppenschacht-Wände im Keller
    B(2.3, KY, 28, 2.6, -.25, 38, kw, S);
    // Säulen
    for (let x = 2; x < 22; x += 7) for (let zz = 34; zz < 104; zz += 10) B(x, KY, zz, x + .5, -.25, zz + .5, kf, 2);
    // Keller-Lampen (schwach, flackernd)
    for (let zz = 34; zz < 104; zz += 14) for (const x of [2, 14]) lamp(x, -.45, zz, 'keller');
    for (let i = 0; i < 18; i++) decal(R(-7, 21), KY, R(27, 103), R(.6, 2.5), R(.6, 2.5), 'blood', R(0, 6));
    for (let i = 0; i < 22; i++) { const x = R(-7, 20), zz = R(40, 100), s = R(.5, 1.1); if (x > 15 && zz > 90) continue; B(x, KY, zz, x + s, KY + s, zz + s, M('wood', 0x5a4a3a), 1); }
    // Spülmaschine (für das Nina-Ende)
    mesh(20.5, KY, 60, 21.9, KY + .9, 60.7, M('', 0xd8dcd8, 1, 1, { metalness: .3, roughness: .4 })); W.dish = { x: 20.6, y: KY + .5, z: 60.35 };
    // Ninas 2 Zimmer (klein, alt, schmuddelig) x 16–22, z 92–104
    B(16, KY, 92, 16.2, -.25, 96, kw, S); B(16, KY, 97.4, 16.2, -.25, 104, kw, S); B(16, KY + 2.1, 96, 16.2, -.25, 97.4, kw, S); B(16.2, KY, 92, 22, -.25, 92.2, kw, S);
    mesh(16.2, KY + .001, 92.2, 22, KY + .01, 104, M('', 0x5a3a3a)); { const bed = mesh(19.6, KY, 100, 21.8, KY + .5, 103.8, M('', 0x8a7a6a)); void bed; B(19.6, KY, 100, 21.8, KY + .5, 103.8, null); mesh(19.6, KY + .5, 103, 21.8, KY + .65, 103.8, M('', 0xd8d0c0)); }
    { const ch = mesh(17, KY, 93, 17.6, KY + .5, 93.6, wood); void ch; } { const tv = mesh(17, KY + .5, 92.3, 18, KY + 1.2, 92.6, M('', 0x222222)); void tv; }
    lamp(19, -.5, 98, 'keller');
    // Geheime Tür mit Brettern (x = −8, z 40–41.6) → Treppe in den tiefen Keller
    const boards = new T.Group(); for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.BoxGeometry(.06, .2, 1.9), plank); b.position.set(-7.95, KY + .4 + i * .5, 40.8); b.rotation.x = (i % 2 ? 1 : -1) * .25; boards.add(b); } scene.add(boards);
    W.doors.secret = { x: -7.5, y: KY + 1, z: 40.8, boards, open: false, name: 'Mit Brettern vernagelte Tür', b: B(-8.3, KY, 40, -7.9, KY + 2.2, 41.6, null) };
    // Treppe runter (entlang −x), tiefer Keller y = −8, x −16…−8, z 36…50
    for (let i = 0; i < 16; i++) { const y = KY - (i + 1) * .25, xx = -8.3 - i * .45; B(xx - .45, y - .25, 40, xx, y, 41.6, kf, 2); }
    const TY = -8; mesh(-16, TY - .25, 36, -8.3, TY, 50, kf, 3); B(-16, TY - .25, 36, -8.3, TY, 50, null);
    B(-16.3, TY, 36, -16, KY, 50, kw, S); B(-16, TY, 35.7, -8, KY, 36, kw, S); B(-16, TY, 50, -8, KY, 50.3, kw, S); B(-8.3, TY, 36, -8, KY, 40, kw, S); B(-8.3, TY, 41.6, -8, KY, 50, kw, S);
    B(-16, KY - .3, 36, -8, KY, 40, kf, 2); B(-16, KY - .3, 41.6, -8, KY, 50, kf, 2); B(-16, KY - .3, 40, -15.6, KY, 41.6, kf, 2);
    lamp(-12, KY - .5, 44, 'tief');
    // Folter-Tisch mit Carolina
    { const tb = mesh(-14, TY, 44, -10.5, TY + .9, 46, M('metal', 0x6a6e72, 1, 1, { metalness: .6 })); void tb; B(-14, TY, 44, -10.5, TY + .9, 46, null); W.table = { x: -12.2, y: TY + .9, z: 45 };
      for (let i = 0; i < 6; i++) decal(R(-15, -9), TY, R(37, 49), R(.6, 1.8), R(.6, 1.8), 'blood', R(0, 6));
      for (let i = 0; i < 5; i++) { const sy = new T.Mesh(new T.CylinderGeometry(.03, .03, .35, 8), new T.MeshStandardMaterial({ color: 0xe8e8f0, transparent: true, opacity: .6 })); sy.rotation.z = Math.PI / 2; sy.position.set(-10.2 + i * .08, TY + .95, 46.4); scene.add(sy); } }
    // ===== DACHBODEN (y = 4.3) z 60–108 =====
    const DY = GH + .3; const attF = plank;
    mesh(0, DY - .02, 60, GW, DY, 110, attF, 2); B(0, DY - .02, 60, 11.5, DY, 110, null); B(13.5, DY - .02, 60, GW, DY, 110, null); B(11.5, DY - .02, 60, 13.5, DY, 92, null); B(11.5, DY - .02, 94, 13.5, DY, 110, null);
    // Dachschrägen (Kollision als Treppen-Boxen) + sichtbare Flächen
    const roofM = M('plank', 0x6a5a48, 1, 1); const peak = 4.2;
    roofM.side = T.DoubleSide; const HW2 = GW / 2; for (const side of [-1, 1]) { const grp = new T.Group(); grp.position.set(HW2 - side * HW2 / 2, DY + peak / 2, 85); grp.rotation.z = side * Math.atan2(peak, HW2); const pl = new T.Mesh(new T.PlaneGeometry(Math.hypot(HW2, peak), 50), roofM); pl.rotation.x = Math.PI / 2; pl.receiveShadow = true; grp.add(pl); scene.add(grp); }
    for (let i = 0; i < GW / 2; i++) { const h = DY + peak * (i / (GW / 2)); B(i, h, 60, i + 1, DY + peak + 1, 110, null); B(GW - 1 - i, h, 60, GW - i, DY + peak + 1, 110, null); }
    B(0, DY, 59.7, GW, DY + peak, 60, M('plank', 0x5a4a38, 1, 1), 2); B(0, DY, 110, GW, DY + peak, 110.3, M('plank', 0x5a4a38, 1, 1), 2);
    for (let i = 0; i < 4; i++) lamp(GW / 2, DY + 3.2, 66 + i * 12, 'dach');
    // Koffer, Kisten, Spinnweben
    for (let i = 0; i < 26; i++) { const x = R(2.5, GW - 3), zz = R(62, 107); if (Math.abs(x - 12.5) < 2 && Math.abs(zz - 93) < 3) continue; const w = R(.5, .9), h = R(.25, .5); const k = B(x, DY, zz, x + w, DY + h, zz + R(.35, .6), M('', [0x5a2a1a, 0x2a3a5a, 0x6a5a3a, 0x3a3a3a][i % 4], 1, 1, { roughness: .6 })); void k; }
    for (let i = 0; i < 22; i++) { const wb = new T.Mesh(new T.PlaneGeometry(R(.8, 1.8), R(.8, 1.8)), new T.MeshBasicMaterial({ map: TX.web, transparent: true, depthWrite: false, side: T.DoubleSide })); const inGar = rr() < .3; wb.position.set(R(1, GW - 1), inGar ? R(3, 4.1) : DY + R(1.5, 3.6), inGar ? R(2, 108) : R(61, 109)); wb.rotation.set(R(-.6, .6), R(0, 3.14), 0); scene.add(wb); }
    // ===== Verstecke im Keller und auf dem Dachboden (Rohrstapel – auf dem Dachboden nur kriechend erreichbar) =====
    const stackY = (x, y, zz, n, h) => { for (let i = 0; i < n; i++) for (let k = 0; k < h; k++) { const o = cyl(x + i * .85, y + k * 1.0, zz, .42, 1.0, pipeM, 18); o.rotation.y = rr(); } B(x - .42, y, zz - .42, x + (n - 1) * .85 + .42, y + h, zz + .42, null, 0, { tag: 'pipes' }); W.hides.push({ x: x + (n - 1) * .425, y, z: zz, w: (n - 1) * .85 + 1.2 }); };
    stackY(-7.4, -4, 54, 2, 3); stackY(-7.4, -4, 74, 2, 3); stackY(-7.4, -4, 88, 2, 2); stackY(18.2, -4, 42, 3, 3); stackY(18.2, -4, 66, 3, 3); stackY(18.2, -4, 80, 3, 2);
    stackY(3.8, DY, 70, 2, 1); stackY(3.8, DY, 86, 2, 1); stackY(3.8, DY, 102, 2, 1); stackY(17.4, DY, 66, 2, 1); stackY(17.4, DY, 80, 2, 1); stackY(17.4, DY, 98, 2, 1);
    // ===== Gegenstände (Schlüssel, Hammer) – Plätze zufällig je Spiel =====
    W.SPOTS = [[1.2, 0, 6], [12, 0, 12], [6, 0, 20], [GW - .7, .95, 63], [19, 0, 44], [20, 0, 100], [15, 0, 24], [18, DY, 80], [16, DY, 96], [.7, 1.15, 74.5], [.7, 1.75, 82], [11, 0, 96], [9, 0, 106], [3, 0, 47], [9.5, 0, 58],
      [-6, -4, 30], [20, -4, 34], [10, -4, 52], [-5, -4, 70], [18, -4, 74], [6, -4, 88], [20.8, -3.5, 101], [-7, -4, 98], [12, -4, 100],
      [3, DY, 64], [10, DY, 72], [5, DY, 84], [9, DY, 98], [3, DY, 106], [-14, -8, 38], [-9.5, -8, 48]];
    // ===== Wegpunkte für Ruslan (Garage + Dachboden) und Nina 2 (Keller) =====
    for (let zz = 4; zz < 108; zz += 8) for (const x of [3, 8, 13.5, 19]) W.nodes.push({ x, y: 0, z: zz });
    for (let zz = 64; zz < 108; zz += 8) for (const x of [6, 16]) W.nodes.push({ x, y: DY, z: zz, att: true });
    W.nodes = W.nodes.filter((n) => !W.boxes.some((b) => (b.tag === 'pipes' || b.tag === 'veh') && n.x > b.x0 - .5 && n.x < b.x1 + .5 && n.z > b.z0 - .5 && n.z < b.z1 + .5 && Math.abs(n.y - b.y0) < 1));
    for (let zz = 30; zz < 102; zz += 8) for (const x of [-5, 5, 12]) W.nodesB.push({ x, y: -4, z: zz });
    // Knarrende Stellen (ab Normal), nur Garage und Dachboden
    W.makeCreaks(diff);
  };
})();
