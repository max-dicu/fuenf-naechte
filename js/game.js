'use strict';
// 5 NÄCHTE MIT RUSLAN – Spiellogik
(function () {
  const T = THREE, $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const DEBUG = /debug/.test(location.search);
  const isTouch = matchMedia('(pointer:coarse)').matches;
  // ---------- Renderer (scharf, nicht verzerrt) ----------
  const canvas = $('c');
  const R = new T.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.background = new T.Color(0x010101); scene.fog = new T.Fog(0x050506, 2, 32); scene.background = new T.Color(0x050506);
  // ---------- Düsterer Bildfilter (wie Richards): kleinere Auflösung, Körnung, Vignette, kalte entsättigte Farben ----------
  // ---------- Bildfilter wie in Richards Spiel: niedrige Auflösung, wackelnde Ecken (PS1), Dithering, Farbstufen, Körnung, Zeilen, Vignette ----------
  const POST = window.POST = (() => { const rt = new T.WebGLRenderTarget(2, 2, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); rt.texture.encoding = T.sRGBEncoding;
    const mat = new T.ShaderMaterial({ uniforms: { t: { value: null }, time: { value: 0 }, res: { value: new T.Vector2(1, 1) }, red: { value: 0 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D t; uniform float time, red; uniform vec2 res; varying vec2 vUv; float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec2 uv = vUv; float ca = .0007 + red * .006; vec3 c = vec3(texture2D(t, uv + vec2(ca, 0.)).r, texture2D(t, uv).g, texture2D(t, uv - vec2(ca, 0.)).b); float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, .72); c *= vec3(.96, .98, 1.02); c = (c - .5) * 1.12 + .5; c = max(c, 0.); vec2 q = uv - .5; c *= smoothstep(.95, .25, length(q * vec2(1.15, 1.))); c += (hs(uv * res + fract(time) * 71.) - .5) * .035; c = mix(c, vec3(c.r * 1.4 + .08, c.g * .2, c.b * .2), red); gl_FragColor = vec4(c, 1.); }' });
    const ps = new T.Scene(); ps.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat)); const pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return { mat, resize(w, h) { const pr = Math.min(window.devicePixelRatio || 1, 1.5); rt.setSize(Math.max(2, Math.floor(w * pr)), Math.max(2, Math.floor(h * pr))); mat.uniforms.res.value.set(rt.width, rt.height); }, render(sc, cam, time) { mat.uniforms.time.value = time || 0; R.setRenderTarget(rt); R.render(sc, cam); R.setRenderTarget(null); mat.uniforms.t.value = rt.texture; R.render(ps, pc); } }; })();
  const camera = new T.PerspectiveCamera(72, 1, .05, 300);
  function resize() { const w = (window.visualViewport ? visualViewport.width : innerWidth) | 0, h = (window.visualViewport ? visualViewport.height : innerHeight) | 0; R.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.6 : 2)); R.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); if (window.POST) POST.resize(w, h); if (window.FILM) FILM.resize(w, h); }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); if (window.visualViewport) visualViewport.addEventListener('resize', resize); resize();
  scene.add(new T.HemisphereLight(0x3a4050, 0x080604, .14));
  const flash = new T.SpotLight(0xfff2d8, 1.15, 24, .55, .5, 1.7); flash.castShadow = !isTouch; flash.shadow.mapSize.set(512, 512); camera.add(flash); flash.position.set(.15, -.12, 0); flash.target.position.set(0, 0, -1); camera.add(flash.target); scene.add(camera);
  // ---------- Speicher / Einstellungen ----------
  const SKEY = 'fuenfnaechte-v1'; let SV = { best: {}, wins: [], set: { sens: 1, vol: .8 }, name: '' }; try { Object.assign(SV, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { /* neu */ }
  const save = () => { try { localStorage.setItem(SKEY, JSON.stringify(SV)); } catch (e) { /* voll */ } };
  const DIFF = [{ n: 'LEICHT', keys: 2, day: 600, spd: .82, hear: .8 }, { n: 'NORMAL', keys: 3, day: 480, spd: 1, hear: 1 }, { n: 'SCHWER', keys: 4, day: 390, spd: 1.12, hear: 1.2 }, { n: 'ALBTRAUM', keys: 5, day: 300, spd: 1.22, hear: 1.4 }];
  const S = { state: 'menu', diff: 1, day: 1, dayT: 0, power: true, powerT: 60, inv: { keys: 0, hammer: false }, taken: {}, locks: { main: 0, keller: 0 }, secret: false, caro: false, caroSeen: false, t: 0, toastT: 0, hb: 0, slow: 0, net: null, host: true, bots: 0 };
  // ---------- Welt ----------
  let built = false;
  function buildWorld() { if (built) return; built = true; W.build(scene, S.diff); }
  // ---------- Spieler ----------
  const P = { x: 11, y: 0, z: 4, yaw: Math.PI, pitch: 0, vy: 0, crouch: false, run: false, stam: 1, flash: true, ground: true, climb: null, who: 'richard', walkT: 0 };
  const PR = .28;
  function groundAt(x, z, yMax) { let h = -50; for (const b of W.boxes) { if (b.y1 <= yMax + .001 && b.y1 > h && x > b.x0 - .12 && x < b.x1 + .12 && z > b.z0 - .12 && z < b.z1 + .12) h = b.y1; } return h; }
  function collide(o, r, feet, hgt, step) { for (const b of W.boxes) { if (b.y1 <= feet + step || b.y0 >= feet + hgt) continue; const cx = clamp(o.x, b.x0, b.x1), cz = clamp(o.z, b.z0, b.z1); const dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; if (d2 > 1e-8) { const d = Math.sqrt(d2); o.x += dx / d * (r - d); o.z += dz / d * (r - d); } else { const l = o.x - b.x0, rr = b.x1 - o.x, t = o.z - b.z0, bb = b.z1 - o.z, m = Math.min(l, rr, t, bb); if (m === l) o.x = b.x0 - r; else if (m === rr) o.x = b.x1 + r; else if (m === t) o.z = b.z0 - r; else o.z = b.z1 + r; } } }
  function los(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz), n = Math.ceil(L / .35); for (let i = 1; i < n; i++) { const k = i / n, x = ax + dx * k, y = ay + dy * k, z = az + dz * k; for (const b of W.boxes) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1) return false; } return true; }
  const areaOf = (o) => W.areaAt(o.x, o.y, o.z);
  // ---------- Eingabe ----------
  const keys = {}; let useEdge = false, useHold = false, mouseLock = false;
  addEventListener('keydown', (e) => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; keys[e.code] = true; if (!e.repeat) { if (e.code === 'KeyE') { useEdge = true; } if (e.code === 'KeyF' && S.state === 'play') toggleFlash(); if (e.code === 'KeyM' && S.state === 'play') HAND.toggle(); if (e.code === 'KeyC' || e.code === 'ControlLeft') { P.crawl = false; P.crouch = !P.crouch; } if (e.code === 'KeyX' || e.code === 'KeyV') { P.crawl = !P.crawl; P.crouch = P.crawl; } if ((e.code === 'Escape' || e.code === 'KeyP') && S.state === 'play') pause(); else if ((e.code === 'Escape' || e.code === 'KeyP') && S.state === 'pause') resume(); if (S.state === 'film' && (e.code === 'Space' || e.code === 'Escape')) FILM.skip(); } });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  canvas.addEventListener('click', () => { if (S.state === 'play' && !isTouch && !mouseLock) try { canvas.requestPointerLock(); } catch (e) { /* egal */ } });
  document.addEventListener('pointerlockchange', () => { mouseLock = document.pointerLockElement === canvas; if (!mouseLock && S.state === 'play' && !isTouch) pause(); });
  addEventListener('mousemove', (e) => { if (!mouseLock || S.state !== 'play') return; P.yaw -= e.movementX * .0022 * SV.set.sens; P.pitch = clamp(P.pitch - e.movementY * .0022 * SV.set.sens, -1.4, 1.4); });
  function toggleFlash() { P.flash = !P.flash; snd.click(); }
  // ---------- In der Hand: Taschenlampe (rechts) und Karte (links, M zum Hochnehmen) ----------
  const HAND = (() => { const fl = new T.Group(); const bodyM = new T.MeshStandardMaterial({ color: 0x1e1e22, metalness: .6, roughness: .4 }); const b1 = new T.Mesh(new T.CylinderGeometry(.022, .02, .2, 12), bodyM); b1.rotation.x = Math.PI / 2; fl.add(b1); const hd = new T.Mesh(new T.CylinderGeometry(.034, .024, .06, 14), bodyM); hd.rotation.x = Math.PI / 2; hd.position.z = -.12; fl.add(hd); const lens = new T.Mesh(new T.CircleGeometry(.03, 14), new T.MeshBasicMaterial({ color: 0xfff4d0 })); lens.position.z = -.151; lens.rotation.y = Math.PI; fl.add(lens); const hand = new T.Mesh(new T.BoxGeometry(.07, .06, .1), new T.MeshLambertMaterial({ color: 0xe0b48c })); hand.position.set(0, -.03, .02); fl.add(hand); fl.position.set(.2, -.2, -.36); camera.add(fl);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 400; const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; const map = new T.Group(); const paper = new T.Mesh(new T.PlaneGeometry(.2, .3125), new T.MeshBasicMaterial({ map: tex, color: 0xa49a88 })); map.add(paper); camera.add(map);
    let up = false, k = 0, drawT = 0; const AR = { garage: [0, 0, W.GW, 110], keller: [-8, 26, 22, 104], tief: [-16, 36, -8, 50], dach: [0, 60, W.GW, 110] };
    function draw() { const g2 = cv.getContext('2d'); g2.fillStyle = '#d8ccb0'; g2.fillRect(0, 0, 256, 400); g2.fillStyle = 'rgba(120,90,50,.15)'; for (let i = 0; i < 300; i++) g2.fillRect(Math.random() * 256, Math.random() * 400, 2, 2);
      const area = areaOf(P), a = AR[area] || AR.garage, ly = area === 'keller' ? -4 : area === 'tief' ? -8 : area === 'dach' ? W.DY || 4.5 : 0; const w = a[2] - a[0], h = a[3] - a[1], sc = Math.min(236 / w, 9), vh = 360 / sc, z0 = h > vh ? clamp(P.z - vh / 2, a[1], a[3] - vh) : a[1], ox = 128 - w * sc / 2, oy = 30 + Math.max(0, (360 - h * sc) / 2); const X = (x) => ox + (x - a[0]) * sc, Y = (z) => oy + (z - z0) * sc; g2.save(); g2.beginPath(); g2.rect(0, 28, 256, 364); g2.clip();
      g2.fillStyle = '#3a2a1a'; g2.font = 'bold 18px Georgia'; g2.textAlign = 'center'; g2.fillText({ garage: 'GARAGE', keller: 'KELLER', tief: 'TIEFER KELLER', dach: 'DACHBODEN' }[area], 128, 22);
      g2.strokeStyle = '#3a2a1a'; g2.lineWidth = 2; g2.strokeRect(X(a[0]), Y(a[1]), w * sc, h * sc); g2.fillStyle = 'rgba(60,45,30,.6)'; g2.font = '10px Georgia'; for (let zz = Math.ceil(a[1] / 10) * 10; zz < a[3]; zz += 10) g2.fillText(zz + 'm', X(a[0]) - 14 < 4 ? X(a[2]) + 12 : X(a[0]) - 14, Y(zz) + 3);
      for (const b of W.boxes) { if (b.y1 < ly + .3 || b.y0 > ly + 1.6 || b.x1 < a[0] - .5 || b.x0 > a[2] + .5 || b.z1 < a[1] - .5 || b.z0 > a[3] + .5) continue; g2.fillStyle = b.tag === 'pipes' ? 'rgba(90,80,70,.75)' : b.tag === 'veh' ? 'rgba(40,90,40,.6)' : 'rgba(60,45,30,.55)'; g2.fillRect(X(b.x0), Y(b.z0), Math.max(1, (b.x1 - b.x0) * sc), Math.max(1, (b.z1 - b.z0) * sc)); }
      for (const z of (W.hz || [])) if (Math.abs(z.y - ly) < 1) { g2.strokeStyle = '#2a6a2a'; g2.lineWidth = 1; g2.setLineDash([3, 2]); g2.strokeRect(X(z.x0), Y(z.z0), (z.x1 - z.x0) * sc, (z.z1 - z.z0) * sc); g2.setLineDash([]); }
      const dot = (o, col, arrow) => { const x = X(o.x), y = Y(o.z); g2.fillStyle = col; if (arrow) { const yw = o.yaw; g2.save(); g2.translate(x, y); g2.rotate(Math.atan2(-Math.sin(yw), -Math.cos(yw)) + Math.PI / 2); g2.beginPath(); g2.moveTo(9, 0); g2.lineTo(-6, -6); g2.lineTo(-3, 0); g2.lineTo(-6, 6); g2.closePath(); g2.fill(); g2.restore(); } else { g2.beginPath(); g2.arc(x, y, 5, 0, 7); g2.fill(); } };
      if (S.net) for (const o of OTHERS.values()) if (!o.bot && areaOf(o) === area) dot(o, '#2a5ac0', false);
      dot(P, '#c01818', true); g2.restore(); g2.fillStyle = '#d8ccb0'; g2.fillRect(0, 0, 256, 28); g2.fillStyle = '#3a2a1a'; g2.font = 'bold 18px Georgia'; g2.fillText({ garage: 'GARAGE', keller: 'KELLER', tief: 'TIEFER KELLER', dach: 'DACHBODEN' }[area], 128, 22); g2.font = '12px Georgia'; g2.fillText(S.net ? 'Rot = du · Blau = Freunde' : 'Rot = du', 128, 392); tex.needsUpdate = true; }
    return { toggle() { up = !up; snd.click(); }, get up() { return up; }, update(dt) { const vis = S.state === 'play'; fl.visible = vis; map.visible = vis; if (!vis) return; k += ((up ? 1 : 0) - k) * Math.min(1, dt * 8); const bob = P.moving ? Math.sin(P.walkT * Math.PI) * .008 : 0;
      fl.position.set(.2, -.2 + bob, -.36); fl.rotation.set(P.flash ? 0 : .5, 0, 0); map.position.set(lerp(-.22, -.07, k), lerp(-.27, -.02, k) + bob * .5, lerp(-.42, -.36, k)); map.rotation.set(lerp(-1.0, -.12, k), lerp(.35, .05, k), lerp(.25, 0, k));
      drawT -= dt; if (drawT <= 0) { drawT = up ? .15 : .6; draw(); } } }; })();
  // Touch: Joystick links, Umsehen rechts, Knöpfe
  const TJ = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, TL = { id: null, x: 0, y: 0 };
  if (isTouch) {
    document.body.classList.add('touch');
    canvas.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && TJ.id === null) { TJ.id = t.identifier; TJ.x = t.clientX; TJ.y = t.clientY; $('joy').style.cssText = `display:block;left:${t.clientX - 55}px;top:${t.clientY - 55}px`; } else if (TL.id === null) { TL.id = t.identifier; TL.x = t.clientX; TL.y = t.clientY; } } e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { if (t.identifier === TJ.id) { TJ.dx = clamp((t.clientX - TJ.x) / 55, -1, 1); TJ.dy = clamp((t.clientY - TJ.y) / 55, -1, 1); $('joyK').style.transform = `translate(${TJ.dx * 32}px,${TJ.dy * 32}px)`; } else if (t.identifier === TL.id) { P.yaw -= (t.clientX - TL.x) * .006 * SV.set.sens; P.pitch = clamp(P.pitch - (t.clientY - TL.y) * .005 * SV.set.sens, -1.4, 1.4); TL.x = t.clientX; TL.y = t.clientY; } } e.preventDefault(); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === TJ.id) { TJ.id = null; TJ.dx = TJ.dy = 0; $('joy').style.display = 'none'; $('joyK').style.transform = ''; } if (t.identifier === TL.id) TL.id = null; } };
    canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
    const tb = (id, dn, up) => { const b = $(id); b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); au(); dn(b); }, { passive: false }); b.addEventListener('touchend', (e) => { e.preventDefault(); if (up) up(b); }, { passive: false }); };
    tb('tUse', () => { useEdge = true; useHold = true; }, () => { useHold = false; }); tb('tCrouch', (b) => { if (!P.crouch) { P.crouch = true; P.crawl = false; } else if (!P.crawl) P.crawl = true; else { P.crouch = P.crawl = false; } b.classList.toggle('on', P.crouch); b.textContent = P.crawl ? 'KRIECH' : 'DUCK'; }); tb('tRun', (b) => { P.run = !P.run; b.classList.toggle('on', P.run); }); tb('tFlash', () => toggleFlash()); if ($('tMap')) tb('tMap', () => HAND.toggle()); tb('tPause', () => pause());
  }
  // ---------- Ton ----------
  let AC = null, MV = null, amb = null;
  function au() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); MV = AC.createGain(); MV.gain.value = SV.set.vol; MV.connect(AC.destination); } catch (e) { AC = null; } }
  function outp(pos) { if (!pos) return MV; const d = Math.hypot(pos.x - P.x, (pos.y || 0) - P.y, pos.z - P.z); const g = AC.createGain(); g.gain.value = 1 / (1 + d * d * .02); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw); p.pan.value = clamp(((pos.x - P.x) * rx + (pos.z - P.z) * rz) / (d || 1), -1, 1) * .8; g.connect(p); p.connect(MV); } else g.connect(MV); return g; }
  function tone(f, d, o) { if (!AC) return; o = o || {}; const t = AC.currentTime + (o.delay || 0); const os = AC.createOscillator(), g = AC.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + d); os.connect(g); g.connect(outp(o.pos)); os.start(t); os.stop(t + d + .05); }
  let NB = null; function nz(d, o) { if (!AC) return; o = o || {}; if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = NB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = AC.currentTime + (o.delay || 0); const s = AC.createBufferSource(); s.buffer = NB; const fl = AC.createBiquadFilter(); fl.type = o.ft || 'lowpass'; fl.frequency.value = o.f || 900; if (o.q) fl.Q.value = o.q; const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .3, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(g); g.connect(outp(o.pos)); s.start(t); s.stop(t + d + .05); }
  const snd = {
    step: (p, v) => nz(.08, { f: 700, vol: v || .08, pos: p }), heavy: (p) => { tone(48, .35, { vol: .5, slide: .6, pos: p }); nz(.2, { f: 180, vol: .35, pos: p }); },
    creak: (p) => { tone(rnd(180, 260), .7, { type: 'sawtooth', vol: .12, slide: rnd(.7, 1.3), pos: p, a: .1 }); nz(.6, { f: 1200, ft: 'bandpass', q: 6, vol: .15, pos: p }); },
    key: () => { tone(1800, .12, { type: 'triangle', vol: .15 }); tone(2400, .2, { type: 'triangle', vol: .12, delay: .08 }); }, unlock: (p) => { nz(.15, { f: 2500, ft: 'highpass', vol: .3, pos: p }); tone(300, .2, { type: 'square', vol: .12, pos: p, delay: .1 }); },
    bang: (p) => { tone(80, .3, { vol: .7, slide: .6, pos: p }); nz(.25, { f: 900, vol: .6, pos: p }); }, click: () => tone(1200, .04, { type: 'square', vol: .06 }),
    clank: (p) => { tone(rnd(600, 900), .25, { type: 'triangle', vol: .15, pos: p }); nz(.1, { f: 3000, ft: 'highpass', vol: .15, pos: p }); },
    growl: (p) => { tone(55, 1.4, { type: 'sawtooth', vol: .25, slide: .8, pos: p, a: .2 }); nz(1.2, { f: 200, vol: .2, pos: p, a: .2 }); },
    breath: (p, pi) => { nz(1, { f: 380 * (pi || 1), ft: 'bandpass', q: 1.2, vol: .3, pos: p, a: .5 }); nz(1.2, { f: 230 * (pi || 1), ft: 'bandpass', q: 1.4, vol: .25, pos: p, a: .15, delay: 1.05 }); },
    heart: (v) => { tone(55, .16, { vol: .3 + v * .3 }); tone(50, .18, { vol: .25 + v * .3, delay: .22 }); }, power: () => { tone(120, 1.2, { type: 'sawtooth', vol: .2, slide: .3 }); nz(.4, { f: 400, vol: .3 }); },
    scream: () => { tone(900, .9, { type: 'sawtooth', vol: .25, slide: .5 }); nz(.8, { f: 2500, vol: .3 }); }, sting: () => { tone(110, 1.4, { type: 'sawtooth', vol: .3, slide: 1.5 }); nz(.6, { f: 3000, ft: 'highpass', vol: .25 }); }
  };
  function ambient(on) { if (!AC) return; if (on && !amb) { const o1 = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 41; o2.frequency.value = 41.6; f.type = 'lowpass'; f.frequency.value = 140; g.gain.value = .06; o1.connect(f); o2.connect(f); f.connect(g); g.connect(MV); o1.start(); o2.start(); amb = { o1, o2, g }; } if (!on && amb) { amb.g.gain.setTargetAtTime(0, AC.currentTime, .3); const a = amb; setTimeout(() => { a.o1.stop(); a.o2.stop(); }, 1500); amb = null; } }
  // tiefe Stimme (Sprachausgabe so tief wie möglich + Brummen)
  let VOICE = null; function pickVoice() { try { const vs = speechSynthesis.getVoices(); VOICE = vs.find((v) => /de/i.test(v.lang) && /male|mann|stefan|markus|hans/i.test(v.name)) || vs.find((v) => /de/i.test(v.lang)) || null; } catch (e) { /* egal */ } }
  if (window.speechSynthesis) { speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); }
  function say(t, o) { o = o || {}; sub((o.who ? o.who + ': ' : '') + t, 3.5); try { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; if (VOICE) u.voice = VOICE; u.pitch = o.pitch === undefined ? .1 : o.pitch; u.rate = o.rate || .82; u.volume = .9; speechSynthesis.speak(u); } catch (e) { /* egal */ } if (o.deep) tone(52, 1.6, { type: 'sawtooth', vol: .16, a: .1, pos: o.pos }); }
  const RUSLINES = ['Ich höre euch, Kinder.', 'Kommt raus, kommt raus.', 'Ruslan sieht alles.', 'Wer hat hier Äpfel geworfen?', 'Das Tor bleibt zu. Für immer.', 'Ihr gehört jetzt mir.', 'Ich rieche Angst.', 'Noch ein Tag. Und noch einer.'];
  // ---------- UI-Helfer ----------
  function toast(t, d) { const e = $('toast'); e.textContent = t; e.classList.add('on'); S.toastT = d || 2.5; }
  function sub(t, d) { const e = $('sub'); e.textContent = t; e.classList.add('on'); S.subT = d || 3; }
  // ---------- Figuren ----------
  let RU = null, N2 = null, CARO = null, PUS = [], ME = null; const OTHERS = new Map();
  function spawnChars() {
    RU = Object.assign(CH.ruslan(), { x: 11, y: 0, z: 70, yaw: 0, state: 'patrol', path: [], tgt: null, lost: 0, cd: 0, voiceT: 8, stepT: 0, climbT: 0, throwCd: 8 }); scene.add(RU.g);
    N2 = Object.assign(CH.nina2(), { x: 19, y: -4, z: 98, yaw: 0, state: 'wander', path: [], tgt: null, lost: 0, vt: 5 }); scene.add(N2.g);
    CARO = Object.assign(CH.carolina(), {}); CARO.g.position.set(W.table.x, W.table.y + .05, W.table.z); CARO.g.rotation.set(-Math.PI / 2, 0, Math.PI / 2); scene.add(CARO.g);
    for (const [x, y, z] of [[5, 0, 50], [10, -4, 60]]) { const p = Object.assign(CH.pusha(), { x, y, z, yaw: 0, tx: x, tz: z, t: 0 }); p.g.position.set(x, y, z); scene.add(p.g); PUS.push(p); }
  }
  // ---------- Gegenstände ----------
  const ITEMS = [];
  function placeItems() {
    for (const it of ITEMS) scene.remove(it.m); ITEMS.length = 0;
    const spots = W.SPOTS.filter((s) => s[1] > -6).sort(() => Math.random() - .5); const n = DIFF[S.diff].keys;
    const keyM = new T.MeshStandardMaterial({ color: 0xffd24a, metalness: .9, roughness: .25, emissive: 0x3a2a00 });
    for (let i = 0; i <= n; i++) { const [x, y, z] = spots[i]; const g = new T.Group(); if (i < n) { const r = new T.Mesh(new T.TorusGeometry(.06, .018, 8, 14), keyM); g.add(r); const s = new T.Mesh(new T.BoxGeometry(.16, .025, .025), keyM); s.position.x = .1; g.add(s); const t2 = new T.Mesh(new T.BoxGeometry(.025, .05, .025), keyM); t2.position.set(.16, -.03, 0); g.add(t2); } else { const h = new T.Mesh(new T.BoxGeometry(.04, .38, .04), new T.MeshStandardMaterial({ color: 0x6a4a2a })); h.position.y = .19; g.add(h); const hd = new T.Mesh(new T.BoxGeometry(.18, .07, .07), new T.MeshStandardMaterial({ color: 0x6a6e72, metalness: .8, roughness: .3 })); hd.position.y = .38; g.add(hd); g.rotation.z = Math.PI / 2; }
      const gl = new T.PointLight(i < n ? 0xffd24a : 0xa0c0ff, .25, 2.2, 2); gl.position.y = .2; g.add(gl);
      g.position.set(x, y + .06, z); scene.add(g); ITEMS.push({ id: i, kind: i < n ? 'key' : 'hammer', x, y, z, m: g }); }
  }
  // ---------- Wegfindung (Knoten) ----------
  function graph(nodes) { for (const a of nodes) a.n = []; for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const a = nodes[i], b = nodes[j]; if (Math.abs(a.y - b.y) > .5) continue; if (Math.hypot(a.x - b.x, a.z - b.z) < 8.6 && los(a.x, a.y + 1, a.z, b.x, b.y + 1, b.z)) { a.n.push(b); b.n.push(a); } } }
  function nearestNode(nodes, x, y, z) { let b = null, bd = 1e9; for (const n of nodes) { if (Math.abs(n.y - y) > 1.5) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
  function path(nodes, a, b) { if (!a || !b) return []; const prev = new Map(), dist = new Map([[a, 0]]), q = [a], done = new Set(); while (q.length) { q.sort((x, y) => dist.get(x) - dist.get(y)); const u = q.shift(); if (u === b) break; if (done.has(u)) continue; done.add(u); for (const v of u.n) { const d = dist.get(u) + (u.lad || v.lad ? 6 : Math.hypot(u.x - v.x, u.z - v.z)); if (d < (dist.has(v) ? dist.get(v) : 1e9)) { dist.set(v, d); prev.set(v, u); q.push(v); } } } const out = []; for (let u = b; u; u = prev.get(u)) out.unshift(u); return out[0] === a ? out : []; }
  let LAD0 = null, LAD1 = null;
  function setupGraph() { LAD0 = { x: 12.5, y: 0, z: 91.8, lad: true }; LAD1 = { x: 12.5, y: 4.3, z: 95.4, lad: true }; W.nodes.push(LAD0, LAD1); graph(W.nodes); LAD0.n.push(LAD1); LAD1.n.push(LAD0); graph(W.nodesB); }
  // ---------- Geräusche ----------
  function noise(x, y, z, r) { // Ruslan hört in Garage + Dachboden, Nina 2 nur sehr laute Geräusche
    const a = W.areaAt(x, y, z), hm = DIFF[S.diff].hear * (1 + (S.day - 1) * .12);
    if ((a === 'garage' || a === 'dach') && RU && RU.state !== 'chase' && Math.hypot(RU.x - x, RU.z - z) < r * hm) { RU.state = 'investigate'; RU.goal = { x, y, z }; RU.path = []; RU.repath = 0; }
    if (a === 'keller' && N2 && N2.state !== 'chase' && r >= 8 && Math.hypot(N2.x - x, N2.z - z) < r * .35) { N2.state = 'investigate'; N2.goal = { x, y, z }; N2.path = []; }
  }
  // ---------- Bewegung des Spielers ----------
  let climbT = 0;
  function stepPlayer(dt) {
    if (P.climb) { const c = P.climb; c.t += dt; const u = Math.min(1, c.t / c.dur); P.x = lerp(c.x0, c.x1, u); P.z = lerp(c.z0, c.z1, u); P.y = lerp(c.y0, c.y1, u); if (Math.random() < dt * 4) snd.clank(P); if (u >= 1) { P.climb = null; P.vy = 0; } return; }
    const mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + TJ.dx, my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + TJ.dy;
    const run = (keys.ShiftLeft || keys.ShiftRight || P.run) && !P.crouch && P.stam > 0 && Math.hypot(mx, my) > .2;
    const spd = P.crawl ? .75 : P.crouch ? 1.25 : run ? 4.3 : 2.5; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let vx = (fx * -my + rx * mx), vz = (fz * -my + rz * mx); const l = Math.hypot(vx, vz); if (l > 1) { vx /= l; vz /= l; }
    P.stam = clamp(P.stam + (run ? -dt / 6 : dt / (l > .1 ? 9 : 5)), 0, 1); if (P.stam <= 0) P.run = false;
    const ox = P.x, oz = P.z; P.x += vx * spd * dt; P.z += vz * spd * dt;
    const H = P.crawl ? .55 : P.crouch ? .95 : 1.45; collide(P, PR, P.y, H, .32);
    P.vy -= 18 * dt; P.y += P.vy * dt; const g = groundAt(P.x, P.z, P.y + .35); if (P.y <= g) { if (P.vy < -9) { snd.bang(P); noise(P.x, P.y, P.z, 10); } P.y = g; P.vy = 0; P.ground = true; } else P.ground = false;
    if (P.y < -30) respawnPlayer();
    const moved = Math.hypot(P.x - ox, P.z - oz); P.walkT += moved * (run ? 1.3 : 1.6);
    if (moved > .001 && Math.floor(P.walkT) !== P.lastStep) { P.lastStep = Math.floor(P.walkT); if (!P.crouch) { snd.step(P, run ? .14 : .06); noise(P.x, P.y, P.z, run ? 9 : 2.5); } for (const c of W.creaks) if (Math.abs(c.y - P.y) < 1 && Math.hypot(c.x - P.x, c.z - P.z) < c.r) { snd.creak(P); noise(P.x, P.y, P.z, P.crouch ? 8 : 14); if (!S.creakTip) { S.creakTip = 1; toast('⚠ Der Boden knarrt! Ruslan hat das gehört …', 2.5); } } }
    P.moving = moved > .001; P.running = run;
  }
  function respawnPlayer() { Object.assign(P, { crawl: false, x: 11 + rnd(-1, 1), y: 0, z: 4, yaw: Math.PI, pitch: 0, vy: 0, climb: null, crouch: false, run: false, stam: 1 }); }
  // ---------- Interaktion ----------
  let holdT = 0, CUR = null;
  function interactables() {
    const out = [];
    for (const it of ITEMS) if (!S.taken[it.id]) out.push({ x: it.x, y: it.y + .3, z: it.z, r: 1.6, label: it.kind === 'key' ? 'E: Schlüssel aufheben' : 'E: Hammer aufheben', fn: () => act({ a: 'pick', id: it.id }) });
    for (const k of ['main', 'keller']) { const d = W.doors[k]; const left = S.locks[k]; out.push({ x: d.x, y: d.y, z: d.z, r: 1.8, label: left > 0 ? (S.inv.keys > 0 ? `E: Schloss aufschließen (${left} übrig)` : `🔒 ${d.name}: noch ${left} Schlösser – du brauchst Schlüssel`) : 'E: TÜR ÖFFNEN – ENTKOMMEN!', can: left === 0 || S.inv.keys > 0, fn: () => act({ a: left > 0 ? 'unlock' : 'escape', door: k }) }); }
    if (!S.secret) { const d = W.doors.secret; out.push({ x: d.x, y: d.y, z: d.z, r: 1.8, label: S.inv.hammer ? 'E halten: Bretter wegschlagen (laut!)' : '🔨 Vernagelt – du brauchst einen Hammer', can: S.inv.hammer, hold: 2.2, fn: () => act({ a: 'boards' }) }); }
    if (!S.caro && S.secret) out.push({ x: W.table.x + 1.4, y: W.table.y, z: W.table.z, r: 2.2, label: 'E halten: Carolina losbinden', hold: 3, can: true, fn: () => act({ a: 'free' }) });
    if (P.y < 1 && P.y > -1) out.push({ x: 12.5, y: 1, z: 92.6, r: 1.3, label: 'E: Leiter hochklettern (Ruslan hört das!)', can: true, fn: () => { P.climb = { t: 0, dur: 2.6, x0: P.x, y0: P.y, z0: P.z, x1: 12.5, y1: 4.32, z1: 95.4 }; noise(12.5, 2, 93, 16); } });
    if (P.y > 3.5) out.push({ x: 12.5, y: 4.6, z: 94.6, r: 1.4, label: 'E: Leiter runter', can: true, fn: () => { P.climb = { t: 0, dur: 2.2, x0: P.x, y0: P.y, z0: P.z, x1: 12.5, y1: 0, z1: 91.9 }; noise(12.5, 2, 93, 12); } });
    if (!S.power) out.push({ x: W.breaker.x, y: W.breaker.y, z: W.breaker.z, r: 1.6, label: 'E: Strom wieder einschalten', can: true, fn: () => act({ a: 'power' }) });
    return out;
  }
  function updateInteract(dt) {
    CUR = null; if (P.climb) { $('prompt').classList.add('hide'); return; }
    let bd = 1e9; for (const o of interactables()) { const d = Math.hypot(o.x - P.x, (o.y - (P.y + 1)) * .7, o.z - P.z); if (d < o.r && d < bd) { bd = d; CUR = o; } }
    const el = $('prompt'); if (!CUR) { el.classList.add('hide'); holdT = 0; return; } el.classList.remove('hide'); el.classList.toggle('no', CUR.can === false);
    const holding = keys.KeyE || useHold;
    if (CUR.hold && CUR.can !== false) { if (holding) { holdT += dt; if (CUR.hold === 2.2 && Math.random() < dt * 5) { snd.bang({ x: CUR.x, y: CUR.y, z: CUR.z }); noise(CUR.x, CUR.y, CUR.z, 30); } if (holdT >= CUR.hold) { holdT = 0; CUR.fn(); } } else holdT = Math.max(0, holdT - dt * 2); el.textContent = CUR.label + (holdT > 0 ? ' ' + Math.round(holdT / CUR.hold * 100) + ' %' : ''); }
    else { el.textContent = CUR.label; if (useEdge && CUR.can !== false) CUR.fn(); }
  }
  // Aktionen laufen beim Host (oder alleine direkt)
  function act(a) { if (S.net && !S.host) { netSend('e', a); return; } applyAct(a, 'me'); }
  function applyAct(a, from) {
    if (a.a === 'pick') { const it = ITEMS.find((q) => q.id === a.id); if (!it || S.taken[it.id]) return; S.taken[it.id] = 1; it.m.visible = false; if (it.kind === 'key') { S.inv.keys++; toast('🔑 Schlüssel gefunden! (' + (S.inv.keys) + ' dabei)', 2.2); } else { S.inv.hammer = true; toast('🔨 Hammer gefunden! Damit bekommst du die vernagelte Tür im Keller auf.', 3.5); } snd.key(); noise(it.x, it.y, it.z, 3); }
    else if (a.a === 'unlock') { if (S.inv.keys <= 0 || S.locks[a.door] <= 0) return; S.inv.keys--; S.locks[a.door]--; const d = W.doors[a.door]; snd.unlock(d); noise(d.x, d.y, d.z, 10); toast(S.locks[a.door] ? '🔓 Ein Schloss offen – noch ' + S.locks[a.door] : '🚪 Alle Schlösser offen! Jetzt raus hier!', 2.5); }
    else if (a.a === 'boards') { if (!S.inv.hammer || S.secret) return; S.secret = true; const d = W.doors.secret; d.boards.visible = false; const i = W.boxes.indexOf(d.b); if (i >= 0) W.boxes.splice(i, 1); snd.bang(d); noise(d.x, d.y, d.z, 30); toast('🪓 Die Bretter sind weg. Eine Treppe führt noch tiefer runter …', 3); }
    else if (a.a === 'free') { if (S.caro) return; S.caro = true; CARO.g.rotation.set(0, Math.PI / 2, 0); CARO.g.position.set(W.table.x + 1.6, -8, W.table.z); toast('⛓ Carolina ist frei. Sie sieht dich lange an. Zu lange.', 3.5); say('Danke, Kind.', { who: 'Carolina', pitch: .3 }); }
    else if (a.a === 'power') { S.power = true; S.powerT = rnd(60, 110); snd.power(); toast('💡 Strom ist wieder an.', 1.8); }
    else if (a.a === 'escape') { if (S.locks[a.door] > 0) return; ending(a.door === 'main' ? 'main' : S.caro ? 'caro' : 'bernhard'); }
    if (S.net && S.host) netBroadcast(true);
  }
  // ---------- Ruslan ----------
  function playersList() { const L = [{ x: P.x, y: P.y, z: P.z, crouch: P.crouch, crawl: P.crawl, flash: P.flash, me: true }]; for (const o of OTHERS.values()) if (!o.bot) L.push(o); return L; }
  function hiddenAt(t) { if (!W.hz) return false; for (const z of W.hz) if (Math.abs((t.y || 0) - z.y) < 1 && t.x > z.x0 && t.x < z.x1 && t.z > z.z0 && t.z < z.z1 && (z.slit || t.crawl)) return true; return false; }
  function canSee(e, eyeH, t, range) { if (hiddenAt(t) && Math.hypot(t.x - e.x, t.z - e.z) > 1.3) return false; const a = areaOf(t); const ea = W.areaAt(e.x, e.y, e.z); if (a !== ea) return false; const dx = t.x - e.x, dz = t.z - e.z, d = Math.hypot(dx, dz); const dark = !S.power || a === 'dach' && false; let R2 = range * (dark ? (t.flash ? 1.1 : .45) : 1); if (t.crouch) R2 *= .7; if (t.crawl) R2 *= .65; if (d > R2) return false; const f = (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / (d || 1); if (f < .35 && d > 2) return false; return los(e.x, e.y + eyeH, e.z, t.x, t.y + (t.crawl ? .3 : t.crouch ? .7 : 1.2), t.z); }
  function moveAlong(e, nodes, goal, spd, dt, r) {
    e.repath = (e.repath || 0) - dt;
    if (!e.path.length || e.repath <= 0) { e.repath = .9; const a = nearestNode(nodes, e.x, e.y, e.z), b = nearestNode(nodes, goal.x, goal.y, goal.z); e.path = path(nodes, a, b); }
    let tx = goal.x, tz = goal.z; const direct = Math.abs(goal.y - e.y) < 1 && los(e.x, e.y + 1, e.z, goal.x, goal.y + 1, goal.z);
    if (!direct && e.path.length) { while (e.path.length > 1 && Math.hypot(e.path[0].x - e.x, e.path[0].z - e.z) < .8) e.path.shift(); const n = e.path[0]; tx = n.x; tz = n.z;
      if (n.lad && e.isRuslan && Math.hypot(n.x - e.x, n.z - e.z) < 1.2 && e.path[1] && e.path[1].lad) { const n2 = e.path[1]; e.climb = { t: 0, dur: 2.4, x0: e.x, y0: e.y, z0: e.z, x1: n2.x, y1: n2.y, z1: n2.z }; e.path.splice(0, 2); snd.clank(e); return; } }
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz); if (d > .05) { e.x += dx / d * Math.min(d, spd * dt); e.z += dz / d * Math.min(d, spd * dt); let a = Math.atan2(dx, dz) - e.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; e.yaw += a * Math.min(1, dt * 6); }
    const o = { x: e.x, z: e.z }; collide(o, r, e.y, 2, .35); e.x = o.x; e.z = o.z; const g = groundAt(e.x, e.z, e.y + .4); if (g > -40) e.y = g;
  }
  const PROJ = [];
  function updateRuslan(dt) {
    const e = RU; if (!e) return; const day = S.day, D = DIFF[S.diff];
    if (e.climb) { const c = e.climb; c.t += dt; const u = Math.min(1, c.t / c.dur); e.x = lerp(c.x0, c.x1, u); e.y = lerp(c.y0, c.y1, u); e.z = lerp(c.z0, c.z1, u); if (Math.random() < dt * 3) snd.clank(e); if (u >= 1) e.climb = null; e.anim('walk', dt, .6); place(e); return; }
    const PL = playersList(); let seen = null, sd = 1e9;
    for (const t of PL) { const a = areaOf(t); if (a === 'keller' || a === 'tief') continue; if (canSee(e, e.y > 3.5 ? 1.2 : 2.85, t, 15 + day)) { const d = Math.hypot(t.x - e.x, t.z - e.z); if (d < sd) { sd = d; seen = t; } } }
    let spd = 0, goal = null;
    if (seen) { if (e.state !== 'chase') { e.state = 'chase'; snd.sting(); if (Math.random() < .6) say(pick(['DA SEID IHR!', 'ICH SEHE DICH!', 'Lauf ruhig. Lauf.']), { who: 'Ruslan', pos: e, deep: true }); } e.last = { x: seen.x, y: seen.y, z: seen.z }; e.lost = 0; }
    if (e.state === 'chase') { goal = e.last; spd = (2.85 + day * .17) * D.spd; if (!seen) { e.lost += dt; if (e.lost > (PL.some(hiddenAt) ? 1.2 : 2.2)) { e.state = 'search'; e.goal = e.last; e.searchT = 7; if (Math.random() < .5) say(pick(['Wo bist du …?', 'Ich rieche dich.', 'Komm raus, komm raus …']), { who: 'Ruslan', pos: e, deep: true }); } }
      // Ab Tag 4: Speckball in Zeitlupe werfen
      e.throwCd -= dt; if (day >= 4 && seen && sd > 5 && sd < 14 && e.throwCd <= 0) { e.throwCd = rnd(9, 14); const p = { x: e.x, y: e.y + 2.6, z: e.z, vx: 0, vy: 0, vz: 0, t: 0 }; const dx = seen.x - e.x, dz = seen.z - e.z, dd = Math.hypot(dx, dz); p.vx = dx / dd * 6.5; p.vz = dz / dd * 6.5; p.vy = 2; const m = new T.Mesh(new T.SphereGeometry(.22, 12, 10), new T.MeshStandardMaterial({ color: 0xe8c8b8, roughness: .5 })); scene.add(m); p.m = m; PROJ.push(p); S.slow = 1.4; say('FANG!', { who: 'Ruslan', pos: e, deep: true }); } }
    else if (e.state === 'investigate') { goal = e.goal; spd = 1.9 * D.spd; if (Math.hypot(e.goal.x - e.x, e.goal.z - e.z) < 1.2 && Math.abs(e.goal.y - e.y) < 1.5) { e.state = 'search'; e.searchT = 5; } }
    else if (e.state === 'search') { e.searchT -= dt; goal = e.goal; spd = 1.2 * D.spd; if (e.searchT <= 0 || Math.hypot(e.goal.x - e.x, e.goal.z - e.z) < 1) { e.state = 'patrol'; e.tgt = null; } }
    else { if (!e.tgt || Math.hypot(e.tgt.x - e.x, e.tgt.z - e.z) < 1.2) e.tgt = pick(W.nodes.filter((n) => !n.lad)); goal = e.tgt; spd = 1.5 * D.spd; }
    // Spieler im Keller: Ruslan kann nicht runter – wartet oben an der Treppe
    if (goal && W.areaAt(goal.x, goal.y, goal.z) !== 'garage' && W.areaAt(goal.x, goal.y, goal.z) !== 'dach') { goal = { x: 1.4, y: 0, z: 26.5 }; if (e.state === 'chase' && Math.hypot(e.x - 1.4, e.z - 26.5) < 1.5) { e.state = 'patrol'; if (Math.random() < .5) say('Da unten wartet etwas Schlimmeres als ich.', { who: 'Ruslan', pos: e, deep: true }); } }
    if (e.y > 3.5) spd *= .7; if (e.state === 'search' && (e.searchT % 4) < 1.7) spd *= .3; if (goal && spd > 0) moveAlong(e, W.nodes, goal, spd, dt, .45);
    const crawlA = e.y > 3.5; e.anim(crawlA ? 'crawl' : e.state === 'chase' ? 'run' : e.state === 'search' ? ((e.searchT % 4) < 1.7 ? 'bend' : 'search') : 'walk', dt, crawlA ? spd / 1.2 : spd / 2.4); place(e);
    e.stepT -= dt * (spd || .1); if (e.stepT <= 0) { e.stepT = .9; snd.heavy(e); }
    e.voiceT -= dt; if (e.voiceT <= 0) { e.voiceT = rnd(14, 26); const d = Math.hypot(P.x - e.x, P.z - e.z); if (d < 40) { if (Math.random() < .55) say(pick(RUSLINES), { who: 'Ruslan', pos: e, deep: true }); else snd.growl(e); } }
    // Fangen
    for (const t of PL) if (!hiddenAt(t) && Math.abs(t.y - e.y) < 1.6 && Math.hypot(t.x - e.x, t.z - e.z) < 1.05) { caught('Ruslan hat dich gefangen'); return; }
    // Strom
    S.powerT -= dt; if (S.powerT <= 0) { if (S.power) { S.power = false; S.powerT = rnd(20, 34); snd.power(); toast('⚡ Ruslan hat den Strom abgeschaltet! Taschenlampe an (F)', 3); say('Licht aus, Kinder.', { who: 'Ruslan', pos: e, deep: true }); } else { S.power = true; S.powerT = rnd(55, 120) / (1 + (day - 1) * .15); } }
  }
  function place(e) { e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; }
  function updateProj(dt) { for (let i = PROJ.length - 1; i >= 0; i--) { const p = PROJ[i]; p.t += dt; p.vy -= 3 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.m.position.set(p.x, p.y, p.z); p.m.rotation.x += dt * 6; if (Math.hypot(p.x - P.x, p.y - (P.y + 1), p.z - P.z) < .55) { scene.remove(p.m); PROJ.splice(i, 1); caught('Der Speckball hat dich erwischt'); return; } if (p.t > 4 || p.y < 0) { scene.remove(p.m); PROJ.splice(i, 1); snd.bang(p); } } }
  // ---------- Nina 2 (Keller) ----------
  function updateNina2(dt) {
    const e = N2; if (!e) return; const D = DIFF[S.diff]; const PL = playersList(); let seen = null;
    for (const t of PL) { if (areaOf(t) !== 'keller') continue; if (canSee(e, 1.4, t, t.flash ? 9 : 6)) seen = t; }
    if (seen) { if (e.state !== 'chase') { e.state = 'chase'; snd.scream(); say(pick(['Bist du mein Enkel?', 'Komm zu Oma. Oma hat Hunger.', 'Wer bist du? Egal. Lecker.']), { who: 'Nina 2', pitch: 1.4, rate: .7 }); } e.last = { x: seen.x, y: seen.y, z: seen.z }; e.lost = 0; }
    let spd = 0, goal = null;
    if (e.state === 'chase') { goal = e.last; spd = 2.25 * D.spd; if (!seen) { e.lost += dt; if (e.lost > 2.5) { e.state = 'wander'; e.tgt = null; } } }
    else if (e.state === 'investigate') { goal = e.goal; spd = 1.1; if (Math.hypot(e.goal.x - e.x, e.goal.z - e.z) < 1.2) e.state = 'wander'; }
    else { if (!e.tgt || Math.hypot(e.tgt.x - e.x, e.tgt.z - e.z) < 1) e.tgt = Math.random() < .4 ? { x: 19, y: -4, z: 98 } : pick(W.nodesB); goal = e.tgt; spd = .85; }
    if (goal) moveAlong(e, W.nodesB, goal, spd, dt, .3);
    e.anim(spd > 1.5 ? 'run' : 'walk', dt, spd / 1.5); e.head.rotation.z = .5 + Math.sin(S.t * 3) * .15; place(e);
    e.vt -= dt; if (e.vt <= 0) { e.vt = rnd(5, 9); if (Math.hypot(P.x - e.x, P.z - e.z) < 18) snd.breath(e, 1.4); if (Math.random() < .3 && Math.hypot(P.x - e.x, P.z - e.z) < 14) say(pick(['Wo ist meine Brille?', 'Hörst du das auch? Nein? Ich auch nicht.', 'Essen ist fertig …']), { who: 'Nina 2', pitch: 1.5, rate: .7 }); }
    for (const t of PL) if (areaOf(t) === 'keller' && Math.hypot(t.x - e.x, t.z - e.z) < .9) { caught('Nina 2 hat dich erwischt'); return; }
  }
  function updatePusha(dt) { for (const p of PUS) { p.t -= dt; if (p.t <= 0) { p.t = rnd(3, 8); const nodes = p.y < -1 ? W.nodesB : W.nodes.filter((n) => !n.att && !n.lad); const n = pick(nodes); p.tx = n.x; p.tz = n.z; if (Math.random() < .3 && Math.hypot(P.x - p.x, P.z - p.z) < 20) { tone(520, .12, { type: 'square', vol: .1, pos: p }); tone(480, .14, { type: 'square', vol: .1, pos: p, delay: .15 }); } } const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); const sp = d > .3 ? 1.4 : 0; if (sp) { p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.yaw = Math.atan2(dx, dz); } const o = { x: p.x, z: p.z }; collide(o, .25, p.y, .5, .3); p.x = o.x; p.z = o.z; p.anim(sp ? 'walk' : 'idle', dt, 1); p.g.position.set(p.x, p.y, p.z); p.g.rotation.y = p.yaw; } }
  // ---------- Bots (Mitspieler ohne Freunde) ----------
  function updateBots(dt) { let i = 0; for (const o of OTHERS.values()) { if (!o.bot) continue; i++; const ang = P.yaw + (i % 2 ? .9 : -.9), want = { x: P.x + Math.sin(ang) * 1.6, z: P.z + Math.cos(ang) * 1.6 }; if (Math.abs(o.y - P.y) > 1.5) { o.x = P.x; o.y = P.y; o.z = P.z; } const dx = want.x - o.x, dz = want.z - o.z, d = Math.hypot(dx, dz); const sp = d > 2.5 ? 4 : d > .4 ? 2.4 : 0; if (sp) { o.x += dx / d * sp * dt; o.z += dz / d * sp * dt; o.yaw = Math.atan2(dx, dz); } const q = { x: o.x, z: o.z }; collide(q, .25, o.y, 1.4, .32); o.x = q.x; o.z = q.z; const g = groundAt(o.x, o.z, o.y + .4); if (g > -40) o.y = g; o.crouch = P.crouch; o.crawl = P.crawl; o.model.anim(P.crawl ? 'crawl' : P.crouch ? 'crouch' : sp > 3 ? 'run' : sp ? 'walk' : 'idle', dt, 1); o.model.g.position.set(o.x, o.y, o.z); o.model.g.rotation.y = o.yaw; } }
  // ---------- Gefangen / Tage ----------
  function caught(why) { if (S.state !== 'play') return; if (S.net && !S.host) return; S.state = 'caughtFx'; S.cT = 0; snd.scream(); $('red').classList.add('on'); if (S.net) netSend('x', { a: 'caught', why }); doCaught(why); }
  function doCaught(why) { POST.mat.uniforms.red.value = 1; S.state = 'caughtFx'; S.cT = 0; $('caughtTxt').textContent = why; $('caught').classList.remove('hide'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* egal */ } }
  function nextDay(why) { if (window.fnAdventCoins) fnAdventCoins(25); if (S.day >= 5) { ending('over'); return; } S.day++; S.dayT = DIFF[S.diff].day; respawnPlayer(); Object.assign(RU, { x: 11, y: 0, z: 70, state: 'patrol', path: [], tgt: null, climb: null }); Object.assign(N2, { x: 19, y: -4, z: 98, state: 'wander', path: [] }); for (const p of PROJ) scene.remove(p.m); PROJ.length = 0; S.power = true; S.powerT = rnd(50, 100); $('dayBig').textContent = 'TAG ' + S.day + ' / 5'; $('dayBig').classList.remove('on'); void $('dayBig').offsetWidth; $('dayBig').classList.add('on'); toast(why || ('Tag ' + S.day + ': Ruslan ist noch wütender.'), 3.5); if (S.day >= 4) setTimeout(() => toast('⚠ Ab heute wirft Ruslan mit Speckbällen – ausweichen!', 4), 3800); if (S.net && S.host) netSend('x', { a: 'day', day: S.day }); }
  // ---------- Enden ----------
  function ending(kind) { if (S.state === 'film' || S.state === 'end') return; if (S.net && S.host) netSend('x', { a: 'end', kind }); playEnding(kind); }
  function playEnding(kind) { S.state = 'film'; ambient(false); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* egal */ } $('hud').classList.add('hide'); $('touch').classList.add('hide');
    let k = kind; if (k === 'main' || k === 'ninaDead' || k === 'dumb') k = 'nina';
    FILM.play(k, R, () => { S.state = 'end'; const T2 = { nina: ['🦸‍♀️ NINA-HELDINNEN-ENDE', 'Ihr seid entkommen. Nina hat alles geflutet – und ist als Heldin gestorben.'], ninaDead: ['🕯 NINA STIRBT ENDGÜLTIG', 'Ihr seid frei. Nina kommt diesmal nicht wieder. Wirklich nicht. Wahrscheinlich.'], dumb: ['🍔 ALLES UMSONST', 'Ihr seid entkommen … aber Bernhard hat die ganze Erde mit seinen Speckrollen in seinen Bauch gezogen. Die Walrosse haben es versucht.'], bernhard: ['🕳 DAS VERSCHLUCKER-ENDE', 'Durch den Keller entkommen – direkt in Bernhards Bauch.'], caro: ['⛓ DAS CAROLINA-ENDE (schlecht)', 'Du hast Carolina befreit. Das war ein Fehler.'], over: ['💀 RUSLAN BEHÄLT EUCH', 'Fünf Nächte sind vorbei. Ruslan hat die Garage nie wieder aufgeschlossen.'] }[k];
      $('endT').textContent = T2[0]; $('endD').textContent = T2[1]; $('end').classList.remove('hide'); if (k !== 'over') { SV.wins = SV.wins || []; if (!SV.wins.includes(k)) SV.wins.push(k); save(); } $('endWins').textContent = 'Gefundene Enden: ' + (SV.wins || []).length + ' / 5'; }); }
  // ---------- Mehrspieler (bis 3, über Code) ----------
  const ME_ID = Math.random().toString(36).slice(2, 8); let mq = null, TOP = '', sendT = 0;
  function netConnect(code, host, done) {
    if (!window.mqtt) { toast('Mehrspieler braucht Internet.', 3); return; }
    TOP = 'fnr-7q2-' + code.toUpperCase() + '/'; S.net = { code: code.toUpperCase(), host, players: new Map() }; S.host = host;
    try { mq = mqtt.connect('wss://broker.emqx.io:8084/mqtt', { clientId: 'fnr_' + ME_ID, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 9000, clean: true }); } catch (e) { toast('Verbindung fehlgeschlagen', 3); return; }
    mq.on('connect', () => { mq.subscribe(TOP + '#'); done && done(); netHello(); });
    mq.on('message', (topic, msg) => { let m; try { m = JSON.parse(msg.toString()); } catch (e) { return; } if (m.from === ME_ID) return; onNet(topic.slice(TOP.length), m); });
  }
  function netSend(k, o) { if (!mq) return; mq.publish(TOP + k, JSON.stringify(Object.assign({ from: ME_ID }, o))); }
  function netHello() { netSend('l', { who: P.who, name: SV.name || 'Kind', host: S.host }); }
  function onNet(k, m) {
    if (k === 'l') { const pl = S.net.players.get(m.from) || {}; Object.assign(pl, { id: m.from, who: m.who, name: m.name, host: m.host, seen: performance.now() }); S.net.players.set(m.from, pl); renderLobby(); if (S.host && S.state === 'lobby') netSend('lobby', { diff: S.diff }); return; }
    if (k === 'lobby' && !S.host) { S.diff = m.diff; renderLobby(); return; }
    if (k === 'start' && !S.host) { S.diff = m.diff; startGame(m.seedItems); return; }
    if (k.startsWith('p') && S.state !== 'menu') { let o = OTHERS.get(m.from); if (!o) { o = { id: m.from, who: m.who, model: CH.kid(m.who || 'viktor') }; scene.add(o.model.g); OTHERS.set(m.from, o); } const ox = o.x || m.x, oz = o.z || m.z; Object.assign(o, { x: m.x, y: m.y, z: m.z, yaw: m.yaw, crouch: !!m.c, crawl: m.c === 2, flash: m.f }); o.model.anim(m.c === 2 ? 'crawl' : m.c ? 'crouch' : Math.hypot(m.x - ox, m.z - oz) > .05 ? 'walk' : 'idle', .1, 1); o.model.g.position.set(m.x, m.y, m.z); o.model.g.rotation.y = m.yaw + Math.PI; return; }
    if (k === 'e' && S.host) { applyAct(m, m.from); return; }
    if (k === 'h' && !S.host) { // Host-Zustand übernehmen
      S.day = m.day; S.dayT = m.dt; S.power = m.pw; S.inv = m.inv; S.locks = m.lk; if (m.sec && !S.secret) { S.secret = true; W.doors.secret.boards.visible = false; const i = W.boxes.indexOf(W.doors.secret.b); if (i >= 0) W.boxes.splice(i, 1); } if (m.caro && !S.caro) { S.caro = true; CARO.g.rotation.set(0, Math.PI / 2, 0); CARO.g.position.set(W.table.x + 1.6, -8, W.table.z); }
      for (const id of m.tk) if (!S.taken[id]) { S.taken[id] = 1; const it = ITEMS.find((q) => q.id === id); if (it) it.m.visible = false; }
      Object.assign(RU, { x: m.r[0], y: m.r[1], z: m.r[2], yaw: m.r[3], state: m.r[4] }); place(RU); RU.anim(m.r[1] > 3.5 ? 'crawl' : m.r[4] === 'chase' ? 'run' : m.r[4] === 'search' ? 'search' : 'walk', .12, 1); Object.assign(N2, { x: m.n[0], y: m.n[1], z: m.n[2], yaw: m.n[3] }); place(N2); N2.anim('walk', .12, .6); return; }
    if (k === 'x') { if (m.a === 'caught') { snd.scream(); doCaught(m.why); } else if (m.a === 'day') { S.day = m.day; respawnPlayer(); } else if (m.a === 'end') playEnding(m.kind); }
  }
  function netBroadcast(force) { if (!S.net || !S.host) return; netSend('h', { day: S.day, dt: S.dayT, pw: S.power, inv: S.inv, lk: S.locks, sec: S.secret, caro: S.caro, tk: Object.keys(S.taken).map(Number), r: [RU.x, RU.y, RU.z, RU.yaw, RU.state], n: [N2.x, N2.y, N2.z, N2.yaw] }); void force; }
  // ---------- Menü / Lobby ----------
  const WHO = [['krueck', '🦯 Krücken-Kämpfer'], ['viktor', '🧟 Viktor'], ['richard', '💪 Richard']];
  function renderLobby() {
    $('diffs').innerHTML = DIFF.map((d, i) => `<button class="mb ${S.diff === i ? 'sel' : ''}" data-d="${i}" ${S.net && !S.host ? 'disabled' : ''}>${d.n}<small>${d.keys} Schlüssel · Tag ${Math.round(d.day / 60)} min</small></button>`).join('');
    $('diffs').querySelectorAll('button').forEach((b) => b.onclick = () => { S.diff = +b.dataset.d; renderLobby(); if (S.net && S.host) netSend('lobby', { diff: S.diff }); });
    const taken = new Set(S.net ? [...S.net.players.values()].map((p) => p.who) : []);
    $('whos').innerHTML = WHO.map(([id, n]) => `<button class="mb ${P.who === id ? 'sel' : ''}" data-w="${id}" ${taken.has(id) && P.who !== id ? 'disabled' : ''}>${n}</button>`).join('');
    $('whos').querySelectorAll('button').forEach((b) => b.onclick = () => { P.who = b.dataset.w; renderLobby(); if (S.net) netHello(); });
    $('bots').textContent = '🤖 Bots: ' + S.bots; $('netInfo').innerHTML = S.net ? `Raum-Code: <b style="font-size:1.4em;letter-spacing:4px">${S.net.code}</b> · Spieler: ${1 + S.net.players.size}/3 ${S.host ? '(du bist Host)' : '(warte auf den Host)'}` : 'Alleine spielen – oder Raum erstellen und den Code an bis zu 2 Freunde schicken.';
    $('bStart').disabled = !!(S.net && !S.host);
  }
  $('bots').onclick = () => { S.bots = (S.bots + 1) % 3; renderLobby(); };
  $('bHost').onclick = () => { const code = Math.random().toString(36).slice(2, 6).toUpperCase(); netConnect(code, true, () => toast('Raum erstellt: ' + code, 3)); renderLobby(); };
  $('bJoin').onclick = () => { const c = ($('code').value || '').trim(); if (c.length < 3) { toast('Code eingeben', 2); return; } netConnect(c, false, () => toast('Verbunden mit Raum ' + c.toUpperCase(), 3)); renderLobby(); };
  $('bStart').onclick = () => { au(); if (S.net && S.host) netSend('start', { diff: S.diff }); startIntro(); };
  // Vorschau: alle Filme hintereinander (nur kurz verfügbar, bis 04.12.2026)
  if (DEBUG || Date.now() < new Date('2026-12-04T00:00:00').getTime()) { const fb = document.createElement('button'); fb.id = 'bFilms'; fb.className = $('bStart').className; fb.textContent = '🎬 Alle Filme ansehen (Vorschau)'; fb.style.cssText = 'margin-top:8px;background:#3a0a0a;border-color:#a33'; $('bStart').insertAdjacentElement('afterend', fb);
    fb.onclick = () => { au(); const L = ['intro', 'caroScene', 'nina', 'bernhard', 'caro', 'over']; let i = 0; S.state = 'film'; $('menu').classList.add('hide'); const next = () => { if (i >= L.length) { S.state = 'menu'; $('menu').classList.remove('hide'); return; } FILM.play(L[i++], R, next); }; next(); }; }
  window.FN_TRAILER = () => { au(); buildWorld(); S.state = 'film'; $('menu').classList.add('hide'); FILM.play('intro', R, () => { S.state = 'menu'; $('menu').classList.remove('hide'); }); };
  function startIntro() { buildWorld(); S.state = 'film'; $('menu').classList.add('hide'); FILM.play('intro', R, () => startGame(true)); }
  function startGame(fromIntro) {
    buildWorld(); if (!RU) { setupGraph(); spawnChars(); } W.makeCreaks(S.diff); placeItems();
    Object.assign(S, { state: 'play', day: 1, dayT: DIFF[S.diff].day, power: true, powerT: rnd(60, 100), inv: { keys: 0, hammer: false }, taken: {}, locks: { main: DIFF[S.diff].keys, keller: DIFF[S.diff].keys }, secret: false, caro: false, caroSeen: false, slow: 0 });
    W.doors.secret.boards.visible = true; if (!W.boxes.includes(W.doors.secret.b)) W.boxes.push(W.doors.secret.b);
    CARO.g.position.set(W.table.x, W.table.y + .05, W.table.z); CARO.g.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    respawnPlayer(); $('menu').classList.add('hide'); $('end').classList.add('hide'); $('hud').classList.remove('hide'); if (isTouch) $('touch').classList.remove('hide');
    for (const o of [...OTHERS.values()].filter((q) => q.bot)) { scene.remove(o.model.g); OTHERS.delete(o.id); }
    const used = new Set([P.who, ...(S.net ? [...S.net.players.values()].map((p) => p.who) : [])]);
    for (let i = 0; i < S.bots && !S.net; i++) { const w = WHO.map((q) => q[0]).find((q) => !used.has(q)); if (!w) break; used.add(w); const o = { id: 'bot' + i, bot: true, who: w, model: CH.kid(w), x: P.x + 1 + i, y: 0, z: P.z, yaw: 0 }; scene.add(o.model.g); OTHERS.set(o.id, o); }
    ambient(true); toast('🔑 Finde ' + DIFF[S.diff].keys + ' Schlüssel und entkomme – schnell, bevor die 5 Nächte vorbei sind!', 5);
    if (fromIntro) { S.glide = { t: 0 }; const tt = document.createElement('div'); tt.textContent = '5 NÄCHTE MIT RUSLAN'; tt.style.cssText = 'position:fixed;left:0;right:0;top:38%;text-align:center;z-index:30;pointer-events:none;color:#c01818;font:900 clamp(32px,7vw,84px) Impact,Arial Black,sans-serif;letter-spacing:4px;text-shadow:0 0 18px #000,0 0 4px #000;transition:opacity 1.2s'; document.body.appendChild(tt); setTimeout(() => { tt.style.opacity = 0; }, 3400); setTimeout(() => tt.remove(), 4800); } else setTimeout(() => say('Willkommen in meiner Garage.', { who: 'Ruslan', deep: true }), 1800);
    $('dayBig').textContent = 'TAG 1 / 5'; $('dayBig').classList.remove('on'); void $('dayBig').offsetWidth; $('dayBig').classList.add('on');
    if (!isTouch) try { canvas.requestPointerLock(); } catch (e) { /* egal */ }
  }
  $('cGo').onclick = () => { $('caught').classList.add('hide'); $('red').classList.remove('on'); S.state = 'play'; if (!S.net || S.host) nextDay('Ihr wacht wieder am Garagentor auf. Tag ' + (S.day + 1) + '.'); else respawnPlayer(); if (!isTouch) try { canvas.requestPointerLock(); } catch (e) { /* egal */ } };
  $('eMenu').onclick = () => location.reload();
  function pause() { if (S.state !== 'play') return; S.state = 'pause'; $('pause').classList.remove('hide'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* egal */ } }
  function resume() { S.state = 'play'; $('pause').classList.add('hide'); if (!isTouch) try { canvas.requestPointerLock(); } catch (e) { /* egal */ } }
  $('pRes').onclick = resume; $('pMenu').onclick = () => location.reload();
  // ---------- HUD ----------
  function hud() {
    const m = Math.max(0, S.dayT); $('day').textContent = `TAG ${S.day}/5 · ${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
    $('inv').textContent = `🔑 ${S.inv.keys}  ${S.inv.hammer ? '🔨' : ''}  ·  Tür: ${S.locks.main ? '🔒×' + S.locks.main : '🔓'}  Keller-Tür: ${S.locks.keller ? '🔒×' + S.locks.keller : '🔓'}`;
    $('obj').textContent = S.locks.main && S.locks.keller ? 'Finde die Schlüssel (' + (S.inv.keys + DIFF[S.diff].keys * 2 - S.locks.main - S.locks.keller) + ' benutzt/gefunden) – Garage, Keller, Dachboden' : 'Eine Tür ist offen – RAUS!';
    $('stam').style.width = (P.stam * 100) + '%'; $('dark').style.opacity = S.power ? 0 : .35;
    const chase = RU && RU.state === 'chase'; $('vig').style.opacity = chase ? .9 : 0;
  }
  // ---------- Hauptschleife ----------
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); let dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (S.state === 'film') { FILM.update(dt); useEdge = false; return; }
    if (S.slow > 0) { S.slow -= dt; dt *= .35; }
    if (S.state === 'play') {
      S.t += dt; stepPlayer(dt); updateInteract(dt); updateProj(dt); updatePusha(dt); updateBots(dt);
      if (!S.net || S.host) { updateRuslan(dt); updateNina2(dt); S.dayT -= dt; if (S.dayT <= 0) { snd.sting(); nextDay('🌅 Die Nacht ist vorbei. Tag ' + (S.day + 1) + ' – Ruslan ist noch wütender.'); } }
      if (!S.caroSeen && P.y < -6.5) { S.caroSeen = true; S.state = 'film'; FILM.play('caroScene', R, () => { S.state = 'play'; if (!isTouch) try { canvas.requestPointerLock(); } catch (e) { /* egal */ } }); }
      if (S.net) { sendT -= dt; if (sendT <= 0) { sendT = .1; netSend('p' + ME_ID, { who: P.who, x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(2), c: P.crawl ? 2 : P.crouch ? 1 : 0, f: P.flash }); if (S.host) netBroadcast(); } }
      // Herzschlag
      const dR = RU ? Math.hypot(RU.x - P.x, RU.z - P.z) : 99, dN = N2 ? Math.hypot(N2.x - P.x, N2.z - P.z) : 99, near = Math.min(dR, dN); S.hb -= dt; if (near < 14 && S.hb <= 0) { const v = 1 - near / 14; snd.heart(v); S.hb = 1.2 - v * .8; }
      hud();
    }
    if (S.state === 'caughtFx') { S.cT = (S.cT || 0) + dt; }
    // Kamera
    const eye = P.crawl ? .36 : P.crouch ? .78 : 1.25; camera.position.set(P.x, P.y + eye + (P.moving && !P.crouch ? Math.sin(P.walkT * Math.PI) * .03 : 0), P.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); if (S.glide && S.state === 'play') { S.glide.t += dt; const k = Math.min(1, S.glide.t / 3.4), u = k * k * (3 - 2 * k); if (!S.glide.p0) { S.glide.p0 = new T.Vector3(W.GW - 1.1, 1.55, 51.6); const o = new T.Object3D(); o.position.copy(S.glide.p0); o.lookAt(W.GW - 6, 1.3, 51.6); S.glide.q0 = o.quaternion.clone(); } const qE = camera.quaternion.clone(); camera.position.lerpVectors(S.glide.p0, camera.position.clone(), u); camera.quaternion.copy(S.glide.q0).slerp(qE, u); if (k >= 1) S.glide = null; }
    flash.intensity = P.flash ? 1.25 : 0; HAND.update(dt); if (window.fnSkinTick) fnSkinTick(dt, S.t);
    for (const l of (W.lamps || [])) { const on = S.power && Math.sin(S.t * (l.area === 'keller' ? 7 : 2.3) + l.flick) > (l.area === 'keller' ? -.9 : -.97) && !(Math.random() < .004); l.l.intensity = on ? l.base * .72 * (l.area === 'keller' ? .75 + Math.random() * .2 : .95 + Math.random() * .05) : 0; l.tube.material.emissiveIntensity = on ? 1.2 : .02; }
    useEdge = false; S.toastT -= dt; if (S.toastT <= 0) $('toast').classList.remove('on'); S.subT = (S.subT || 0) - dt; if (S.subT <= 0) $('sub').classList.remove('on');
    if (S.state === 'menu') menuCam(dt);
    if (W.flags) for (const f of W.flags) { const p = f.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = f.base[i * 3]; p.setZ(i, Math.sin(x * 2.2 + S.t * 1.3 + f.ph) * .05 * (x + 1.2)); } p.needsUpdate = true; }
    if (W.dust) W.dust.visible = false;
    POST.mat.uniforms.red.value = Math.max(0, (POST.mat.uniforms.red.value || 0) - dt * .8); POST.render(scene, camera, S.t);
  }
  let mT = 0; function menuCam(dt) { mT += dt; if (!built) { buildWorld(); setupGraph(); spawnChars(); } camera.position.set(11 + Math.sin(mT * .1) * 5, 1.4, 40 + Math.sin(mT * .05) * 20); camera.lookAt(11, 1.4, 70); RU.anim('walk', dt, .5); RU.x = 11; RU.z = 64 + Math.sin(mT * .2) * 3; RU.yaw = Math.PI; place(RU); for (const l of W.lamps) { l.l.intensity = Math.random() < .02 ? 0 : l.base * .6; } }
  renderLobby(); requestAnimationFrame(loop);
  window.FNX = { T, scene, flash, canvas, S, W, get RU() { return RU; }, built: () => built };
  if (DEBUG) window.FN = { REND: R, S, P, W, startGame, ending, caught, get RU() { return RU; }, get N2() { return N2; }, ITEMS, applyAct, nextDay };
})();
