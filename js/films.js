'use strict';
// Kurzfilme: Intro „Wie alles begann“, Carolina-Szene, Enden (Nina, Bernhard, Carolina, alles umsonst, Ruslan behält euch)
(function () {
  const T = THREE, $ = (id) => document.getElementById(id);
  const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new T.Vector3(x, y, z);
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
  let F = null, AC = null, MV = null;
  function au() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); MV = AC.createGain(); MV.gain.value = .8; MV.connect(AC.destination); } catch (e) { AC = null; } }
  function tone(f, d, o) { if (!AC) return; o = o || {}; const t = AC.currentTime + (o.delay || 0); const os = AC.createOscillator(), g = AC.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + d); os.connect(g); g.connect(MV); os.start(t); os.stop(t + d + .05); }
  let NB = null; function nz(d, o) { if (!AC) return; o = o || {}; if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = NB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = AC.currentTime + (o.delay || 0); const s = AC.createBufferSource(); s.buffer = NB; const fl = AC.createBiquadFilter(); fl.type = o.ft || 'lowpass'; fl.frequency.value = o.f || 900; const g = AC.createGain(); g.gain.setValueAtTime(o.vol || .3, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(g); g.connect(MV); s.start(t); s.stop(t + d + .05); }
  const SND = { boom: () => { tone(40, 1.2, { vol: .8, slide: .5 }); nz(1, { f: 200, vol: .7 }); }, splat: () => nz(.2, { f: 900, vol: .3 }), stab: () => { nz(.5, { f: 600, vol: .8 }); tone(70, .6, { vol: .6, slide: .5 }); }, splash: () => nz(1.4, { f: 1500, vol: .6 }), slam: () => { tone(60, .5, { vol: .7, slide: .6 }); nz(.4, { f: 400, vol: .7 }); }, lock: () => { nz(.12, { f: 3000, ft: 'highpass', vol: .4 }); tone(260, .15, { type: 'square', vol: .15, delay: .1 }); }, horn: () => { tone(220, 1.6, { type: 'sawtooth', vol: .25 }); tone(277, 1.6, { type: 'sawtooth', vol: .18 }); }, water: () => nz(3, { f: 700, vol: .5 }), scream: () => { tone(800, 1, { type: 'sawtooth', vol: .2, slide: .5 }); nz(.9, { f: 2500, vol: .25 }); }, drone: () => { tone(45, 6, { type: 'sawtooth', vol: .08, a: 1 }); tone(46.5, 6, { type: 'sawtooth', vol: .08, a: 1 }); }, step: () => nz(.15, { f: 300, vol: .4 }), gulp: () => { tone(110, .5, { vol: .5, slide: .35 }); nz(.35, { f: 300, vol: .35, delay: .1 }); } };
  function sayF(t, who, pitch) { const e = $('fsub'); e.textContent = (who ? who + ': ' : '') + t; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.pitch = pitch === undefined ? .1 : pitch; u.rate = .85; speechSynthesis.speak(u); } catch (e2) { /* egal */ } }
  const subOnce = (k, t, who, pitch, speak) => { if (F.done[k]) return; F.done[k] = 1; if (speak === false) $('fsub').textContent = t; else sayF(t, who, pitch); };
  // ---------- Außen-Set: riesiges Haus, Garten, Teich, lange Garage mit 3 Toren ----------
  function outdoor(sc) {
    sc.background = new T.Color(0x0a0f1c); sc.fog = new T.FogExp2(0x0a0f1c, .02);
    sc.add(new T.HemisphereLight(0x6a80b0, 0x1a140c, .55)); const moon = new T.DirectionalLight(0xc0d0ff, .9); moon.position.set(-30, 40, 20); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 120 }); sc.add(moon);
    const grassT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1e3a1a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2500; i++) { g.fillStyle = `hsl(${90 + Math.random() * 30},40%,${10 + Math.random() * 16}%)`; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 3); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(40, 40); t.encoding = T.sRGBEncoding; return t; })();
    const gr = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ map: grassT, roughness: .95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; sc.add(gr);
    // riesiges Haus (3 Stockwerke, Balkon)
    const house = new T.Group(); const wall = std(0xb8ae9a), roof = std(0x4a2a24), win = new T.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffb040, emissiveIntensity: .8 });
    const hb = new T.Mesh(new T.BoxGeometry(24, 16, 14), wall); hb.position.y = 8; hb.castShadow = hb.receiveShadow = true; house.add(hb);
    const rf = new T.Mesh(new T.ConeGeometry(17, 7, 4), roof); rf.position.y = 19.5; rf.rotation.y = Math.PI / 4; rf.scale.z = .6; house.add(rf);
    for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 6; i++) { const w = new T.Mesh(new T.PlaneGeometry(1.6, 2.2), win); w.position.set(-9 + i * 3.6, 3 + fl * 5, 7.02); house.add(w); }
    const bal = new T.Mesh(new T.BoxGeometry(6, .4, 2.5), std(0x6a6a6a)); bal.position.set(0, 11.6, 8.2); bal.castShadow = true; house.add(bal); for (let i = 0; i < 9; i++) { const r = new T.Mesh(new T.BoxGeometry(.08, 1.1, .08), std(0x2a2a2a)); r.position.set(-2.8 + i * .7, 12.3, 9.4); house.add(r); }
    house.position.set(0, 0, -12); sc.add(house);
    // Teich
    const pond = new T.Mesh(new T.CircleGeometry(5, 40), new T.MeshStandardMaterial({ color: 0x122a3a, roughness: .1, metalness: .4 })); pond.rotation.x = -Math.PI / 2; pond.position.set(-14, .03, 6); sc.add(pond);
    // lange Garage mit 3 Toren
    const gar = new T.Group(); const gw = std(0x6a645c); const gb = new T.Mesh(new T.BoxGeometry(60, 5, 14), gw); gb.position.y = 2.5; gb.castShadow = gb.receiveShadow = true; gar.add(gb); const gr2 = new T.Mesh(new T.BoxGeometry(61, .4, 15), std(0x2a2a2e)); gr2.position.y = 5.2; gar.add(gr2);
    const doors = []; for (let i = 0; i < 3; i++) { const d = new T.Mesh(new T.BoxGeometry(7, 3.6, .2), std(0x5a6068, { metalness: .5, roughness: .45 })); d.position.set(-18 + i * 18, 1.8, 7.05); gar.add(d); doors.push(d); }
    const small = new T.Mesh(new T.BoxGeometry(1.1, 2, .1), std(0x3a3e44, { metalness: .5 })); small.position.set(0, 1, 7.18); gar.add(small); const lamp = new T.PointLight(0xffd8a0, 1.2, 12); lamp.position.set(0, 4.2, 8.5); gar.add(lamp);
    gar.position.set(26, 0, 12); gar.rotation.y = -Math.PI / 2; sc.add(gar);
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), d = rnd(45, 100); const tr = new T.Group(); const trunk = new T.Mesh(new T.CylinderGeometry(.3, .4, 4, 8), std(0x3a2a1a)); trunk.position.y = 2; tr.add(trunk); const cr = new T.Mesh(new T.SphereGeometry(2.6, 10, 8), std(0x1a2e1a)); cr.position.y = 5.5; tr.add(cr); tr.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); sc.add(tr); }
    const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: 1500 }, () => rnd(-150, 150))), 3)), new T.PointsMaterial({ color: 0xffffff, size: .5 })); stars.position.y = 80; sc.add(stars);
    return { house, pond, gar, small, doors, door2W: () => { const p = V(0, 1, 7.3); gar.localToWorld(p); return p; } };
  }
  function kidsAt(sc, x, z) { const K = ['krueck', 'viktor', 'richard'].map((w, i) => { const k = CH.kid(w); k.g.position.set(x + i * 1.2, 0, z); sc.add(k.g); return k; }); return K; }
  function bloodBurst(sc, p, n) { const arr = []; for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.SphereGeometry(rnd(.03, .08), 6, 5), std(0x6a0000, { roughness: .3 })); m.position.copy(p); sc.add(m); arr.push({ m, v: V(rnd(-3, 3), rnd(1, 5), rnd(-3, 3)) }); } return arr; }
  // ---------- Filme ----------
  const FILMS = {
    intro(sc, cam) { const O = outdoor(sc); const K = kidsAt(sc, -2, 14); K.forEach((k) => k.g.rotation.y = Math.PI); const RU = CH.ruslan(); RU.g.position.set(0, 12, -3.6); RU.g.rotation.y = 0; sc.add(RU.g); const NI = CH.nina(); NI.g.position.set(-8, 0, 12); sc.add(NI.g);
      const apples = []; const blood = []; const doorW = O.door2W();
      return { dur: 35, update(t, dt) {
        // Äpfel werfen (0–6)
        if (t < 6) { subOnce('a', 'Es war einmal … drei Kinder und ein Korb voller Äpfel.', null, 1, false); K.forEach((k, i) => { k.anim('idle', dt); k.arms[1].a.rotation.x = -Math.abs(Math.sin(t * 3 + i)) * 2.4; }); if (Math.random() < dt * 3) { const a = CH.apple(); const k = K[Math.floor(Math.random() * 3)]; a.g.position.copy(k.g.position).add(V(0, 1.4, 0)); sc.add(a.g); apples.push({ a, v: V(rnd(-2, 2), rnd(7, 9), -rnd(9, 11)) }); } }
        for (const p of apples) { if (p.dead) continue; p.v.y -= 9.8 * dt; p.a.g.position.addScaledVector(p.v, dt); if (p.a.g.position.z < -4.8 || p.a.g.position.y < 0) { p.dead = 1; SND.splat(); p.a.g.visible = false; } }
        // Ruslan auf dem Balkon (6–9), Heldenlandung (9–10.5)
        if (t > 6 && t < 9) { subOnce('b', 'WER WIRFT DA ÄPFEL AUF MEIN HAUS?!', 'Ruslan', .05); RU.anim('idle', dt); }
        if (t >= 9 && t < 10.4) { const u = (t - 9) / 1.4; RU.g.position.set(0, 12 * (1 - u * u) + Math.sin(u * Math.PI) * 2, lerp(-3.6, 4, u)); RU.g.rotation.x = -u * .3; }
        if (t >= 10.4 && !F.done.land) { F.done.land = 1; SND.boom(); F.shake = 1.2; RU.g.position.set(0, 0, 4); RU.g.rotation.x = 0; RU.legs.forEach((l) => l.l.rotation.x = -1.1); RU.legs.forEach((l) => l.k.rotation.x = 1.6); RU.hips.position.y = .9; RU.arms[1].a.rotation.x = -.4; RU.arms[0].a.rotation.z = .6; }
        if (t > 10.4 && t < 11.6) { /* Heldenpose halten */ }
        // Nina stellt sich dazwischen (11.6–15)
        if (t >= 11.6 && t < 15) { const u = ease((t - 11.6) / 1.6); RU.anim('walk', dt, .6); RU.g.position.z = lerp(4, 8, u); NI.g.position.set(lerp(-8, -1, u), 0, lerp(12, 10.2, u)); NI.anim(u < 1 ? 'walk' : 'idle', dt); NI.g.rotation.y = Math.PI; subOnce('c', 'Ruslan, nicht! Es sind doch nur Kinder!', 'Nina', 1.6); }
        // Besen (15–18): Ruslan nimmt ihn und sticht – Kamera zeigt die Kinder
        if (t >= 15 && t < 18) { if (!F.done.stab && t > 16.2) { F.done.stab = 1; SND.stab(); SND.scream(); F.red = 1; blood.push(...bloodBurst(sc, V(-1, 1.5, 10.3), 30)); NI.broom.parent.remove(NI.broom); RU.arms[1].e.add(NI.broom); NI.broom.position.set(0, -.35, .05); } if (t > 16.2) { NI.g.rotation.x = -.25; NI.head.rotation.x = -.6; } subOnce('d', 'Die drei Kinder können nicht wegschauen.', null, 1, false); }
        for (const b of blood) { b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); if (b.m.position.y < .02) { b.m.position.y = .02; b.v.set(0, 0, 0); } }
        // in den Teich werfen (18–20.5)
        if (t >= 18 && t < 20.5) { const u = (t - 18) / 2.5; NI.g.position.set(lerp(-1, -14, u), Math.sin(u * Math.PI) * 6, lerp(10.2, 6, u)); NI.g.rotation.z = u * 6; if (u > .95 && !F.done.spl) { F.done.spl = 1; SND.splash(); NI.g.visible = false; } }
        // Ruslan rennt auf die Kinder zu, sie rennen in die Garage (20.5–27)
        if (t >= 20.5 && t < 27) { subOnce('e', 'LAUFT!', 'Richard', 1.2); const u = ease((t - 20.5) / 5.5); K.forEach((k, i) => { const p0 = V(-2 + i * 1.2, 0, 14); k.g.position.copy(p0.lerp(doorW, u)); k.g.rotation.y = Math.atan2(doorW.x - (-2 + i * 1.2), doorW.z - 14); k.anim('run', dt, 1); if (u > .95) k.g.visible = false; }); const ur = ease((t - 21.5) / 5.5); RU.g.position.set(lerp(0, doorW.x - 2, ur), 0, lerp(8, doorW.z, ur)); RU.g.rotation.y = Math.atan2(doorW.x - 0, doorW.z - 8); RU.anim('run', dt, 1); if (Math.random() < dt * 4) SND.step(); }
        if (t >= 27 && !F.done.sl) { F.done.sl = 1; RU.g.visible = false; SND.slam(); setTimeout(SND.lock, 700); }
        if (t >= 27.5 && t < 31) subOnce('f', 'Ruslan hat abgeschlossen. Von innen.', null, 1, false);
        if (t >= 31) { $('ftitle').textContent = '5 NÄCHTE MIT RUSLAN'; $('ftitle').style.opacity = 1; subOnce('g', '', null, 1, false); }
        // Kamera
        let cp, cl; if (t < 6) { cp = V(-6 + t * .4, 2, 22); cl = V(0, 6, -6); } else if (t < 9) { cp = V(2, 9, 10); cl = V(0, 13, -3.6); } else if (t < 11.6) { cp = V(-6, 2.5, 13); cl = RU.g.position.clone().add(V(0, 2, 0)); } else if (t < 15) { cp = V(-6, 2.4, 16); cl = V(-1, 1.5, 9); } else if (t < 16.2) { cp = V(-1.5, 1.9, 13); cl = V(-1, 1.6, 10); } else if (t < 18) { cp = V(-1, 1.3, 16.2); cl = V(-1, 1.3, 14); } else if (t < 20.5) { cp = V(-8, 4, 16); cl = NI.g.position.clone(); } else if (t < 27) { cp = V(5, 2.5, 20); cl = K[1].g.position.clone().add(V(0, 1, 0)); } else { cp = doorW.clone().add(V(-4, 1.8, 0)); cl = doorW.clone(); }
        return [cp, cl]; } };
    },
    caroScene(sc, cam) { sc.background = new T.Color(0x000000); sc.fog = new T.FogExp2(0x000000, .12); sc.add(new T.HemisphereLight(0x302020, 0x000000, .4)); const sp = new T.SpotLight(0xffe0c0, 3, 14, .6, .5, 1.5); sp.position.set(0, 4, 0); sp.castShadow = true; sc.add(sp); sp.target.position.set(0, 0, 0); sc.add(sp.target);
      const fl = new T.Mesh(new T.PlaneGeometry(20, 20), std(0x2a2622)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl); const tb = new T.Mesh(new T.BoxGeometry(3.5, .9, 2), std(0x6a6e72, { metalness: .6, roughness: .4 })); tb.position.y = .45; tb.castShadow = true; sc.add(tb);
      const C2 = CH.carolina(); C2.g.position.set(0, .95, 0); C2.g.rotation.set(-Math.PI / 2, 0, Math.PI / 2); C2.g.scale.setScalar(.7); sc.add(C2.g); const RU = CH.ruslan(); RU.g.position.set(1.2, 0, 1.6); RU.g.rotation.y = Math.PI * .85; sc.add(RU.g);
      const syr = new T.Group(); const barrel = new T.Mesh(new T.CylinderGeometry(.09, .09, .7, 12), new T.MeshStandardMaterial({ color: 0xe8e8f0, transparent: true, opacity: .55, roughness: .1 })); barrel.rotation.z = Math.PI / 2; syr.add(barrel); const fat = new T.Mesh(new T.CylinderGeometry(.08, .08, .01, 12), std(0xe8d090)); fat.rotation.z = Math.PI / 2; syr.add(fat); const needle = new T.Mesh(new T.CylinderGeometry(.008, .008, .35, 6), std(0xcccccc, { metalness: .8 })); needle.rotation.z = Math.PI / 2; needle.position.x = .5; syr.add(needle); RU.arms[0].e.add(syr); syr.position.set(0, -.42, .2); syr.rotation.y = Math.PI / 2;
      return { dur: 11, update(t, dt) { RU.anim('idle', dt); RU.arms[0].a.rotation.x = -1.1 + Math.sin(t * 2) * .1; const u = Math.min(1, t / 6); fat.scale.y = 1 + u * 60; fat.position.x = -.35 + u * .3; C2.torso.scale.set(1 - u * .25, 1, 1 - u * .25); if (Math.random() < dt * 2) nz(.3, { f: 300, vol: .2 }); subOnce('a', 'Du siehst Ruslan an einem Tisch. Darauf: die wahre Carolina. Gefesselt.', null, 1, false); if (t > 3.5) subOnce('b', 'Ich brauche es zum Überleben.', 'Ruslan', .05); if (t > 8) { if (!F.done.fade) { F.done.fade = 1; RU.g.traverse((o) => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map((m) => Object.assign(m.clone(), { transparent: true })) : Object.assign(o.material.clone(), { transparent: true }); }); } const op = Math.max(0, 1 - (t - 8) / 2); RU.g.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.opacity = op; }); }); subOnce('c', '… und er ist weg. Einfach weg.', null, 1, false); }
        return [V(-3.6, 2.7, 3.4), V(.5, 1.7, .8)]; } };
    },
    nina(sc, cam, dead) { const O = outdoor(sc); const NI = CH.nina(); NI.g.position.set(-14, -1.5, 6); sc.add(NI.g); const WA = CH.walross(); WA.g.position.set(-14, -1, 7.5); WA.g.scale.setScalar(1.6); sc.add(WA.g); const K = kidsAt(sc, 30, -14); K.forEach((k) => { k.g.rotation.y = Math.PI / 2; });
      const water = new T.Mesh(new T.BoxGeometry(14.2, 1, 60.2), new T.MeshStandardMaterial({ color: 0x2a5a7a, transparent: true, opacity: .75, roughness: .1, metalness: .3 })); water.position.set(26, 0, 12); water.scale.y = .01; sc.add(water); const tomb = new T.Mesh(new T.BoxGeometry(1.2, 1.6, .3), std(0x7a7a7a)); tomb.position.set(-10, .8, 10); tomb.visible = false; sc.add(tomb);
      return { dur: 24, update(t, dt) { NI.anim(t > 4 && t < 9 ? 'walk' : 'idle', dt); K.forEach((k) => k.anim('idle', dt));
        if (t < 4) { NI.g.position.y = lerp(-1.5, 0, ease(t / 3)); WA.g.position.y = lerp(-1, 0, ease((t - 1) / 2)); subOnce('a', 'Im Teich bewegt sich etwas. Nina erwacht.', null, 1, false); if (!F.done.s) { F.done.s = 1; SND.splash(); } }
        if (t >= 4 && t < 9) { const u = ease((t - 4) / 5); subOnce('b', 'Ich hole euch da raus, Kinder!', 'Nina', 1.6); const p = V(lerp(-14, 18, u), 0, lerp(7.5, 12, u)); WA.g.position.copy(p); WA.g.rotation.y = Math.PI / 2; NI.g.position.copy(p).add(V(0, .9, 0)); NI.g.rotation.y = Math.PI / 2; }
        if (t >= 9 && t < 13) { NI.g.visible = false; WA.g.visible = false; subOnce('c', 'Nina reitet auf dem Walross in den Keller – und schaltet die alte Spülmaschine an.', null, 1, false); if (!F.done.w) { F.done.w = 1; SND.water(); } }
        if (t >= 13) { water.scale.y = Math.min(5.2, (t - 13) * 1.2); water.position.y = water.scale.y / 2; if (Math.random() < dt * 2) SND.water(); subOnce('d', 'Wasser schießt aus allen Ritzen. Keller, Garage, Dachboden – alles läuft voll.', null, 1, false); }
        if (t >= 19) { tomb.visible = !!dead; subOnce('e', dead ? 'Nina ist diesmal endgültig gestorben. Sie war eine Heldin.' : 'Nina starb als Heldin.', null, 1, false); $('ftitle').textContent = dead ? 'NINA – DIESMAL WIRKLICH' : 'NINA STARB ALS HELDIN'; $('ftitle').style.opacity = 1; }
        let cp, cl; if (t < 4) { cp = V(-8, 2.2, 14); cl = NI.g.position.clone().add(V(0, 1, 0)); } else if (t < 9) { cp = V(lerp(-6, 10, (t - 4) / 5), 3, 20); cl = WA.g.position.clone(); } else if (t < 13) { cp = V(14, 6, 30); cl = V(26, 2, 12); } else { cp = V(10, 9, 34); cl = V(26, 2, 10); } return [cp, cl]; } };
    },
    dumb(sc, cam) { const O = outdoor(sc); void O; const K = kidsAt(sc, -2, 14); const BE = CH.bernhard(); BE.g.scale.setScalar(14); BE.g.position.set(0, 30, -90); sc.add(BE.g); const ropes = []; for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.CylinderGeometry(.6, .9, 1, 8), std(0xc89a88)); sc.add(r); ropes.push({ r, a: i }); } const WAL = []; for (let i = 0; i < 6; i++) { const w = CH.walross(); w.g.position.set(rnd(-30, 30), 0, 20); sc.add(w.g); WAL.push({ w, v: V(rnd(-2, 2), rnd(14, 18), -rnd(18, 22)), t: rnd(0, 2) }); }
      return { dur: 20, update(t, dt) { K.forEach((k, i) => { k.anim('idle', dt); k.arms[0].a.rotation.x = k.arms[1].a.rotation.x = t < 4 ? -2.6 + Math.sin(t * 8 + i) * .3 : 0; }); if (t < 4) subOnce('a', 'FREI! Wir sind entkommen!', 'Viktor', 1.2);
        if (t >= 4) { subOnce('b', '… aber am Himmel erscheint Bernhard. Er zieht die ganze Erde mit seinen Speckrollen in seinen Bauch.', null, 1, false); if (!F.done.d) { F.done.d = 1; SND.drone(); } const pull = (t - 4) * .6; ropes.forEach((o, i) => { const end = V(Math.cos(i) * 40, 0, 10 + Math.sin(i) * 20); const st = BE.g.position.clone().add(V(0, 26, 18)); const mid = st.clone().lerp(end, .5); o.r.position.copy(mid); o.r.scale.y = st.distanceTo(end); o.r.lookAt(end); o.r.rotateX(Math.PI / 2); }); sc.rotation.x = Math.min(.5, pull * .04); }
        if (t >= 8) { subOnce('c', 'Die Walrosse versuchen ihn aufzuhalten!', null, 1, false); if (!F.done.h) { F.done.h = 1; SND.horn(); } for (const w of WAL) { if (t - 8 < w.t) continue; w.v.y -= 6 * dt; w.w.g.position.addScaledVector(w.v, dt); w.w.g.rotation.x += dt * 3; if (w.w.g.position.z < -70 && !w.b) { w.b = 1; w.v.multiplyScalar(-.4); SND.splat(); } } }
        if (t >= 14) { subOnce('d', 'Es klappt nicht. Es war alles umsonst.', null, 1, false); $('ftitle').textContent = 'ALLES UMSONST'; $('ftitle').style.opacity = 1; }
        return [V(-2, 3, 26), V(0, t < 4 ? 2 : 20, t < 4 ? 14 : -60)]; } };
    },
    bernhard(sc, cam) { outdoor(sc); const K = kidsAt(sc, 0, 30); K.forEach((k) => k.g.rotation.y = Math.PI); const bur = new T.Group(); const b1 = new T.Mesh(new T.CylinderGeometry(.18, .2, .08, 16), std(0xc88a3a)); bur.add(b1); const pat = new T.Mesh(new T.CylinderGeometry(.19, .19, .05, 16), std(0x5a2a10)); pat.position.y = .06; bur.add(pat); const b2 = new T.Mesh(new T.SphereGeometry(.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd89a4a)); b2.position.y = .09; bur.add(b2); bur.position.set(1.2, .05, 27); sc.add(bur);
      const BE = CH.bernhard(); BE.g.scale.setScalar(4); BE.g.position.set(0, 0, 6); sc.add(BE.g); const ropes = []; for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.CylinderGeometry(.12, .16, 1, 8), std(0xc89a88)); sc.add(r); ropes.push(r); } const WAL = []; for (let i = 0; i < 5; i++) { const w = CH.walross(); w.g.position.set(rnd(-20, 20), 0, 40); sc.add(w.g); WAL.push({ w, v: V(rnd(-1, 1), rnd(8, 11), -rnd(10, 13)), t: rnd(0, 1.5) }); }
      return { dur: 21, update(t, dt) { K.forEach((k) => k.anim(t > 15 ? 'run' : 'idle', dt));
        if (t < 4) subOnce('a', 'Draußen! Durch den Keller! … Und da liegt ein Burger auf dem Boden.', null, 1, false);
        if (t >= 4 && !F.done.h) { F.done.h = 1; SND.horn(); subOnce('b', 'Ein Horn. Die Walrosse fliegen heran, um Bernhard zu vernichten!', null, 1, false); }
        if (t >= 4.5) for (const w of WAL) { if (t - 4.5 < w.t) continue; w.v.y -= 7 * dt; w.w.g.position.addScaledVector(w.v, dt); w.w.g.rotation.x += dt * 4; if (w.w.g.position.z < 10 && !w.b) { w.b = 1; w.v.set(rnd(-6, 6), 6, 8); SND.splat(); } }
        if (t >= 10) subOnce('c', 'Sie scheitern. Alle.', null, 1, false);
        if (t >= 12) { subOnce('d', 'Bernhard der Verschlucker hat Hunger.', null, 1, false); const u = ease((t - 13) / 5); const belly = BE.g.position.clone().add(V(0, 7.4, 5)); ropes.forEach((r, i) => { const k = K[i % 3]; const end = k.g.position.clone().add(V(0, 1, 0)); const mid = belly.clone().lerp(end, .5); r.position.copy(mid); r.scale.y = belly.distanceTo(end); r.lookAt(end); r.rotateX(Math.PI / 2); }); K.forEach((k, i) => { k.g.position.lerp(belly, u * .04); if (u > .9) k.g.visible = false; }); if (t > 18 && !F.done.g) { F.done.g = 1; SND.gulp(); } }
        if (t >= 18.5) { $('ftitle').textContent = 'DAS VERSCHLUCKER-ENDE'; $('ftitle').style.opacity = 1; }
        return [t < 4 ? V(2.5, 1.2, 29.5) : V(-6, 4, 40), t < 4 ? bur.position.clone() : V(0, 5, 10)]; } };
    },
    caro(sc, cam) { outdoor(sc); const K = kidsAt(sc, -1, 30); const C2 = CH.carolina(); C2.g.position.set(1, 0, 27); sc.add(C2.g);
      return { dur: 15, update(t, dt) { K.forEach((k) => k.anim('idle', dt)); C2.anim(t > 5 && t < 9 ? 'walk' : 'idle', dt, .6);
        if (t < 4) subOnce('a', 'Ihr seid draußen. Mit Carolina. Sie dreht sich langsam zu euch um.', null, 1, false);
        if (t >= 4 && t < 9) { C2.g.rotation.y = Math.PI; C2.head.rotation.z = Math.sin(t * 20) * .2; C2.g.position.z = lerp(27, 29, ease((t - 5) / 4)); subOnce('b', 'Ihr wart so nett zu mir. Jetzt bin ich nett zu euch.', 'Carolina', .4); }
        if (t >= 9) { F.black = Math.min(1, (t - 9) / .8); subOnce('c', 'Sie kettet dich an den Tisch. Du hörst Schläuche. Und Spritzen. Dann nichts mehr.', null, 1, false); if (!F.done.s && t > 10) { F.done.s = 1; SND.scream(); nz(2, { f: 300, vol: .3 }); } }
        if (t >= 12) { $('ftitle').textContent = 'DAS CAROLINA-ENDE'; $('ftitle').style.opacity = 1; }
        return [V(-1, 1.5, 33.5), C2.g.position.clone().add(V(0, 2, 0))]; } };
    },
    over(sc, cam) { const O = outdoor(sc); void O; const RU = CH.ruslan(); RU.g.position.set(15.5, 0, 12); RU.g.rotation.y = -Math.PI / 2; sc.add(RU.g);
      return { dur: 12, update(t, dt) { RU.anim('idle', dt); if (t < 6) subOnce('a', 'Fünf Nächte sind vorbei. Niemand ist rausgekommen.', null, 1, false); if (t > 4) subOnce('b', 'Morgen bringe ich euch Frühstück. Vielleicht.', 'Ruslan', .05); if (t > 8) { $('ftitle').textContent = 'RUSLAN BEHÄLT EUCH'; $('ftitle').style.opacity = 1; } return [V(8, 2.2, 20), V(15.5, 2.4, 12)]; } };
    }
  };
  FILMS.ninaDead = (sc, cam) => FILMS.nina(sc, cam, true);
  // ---------- Abspielen ----------
  window.FILM = {
    play(kind, R, done) { au(); if (AC && AC.state === 'suspended') AC.resume(); const sc = new T.Scene(); const cam = new T.PerspectiveCamera(50, (innerWidth / innerHeight), .05, 400); const def = FILMS[kind](sc, cam); F = { kind, R, sc, cam, def, done, t: 0, doneK: false, shake: 0, red: 0, black: 0 }; F.done = {}; F.cb = done; $('film').classList.remove('hide'); $('ftitle').style.opacity = 0; $('ftitle').textContent = ''; $('fsub').textContent = ''; this.resize(); },
    update(dt) { if (!F) return; F.t += dt; const r = F.def.update(F.t, dt); if (r) { F.cam.position.copy(r[0]); F.shake = Math.max(0, F.shake - dt * 1.5); F.cam.position.add(V(rnd(-1, 1) * F.shake * .2, rnd(-1, 1) * F.shake * .2, 0)); F.cam.lookAt(r[1]); }
      $('ffade').style.opacity = Math.max(F.t < .6 ? 1 - F.t / .6 : 0, F.t > F.def.dur - 1 ? (F.t - (F.def.dur - 1)) : 0, F.black || 0); F.red = Math.max(0, F.red - dt * 1.2); $('fred').style.opacity = F.red;
      F.R.render(F.sc, F.cam); if (F.t >= F.def.dur) this.end(); },
    skip() { if (F) this.end(); },
    get t() { return F ? F.t : 0; },
    end() { if (!F) return; const cb = F.cb; try { speechSynthesis.cancel(); } catch (e) { /* egal */ } F = null; $('film').classList.add('hide'); if (cb) cb(); },
    resize() { if (!F) return; const w = window.visualViewport ? visualViewport.width : innerWidth, h = window.visualViewport ? visualViewport.height : innerHeight; F.cam.aspect = w / h; F.cam.updateProjectionMatrix(); }
  };
})();
