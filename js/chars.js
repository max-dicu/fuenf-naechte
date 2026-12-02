'use strict';
// Figuren für 5 NÄCHTE MIT RUSLAN. Jede Figur: { g, parts…, anim(state, t, dt) }
(function () {
  const T = THREE;
  const C = window.CH = {};
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .75 }, o || {}));
  function face(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
  function bx(par, w, h, d, m, x, y, z) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; }
  function piv(par, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; }
  // Menschliche Figur mit Gelenken (Höhe in Metern)
  function human(o) {
    const g = new T.Group(), H = o.h, s = H / 1.75;
    const skin = std(o.skin), top = std(o.top), pants = std(o.pants), shoe = std(o.shoe || 0x1a1a1a), hair = std(o.hair || 0x2a1a10, { roughness: .9 });
    const hips = piv(g, 0, .92 * s, 0);
    const legs = [-1, 1].map((sd) => { const l = piv(hips, sd * .11 * s, 0, 0); bx(l, .15 * s, .46 * s, .17 * s, pants, 0, -.23 * s, 0); const k = piv(l, 0, -.46 * s, 0); bx(k, .13 * s, .44 * s, .15 * s, pants, 0, -.22 * s, 0); bx(k, .14 * s, .07 * s, .26 * s, shoe, 0, -.45 * s, .04 * s); return { l, k }; });
    const torso = piv(hips, 0, 0, 0);
    const chest = bx(torso, .42 * s * (o.w || 1), .56 * s, .24 * s * (o.d || 1), top, 0, .3 * s, 0);
    if (o.belly) { const b = new T.Mesh(new T.SphereGeometry(.17 * s, 14, 10), top); b.scale.set(1.15, .9, .75); b.position.set(0, .2 * s, .12 * s); b.castShadow = true; torso.add(b); }
    const neck = piv(torso, 0, .6 * s, 0); bx(neck, .1 * s, .08 * s, .1 * s, skin, 0, .03 * s, 0);
    const head = piv(neck, 0, .08 * s, 0);
    const hm = [skin, skin, skin, skin, new T.MeshStandardMaterial({ map: o.face, roughness: .7 }), skin];
    const hd = new T.Mesh(new T.BoxGeometry(.22 * s, .26 * s, .23 * s), hm); hd.position.y = .13 * s; hd.castShadow = true; head.add(hd);
    if (o.hairStyle !== 'none') { bx(head, .235 * s, o.hairStyle === 'short' ? .05 * s : .08 * s, .245 * s, hair, 0, .27 * s, -.005 * s); bx(head, .235 * s, .12 * s, .05 * s, hair, 0, .2 * s, -.11 * s); for (const sd of [-1, 1]) bx(head, .02 * s, .08 * s, .18 * s, hair, sd * .115 * s, .22 * s, -.02 * s); }
    const arms = [-1, 1].map((sd) => { const a = piv(torso, sd * (.25 * s * (o.w || 1)), .54 * s, 0); bx(a, .11 * s, .32 * s, .12 * s, top, 0, -.16 * s, 0); const e = piv(a, 0, -.32 * s, 0); bx(e, .1 * s, .3 * s, .11 * s, o.bare ? skin : top, 0, -.15 * s, 0); bx(e, .09 * s, .1 * s, .1 * s, skin, 0, -.34 * s, 0); return { a, e }; });
    g.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
    const R = { g, hips, legs, torso, neck, head, arms, s, ph: 0 };
    R.anim = (mode, dt, spd) => { R.ph += dt * (spd || 1) * (mode === 'run' ? 9 : mode === 'crouch' ? 4 : 6); const p = R.ph;
      const amp = mode === 'idle' ? 0 : mode === 'run' ? .8 : mode === 'crouch' ? .35 : .5;
      R.legs[0].l.rotation.x = Math.sin(p) * amp; R.legs[1].l.rotation.x = -Math.sin(p) * amp; R.legs[0].k.rotation.x = Math.max(0, -Math.sin(p)) * amp; R.legs[1].k.rotation.x = Math.max(0, Math.sin(p)) * amp;
      R.arms[0].a.rotation.x = -Math.sin(p) * amp * .8; R.arms[1].a.rotation.x = Math.sin(p) * amp * .8;
      R.hips.position.y = .92 * s - (mode === 'crouch' ? .35 * s : 0) + Math.abs(Math.sin(p)) * .03 * s * (amp > 0 ? 1 : 0); R.torso.rotation.x = mode === 'crouch' ? .45 : mode === 'run' ? .15 : 0;
      if (mode === 'idle') { R.arms[0].a.rotation.x = R.arms[1].a.rotation.x = Math.sin(p * .3) * .04; } };
    return R;
  }
  // ---------- Gesichter ----------
  const kidFace = (eyeC, extra) => face(64, 64, (g) => { g.fillStyle = '#e8c4a0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(14, 24, 12, 8); g.fillRect(38, 24, 12, 8); g.fillStyle = eyeC; g.fillRect(18, 25, 6, 6); g.fillRect(42, 25, 6, 6); g.fillStyle = '#000'; g.fillRect(20, 27, 3, 3); g.fillRect(44, 27, 3, 3); g.fillStyle = '#5a2a1a'; g.fillRect(24, 46, 16, 3); g.fillStyle = 'rgba(200,120,100,.4)'; g.fillRect(10, 36, 8, 5); g.fillRect(46, 36, 8, 5); if (extra) extra(g); });
  C.kid = function (who) {
    const D = { krueck: { top: 0x2a6a2a, pants: 0x3a3a4a, hair: 0x6a4a2a, eye: '#3a6a2a', h: 1.4 }, viktor: { top: 0x3a3a44, pants: 0x22222a, hair: 0x1a1a1a, eye: '#222', h: 1.5, skin: 0xe0d8c8 }, richard: { top: 0x2a4a6a, pants: 0x3a3028, hair: 0x2a1a10, eye: '#4a2a1a', h: 1.42 } }[who] || {};
    const R = human({ h: D.h || 1.4, skin: D.skin || 0xe8c4a0, top: D.top, pants: D.pants, hair: D.hair, face: kidFace(D.eye || '#333', who === 'viktor' ? (g) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(12, 34, 14, 3); g.fillRect(38, 34, 14, 3); } : null) });
    if (who === 'krueck') for (const sd of [-1, 1]) { const c = new T.Group(); c.position.set(sd * .32, .72, .08); R.g.add(c); bx(c, .035, 1.1, .035, std(0x9a9ea2, { metalness: .7, roughness: .35 }), 0, -.15, 0); bx(c, .12, .035, .05, std(0x222222), 0, .38, 0); R.crutch = R.crutch || []; R.crutch.push(c); }
    R.who = who; return R;
  };
  // Ruslan: 3 m, normale Statur, kleiner Bauch, kurze dunkelbraune Haare, braune Augen
  const ruslanFace = face(128, 128, (g) => { g.fillStyle = '#d8b090'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(120,70,50,.25)'; g.fillRect(0, 90, 128, 38); for (const x of [32, 80]) { g.fillStyle = '#f2ece2'; g.beginPath(); g.ellipse(x + 8, 52, 13, 8, 0, 0, 7); g.fill(); g.fillStyle = '#5a3418'; g.beginPath(); g.arc(x + 8, 52, 6.5, 0, 7); g.fill(); g.fillStyle = '#120a04'; g.beginPath(); g.arc(x + 8, 52, 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + 9, 49, 2, 2); g.fillStyle = '#3a2210'; g.fillRect(x - 6, 36, 28, 5); }
    g.fillStyle = 'rgba(150,90,70,.6)'; g.fillRect(60, 58, 8, 22); g.fillStyle = '#6a2a20'; g.beginPath(); g.moveTo(42, 96); g.quadraticCurveTo(64, 104, 86, 96); g.lineTo(86, 100); g.quadraticCurveTo(64, 110, 42, 100); g.fill(); g.fillStyle = 'rgba(40,20,10,.25)'; for (let i = 0; i < 200; i++) g.fillRect(30 + Math.random() * 70, 84 + Math.random() * 36, 1, 1); });
  C.ruslan = function () { const R = human({ h: 3.0, skin: 0xd8b090, top: 0x2a3440, pants: 0x1e2228, shoe: 0x141414, hair: 0x3a2412, hairStyle: 'short', face: ruslanFace, belly: true }); R.isRuslan = true; return R; };
  // Nina 2 – die Backrooms-Oma: entstellt, Windel, schief, schwerhörig
  const nina2Face = face(64, 64, (g) => { g.fillStyle = '#b8a090'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(90,40,40,.5)'; g.beginPath(); g.ellipse(20, 40, 14, 10, .4, 0, 7); g.fill(); g.fillStyle = '#e8e0c0'; g.beginPath(); g.arc(20, 26, 7, 0, 7); g.fill(); g.fillStyle = '#100'; g.beginPath(); g.arc(21, 26, 2, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.ellipse(44, 28, 6, 3, -.3, 0, 7); g.fill(); g.fillStyle = '#2a0808'; g.beginPath(); g.ellipse(34, 50, 12, 7, .15, 0, 7); g.fill(); g.fillStyle = '#d8d0a8'; for (let i = 0; i < 5; i++) g.fillRect(25 + i * 4, 46, 2, 3); g.strokeStyle = '#3a1010'; g.beginPath(); g.moveTo(8, 10); g.lineTo(30, 30); g.lineTo(50, 12); g.stroke(); });
  C.nina2 = function () { const R = human({ h: 1.55, skin: 0xb8a090, top: 0x8a7a6a, pants: 0xe8e4d8, hair: 0xd8d8d0, face: nina2Face, bare: true });
    const dia = new T.Mesh(new T.SphereGeometry(.2, 12, 8), std(0xeeeae0)); dia.scale.set(1.15, .7, .9); dia.position.set(0, -.05, 0); R.hips.add(dia); R.torso.rotation.z = .25; R.head.rotation.z = .5; R.isNina2 = true; return R; };
  // Die wahre Carolina (an den Tisch gefesselt)
  const caroFace = face(64, 64, (g) => { g.fillStyle = '#e8d2c4'; g.fillRect(0, 0, 64, 64); for (const x of [16, 40]) { g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + 4, 26, 6, 9, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + 3, 24, 2, 2); } g.fillStyle = '#1a0000'; g.beginPath(); g.ellipse(32, 50, 14, 8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(120,0,0,.6)'; g.fillRect(28, 56, 3, 8); });
  C.carolina = function () { const R = human({ h: 2.6, skin: 0xe8d2c4, top: 0x141418, pants: 0x141418, hair: 0x0e0e12, face: caroFace, belly: true, w: 1.4, d: 1.4, bare: true }); R.isCaro = true; return R; };
  // Nina (die echte, mit Besen) für die Filme
  C.nina = function () { const R = human({ h: 1.55, skin: 0xe8c0a0, top: 0xa04a6a, pants: 0x5a4a6a, hair: 0xd8d8dc, face: kidFace('#333') }); const br = new T.Group(); br.position.set(0, -.35, .05); R.arms[1].e.add(br); bx(br, .04, 1.4, .04, std(0x8a5a2a), 0, -.4, 0); const bh = new T.Mesh(new T.CylinderGeometry(.06, .22, .4, 10), std(0xe0bc5a)); bh.position.y = -1.25; br.add(bh); R.broom = br; return R; };
  // Pusha: kleine graue Hündin (Deko)
  C.pusha = function () { const g = new T.Group(), f = std(0x5d5e66), d = std(0x3a3b40); const body = bx(g, .28, .24, .55, f, 0, .32, 0); void body; const head = piv(g, 0, .45, .3); bx(head, .22, .2, .22, f, 0, 0, 0); bx(head, .12, .1, .14, d, 0, -.04, .15); for (const s of [-1, 1]) { const e = bx(head, .05, .12, .03, d, s * .09, .1, -.02); e.rotation.z = s * .4; bx(head, .03, .03, .01, std(0x111111), s * .05, .03, .112); } const legs = []; for (const [x, z] of [[-.1, .2], [.1, .2], [-.1, -.2], [.1, -.2]]) { const l = piv(g, x, .22, z); bx(l, .06, .22, .06, f, 0, -.11, 0); legs.push(l); } const tail = piv(g, 0, .4, -.27); bx(tail, .04, .04, .22, f, 0, .05, -.1); tail.rotation.x = -.6;
    const R = { g, head, legs, tail, ph: 0 }; R.anim = (mode, dt, spd) => { R.ph += dt * (spd || 1) * 10; legs.forEach((l, i) => l.rotation.x = mode === 'idle' ? 0 : Math.sin(R.ph + (i % 2 ? Math.PI : 0)) * .6); tail.rotation.y = Math.sin(R.ph * 1.5) * .6; }; return R; };
  // Bernhard (für das Verschlucker-Ende)
  C.bernhard = function () { const g = new T.Group(), sk = std(0x8a7468), fl = std(0x5a0c0c), dk = new T.MeshBasicMaterial({ color: 0x050000 }); const S1 = new T.SphereGeometry(1, 20, 16); const body = new T.Mesh(S1, sk); body.scale.set(1.45, 1.5, 1.25); body.position.y = 2; g.add(body); const hole = new T.Mesh(new T.CircleGeometry(.9, 24), dk); hole.position.set(0, 1.85, 1.26); hole.scale.set(.85, 1.2, 1); g.add(hole); const lip = new T.Mesh(new T.TorusGeometry(.9, .14, 8, 26), fl); lip.position.copy(hole.position); lip.scale.set(.85, 1.2, 1); g.add(lip); const head = new T.Mesh(new T.BoxGeometry(.3, .34, .28), sk); head.position.set(0, 3.6, .2); g.add(head); for (const s of [-1, 1]) { const l = new T.Mesh(new T.BoxGeometry(.44, .82, .44), sk); l.position.set(s * .62, .4, 0); g.add(l); } g.traverse((q) => { if (q.isMesh) q.castShadow = true; }); return { g }; };
  // Walross
  C.walross = function () { const g = new T.Group(), sk = std(0x6a5048), bone = std(0xf0ead6); const b = new T.Mesh(new T.SphereGeometry(1, 16, 12), sk); b.scale.set(.8, .58, 1.05); b.position.y = .55; g.add(b); const h = new T.Mesh(new T.BoxGeometry(.6, .5, .45), sk); h.position.set(0, .82, .85); g.add(h); for (const s of [-1, 1]) { const t = new T.Mesh(new T.ConeGeometry(.05, .6, 6), bone); t.position.set(s * .13, .4, 1.05); t.rotation.x = Math.PI; g.add(t); } g.traverse((q) => { if (q.isMesh) q.castShadow = true; }); return { g }; };
  // Apfel
  C.apple = function () { const g = new T.Group(); const a = new T.Mesh(new T.SphereGeometry(.07, 10, 8), std(0xc81a1a, { roughness: .4 })); g.add(a); const st = new T.Mesh(new T.CylinderGeometry(.006, .006, .04, 4), std(0x4a2a10)); st.position.y = .07; g.add(st); return { g }; };
})();
