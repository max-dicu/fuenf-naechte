'use strict';
// Adventskalender für 5 NÄCHTE MIT RUSLAN: Münzen, Garagen-Skins (Lichterketten, Baum, Schnee, Geschenke, Weihnachtsmann-Ruslan, Krampus-Ruslan),
// Taschenlampen-Farben und Filter. Im Dezember (bis 6. Januar) hängt außerdem automatisch eine Lichterkette am Eingang.
(function () {
  const X = window.FNX; if (!X || !window.Advent) return;
  const T = X.T, ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* voll */ } } };
  let coins = +ls.get('fn-coins') || 0; let owned = []; try { owned = JSON.parse(ls.get('fn-skins') || '[]'); } catch (e) { owned = []; } let eqId = ls.get('fn-skin') || '';
  const saveAll = () => { ls.set('fn-coins', String(coins)); ls.set('fn-skins', JSON.stringify(owned)); ls.set('fn-skin', eqId); };
  const made = [], ticks = [], undo = []; const keep = (o) => { made.push(o); return o; };
  const lam = (c) => new T.MeshLambertMaterial({ color: c }), basic = (c) => new T.MeshBasicMaterial({ color: c });
  const GW = () => (X.W.GW || 22);
  function lightChain(z0, z1, y, xs) { const cols = [0xff3030, 0x30ff60, 0xffd030, 0x3090ff, 0xff60d0]; const gs = [keep(new T.Group()), keep(new T.Group())]; gs.forEach((g) => X.scene.add(g)); const mats = cols.map(basic); const geo = new T.SphereGeometry(.06, 6, 4); let i = 0;
    for (const x of xs) for (let z = z0; z <= z1; z += .7) { const m = new T.Mesh(geo, mats[i % 5]); m.position.set(x, y - Math.abs(Math.sin(z * 1.3)) * .18, z); gs[i % 2].add(m); i++; }
    let t0 = 0; ticks.push((dt) => { t0 += dt; const on = Math.floor(t0 * 1.5) % 2; const pw = X.S.power !== false; gs[0].visible = pw ? !!on : Math.random() < .05; gs[1].visible = pw ? !on : Math.random() < .05; }); }
  const PARTS = {
    eingang() { lightChain(.4, 8, 4.0, [GW() / 2 - 1.2, GW() / 2 + 1.2]); },
    lights() { lightChain(1, 108, 3.95, [.25, GW() - .25]); },
    tree() { const g = keep(new T.Group()); g.position.set(GW() / 2 + 3.5, 0, 9); X.scene.add(g); lam(0x4a2a12); const tr = new T.Mesh(new T.CylinderGeometry(.15, .2, .6, 8), lam(0x4a2a12)); tr.position.y = .3; g.add(tr);
      for (let k = 0; k < 4; k++) { const c = new T.Mesh(new T.ConeGeometry(1.4 - k * .3, 1.1, 8), lam(k % 2 ? 0x1a5a2a : 0x14481f)); c.position.y = 1.0 + k * .7; g.add(c); }
      const bm = [0xd01a1a, 0xffd030, 0x3a7aff, 0xffffff].map(basic); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 1.2 - (i / 24) * 1.0; const b = new T.Mesh(new T.SphereGeometry(.09, 8, 6), bm[i % 4]); b.position.set(Math.cos(a) * r, .7 + (i / 24) * 2.7, Math.sin(a) * r); g.add(b); }
      const st = new T.Mesh(new T.OctahedronGeometry(.25), basic(0xffe060)); st.position.y = 3.9; g.add(st); const pl = new T.PointLight(0xffc860, .8, 8); pl.position.y = 2; g.add(pl);
      for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.BoxGeometry(.5, .4, .5), lam([0xa01818, 0x1f6a32, 0x2a4aa0, 0x6a2aa0][i % 4])); b.position.set(Math.cos(i) * 1.5, .2, Math.sin(i) * 1.5); b.rotation.y = i; g.add(b); }
      ticks.push((dt, t) => { st.rotation.y = t * 1.5; }); },
    snow() { const N = 1400, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * GW(); pos[i * 3 + 1] = Math.random() * 4.1; pos[i * 3 + 2] = Math.random() * 110; } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); const p = keep(new T.Points(geo, new T.PointsMaterial({ color: 0xeef6ff, size: .05 }))); X.scene.add(p);
      ticks.push((dt, t) => { for (let i = 0; i < N; i++) { let y = pos[i * 3 + 1] - dt * (.35 + (i % 7) * .07); if (y < 0) y = 4.1; pos[i * 3 + 1] = y; pos[i * 3] += Math.sin(t + i) * dt * .1; } geo.attributes.position.needsUpdate = true; }); },
    gifts() { const pal = [0xc01818, 0x1f8a3a, 0xd8b020, 0xeeeeee, 0x2a4aa0]; for (let i = 0; i < 40; i++) { const s = .3 + Math.random() * .4; const b = keep(new T.Mesh(new T.BoxGeometry(s, s * .8, s), lam(pal[i % 5]))); b.position.set(1.5 + Math.random() * (GW() - 3), s * .4, 3 + Math.random() * 104); b.rotation.y = Math.random() * 3; X.scene.add(b); const r = new T.Mesh(new T.BoxGeometry(s * 1.02, s * .82, .05), lam(0xffd040)); b.add(r); } },
    santa() { const RU = X.RU; if (!RU || !RU.head) return; const h = RU.head; const red = lam(0xc01010), wh = lam(0xf2f2f2); const add = (geo, m, x, y, z) => { const o = keep(new T.Mesh(geo, m)); o.position.set(x, y, z); h.add(o); return o; };
      add(new T.BoxGeometry(.3, .07, .3), wh, 0, .34, 0); const c = add(new T.ConeGeometry(.15, .38, 8), red, .03, .55, -.02); c.rotation.z = -.35; add(new T.SphereGeometry(.05, 8, 6), wh, .14, .72, -.03); add(new T.BoxGeometry(.28, .22, .08), wh, 0, .03, .13); },
    krampus() { const RU = X.RU; if (!RU || !RU.head) return; const h = RU.head; const dark = lam(0x1a0c08), bone = lam(0xc8b89a); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const c = keep(new T.Mesh(new T.ConeGeometry(.05 - k * .008, .14, 6), k === 3 ? bone : dark)); c.position.set(s * (.1 + k * .04), .34 + k * .09, -.02); c.rotation.z = -s * (.4 + k * .2); h.add(c); }
      const eye = basic(0xff1a00); for (const s of [-1, 1]) { const e = keep(new T.Mesh(new T.BoxGeometry(.05, .03, .01), eye)); e.position.set(s * .058, .18, .14); h.add(e); } },
    flash(col, mul) { const sp = X.flash, oc = sp.color.getHex(); sp.color.setHex(col); if (mul) ticks.push(() => { sp.intensity *= mul; }); undo.push(() => sp.color.setHex(oc)); },
    css(f) { const c = X.canvas, o = c.style.filter; c.style.filter = f; undo.push(() => { c.style.filter = o; }); }
  };
  const SK = {
    lichter: { name: 'Lichterketten-Garage', icon: '💡', parts: [['lights']] }, baum: { name: 'Weihnachtsbaum am Tor', icon: '🎄', parts: [['tree']] }, schnee: { name: 'Schnee in der Garage', icon: '❄️', parts: [['snow']] },
    geschenke: { name: 'Geschenke überall', icon: '🎁', parts: [['gifts']] }, santa: { name: 'Ruslan als Weihnachtsmann', icon: '🎅', parts: [['santa']] }, krampus: { name: 'Krampus-Ruslan', icon: '👹', parts: [['krampus'], ['flash', 0xff6a50]] },
    heiligabend: { name: 'Heiligabend bei Ruslan', icon: '🌟', parts: [['lights'], ['tree'], ['snow'], ['gifts'], ['santa'], ['flash', 0xffd890, 1.1]] },
    rotlicht: { name: 'Rote Taschenlampe', icon: '🔴', parts: [['flash', 0xff3020, 1.1]] }, blaulampe: { name: 'Blaue Taschenlampe', icon: '🔵', parts: [['flash', 0x80b0ff]] }, gruenlampe: { name: 'Grüne Taschenlampe', icon: '🟩', parts: [['flash', 0x80ff9a]] },
    vhs: { name: 'VHS-Kassette', icon: '📼', parts: [['css', 'saturate(1.6) hue-rotate(-18deg) contrast(1.12)']] }, nachtsicht: { name: 'Nachtsichtgerät', icon: '🟢', parts: [['css', 'grayscale(1) sepia(1) hue-rotate(65deg) saturate(3.5) brightness(1.4)']] }, blutmond: { name: 'Blutmond-Filter', icon: '🩸', parts: [['css', 'sepia(1) hue-rotate(-45deg) saturate(3) brightness(.95)']] }
  };
  function clear() { while (made.length) { const m = made.pop(); if (m.parent) m.parent.remove(m); } ticks.length = 0; while (undo.length) undo.pop()(); }
  const xmasTime = () => { const d = (window.FESTE ? FESTE.now() : new Date()); const m = d.getMonth(), day = d.getDate(); return m === 11 || (m === 0 && day <= 6); };
  function apply() { clear(); if (!X.built()) return; if (xmasTime()) try { PARTS.eingang(); } catch (e) { /* egal */ } const s = SK[eqId]; if (!s) return; for (const [p, ...a] of s.parts) try { PARTS[p](...a); } catch (e) { /* optional */ } }
  let ready = false, lastRU = null; window.fnSkinTick = (dt, t) => { if (!ready && X.built()) { ready = true; apply(); } if (ready && X.RU && X.RU !== lastRU) { lastRU = X.RU; apply(); } for (const f of ticks) f(dt, t); };
  const ex = (id, desc) => ({ t: 'skin', kind: 'exklusiv', id, icon: SK[id].icon, name: SK[id].name, desc });
  const REW = [{ t: 'coins', n: 20 }, { t: 'coins', n: 30 }, ex('lichter', 'Bunte Lichterketten an allen Wänden. Bei Stromausfall flackern sie … von selbst.'), { t: 'coins', n: 40 }, ex('rotlicht', 'Rotes Licht. Blut sieht man darin kaum.'),
    { t: 'coins', n: 100, icon: '💰', desc: 'Der Nikolaus war in der Garage. Er ist nicht wieder rausgekommen.' }, ex('vhs', 'Alles sieht aus wie eine alte Videokassette.'), { t: 'coins', n: 60 }, ex('schnee', 'Es schneit in der Garage. Niemand weiß, woher.'),
    { t: 'coins', n: 80 }, ex('baum', 'Ein Weihnachtsbaum mit Geschenken am Tor. Der Stern dreht sich. Immer.'), ex('blaulampe', 'Kaltes blaues Licht.'), { t: 'coins', n: 100 }, ex('geschenke', 'Überall Geschenke. Was drin ist, willst du nicht wissen.'),
    ex('nachtsicht', 'Grünes Nachtsichtgerät – du siehst mehr. Er auch.'), { t: 'coins', n: 120 }, ex('gruenlampe', 'Grünes Licht.'), ex('blutmond', 'Alles rot wie unter einem Blutmond.'), { t: 'coins', n: 150 },
    ex('santa', 'Ruslan trägt Mütze und Rauschebart. Er jagt dich trotzdem.'), { t: 'coins', n: 200, icon: '💰' }, ex('krampus', 'Hörner, glühende Augen – Ruslan als Krampus.'), { t: 'coins', n: 250, icon: '💰' },
    ex('heiligabend', 'Das Hauptgeschenk: Lichterketten, Baum, Schnee, Geschenke und ein Weihnachtsmann, der dich jagt.')];
  const SHOP = [['rotlicht', 120], ['blaulampe', 120], ['gruenlampe', 120], ['vhs', 200], ['blutmond', 250], ['nachtsicht', 300]].map(([id, price]) => ({ id, name: SK[id].name, icon: SK[id].icon, price }));
  const grant = (id) => { if (!owned.includes(id)) owned.push(id); saveAll(); }, equip = (id) => { eqId = id; saveAll(); apply(); };
  const A = Advent.create({ key: 'fuenfnaechte', title: 'RUSLANS ADVENT', coinName: 'Münzen', coinIcon: '🪙',
    theme: { style: 'ps2', particles: 'ps2', music: 'horror', bg: 'radial-gradient(ellipse at 50% 20%,#2a1410,#0c0806 60%,#030202)', bgSolid: '#0c0806', text: '#e8dcc8', acc: '#d8a070', acc2: '#b01818', door: 'linear-gradient(170deg,#5a5048,#2e2824)', door2: 'linear-gradient(170deg,#3e3630,#1e1a16)' },
    rewards: REW, shop: SHOP, shopTitle: '🛒 Ruslans Werkbank (für deine Münzen)', waitText: 'Die Türchen sind noch zugeschraubt. Ab dem 1. Dezember.',
    getCoins: () => coins, addCoins: (n) => { coins += n; saveAll(); }, grant, equip, equipped: () => eqId, owns: (id) => owned.includes(id),
    buy: (id) => { const it = SHOP.find((s) => s.id === id); if (!it || coins < it.price) return false; coins -= it.price; grant(id); return true; },
    redeem: () => null, ownedList: () => [{ id: '', icon: '🏚️', name: 'Normal' }].concat(owned.filter((id) => SK[id]).map((id) => ({ id, icon: SK[id].icon, name: SK[id].name }))),
    invTitle: '🔧 Deine Garagen-Skins', equipText: ' ist jetzt aktiv!', invNote: 'Antippen zum Aktivieren. Jede überlebte Nacht gibt 25 Münzen.' });
  window.fnAdventCoins = (n) => { coins += n; saveAll(); };
  const st = document.getElementById('bStart'); if (st) { const b = A.button('🎄 ADVENTSKALENDER', 'mb'); b.style.cssText = 'margin-top:8px;color:#ffe0a0;border-color:#b01818;background:linear-gradient(90deg,rgba(80,10,10,.9),rgba(20,40,20,.9))'; st.insertAdjacentElement('afterend', b); }
})();
