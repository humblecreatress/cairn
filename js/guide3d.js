/* Le guide en 3D : rejoue les poses de EXOS sur l'avatar. Même mode d'emploi que Guide. */
const K3 = .0912, BASE = .25;                      // unités de EXOS -> unités du modèle
const Scene3 = (() => {
  let R, scene, av, cam, sol, feux, props, cle = '', perdu = false; const lieux = {};
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  function pret() {
    if (R) return true;
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0, 0);
    R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); perdu = true; }); R.domElement.addEventListener('webglcontextrestored', () => { perdu = false; });
    scene = new THREE.Scene(); feux = Av.eclairage(scene, R); av = new Av.Avatar({ cheveux: 'attache' }); scene.add(av.racine);
    sol = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .26, color: '#5A4030' })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
    cam = new THREE.PerspectiveCamera(20, 1, 1, 200); preparer(); return true;
  }

  /* ---------- Squelette : repères de repos ---------- */
  const I = Av.I, rep = {}, q = () => new THREE.Quaternion(), Qm = (a, b, c) => q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, c));
  const base = (dir, axe) => { const d = dir.clone().normalize(), h = axe.clone().addScaledVector(d, -axe.dot(d)).normalize(); return Qm(h, d, h.clone().cross(d)); };
  function preparer() {
    const J = Av.D.joints.map(j => v(...j)), D = Av.D;
    for (const s of ['.L', '.R']) {
      const c = s === '.L' ? 1 : -1, i = c > 0 ? 0 : 1, U = J[I['avant' + s]].clone().sub(J[I['bras' + s]]), F = J[I['main' + s]].clone().sub(J[I['avant' + s]]), ax = U.clone().cross(F).normalize();
      const pa = v(...D.paume[i]).sub(J[I['main' + s]]), ac = v(...D.petit[i]).sub(v(...D.index[i]));
      const n = pa.clone().normalize().cross(ac).multiplyScalar(-c).normalize();     // normale de la paume
      rep['b' + s] = base(U, ax).invert(); rep['a' + s] = base(F, ax).invert(); rep['m' + s] = base(pa, n).invert(); rep['pl' + s] = pa.length() * .95;
      const A = J[I['tibia' + s]].clone().sub(J[I['cuisse' + s]]), B = J[I['pied' + s]].clone().sub(J[I['tibia' + s]]), X = v(1, 0, 0);
      rep['c' + s] = base(A, X).invert(); rep['t' + s] = base(B, X).invert();
    }
  }
  /* En cuisine : elle remue la sauce, puis la goûte toutes les 13 secondes */
  const CASS = v(-.9, 9.35, 4.7), bouche = (x, y, z) => { const h = av.J[I.head], o = Av.D.yeux.L[0]; return av.sq.bones[I.head].localToWorld(v(x, o[1] - h[1] - .78 + y, o[2] - h[2] + .28 + z)); }, gout = t => { const u = t % 13, s = THREE.MathUtils.smoothstep; return s(u, 7.5, 8.7) * (1 - s(u, 10.9, 12)); };
  function cuisiniere(s, t) {
    if (s === '.L') return { M: v(2.5, 10.45, 2.75), H: v(-.35, -.15, 1).normalize(), N: v(-.15, -1, -.2).normalize(), po: v(1, -.5, -.6) };
    const g = gout(t), a = t * 2.5, b = bouche(-1.5, -.95, 1.35), r = v(CASS.x - .75 + Math.cos(a) * .55, 11.55, CASS.z - 1.25 + Math.sin(a) * .5);
    return { M: r.lerp(b, g).add(v(0, Math.sin(g * Math.PI) * .3, Math.sin(g * Math.PI) * .7)), H: v(.35, -.35, 1).lerp(v(.8, .5, .15), g).normalize(), N: v(.6, -.75, -.3).lerp(v(.1, -.1, -1), g).normalize(), po: v(-1, -.55, -.35), g };
  }
  const setMonde = (b, Q) => { const p = b.parent.getWorldQuaternion(q()); b.quaternion.copy(p.invert().multiply(Q)); b.updateWorldMatrix(false, true); };
  function deuxOs(A, B, cible, pole, l1, l2) {     // articulation intermédiaire
    const d = cible.clone().sub(A), n = Math.min(d.length(), (l1 + l2) * .9985), u = d.normalize(); n < .1 && u.set(0, -1, 0);
    const k = Math.max(-1, Math.min(1, (n * n + l1 * l1 - l2 * l2) / (2 * n * l1))), w = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    return { m: A.clone().addScaledVector(u, l1 * k).addScaledVector(w, l1 * Math.sqrt(1 - k * k)), e: A.clone().addScaledVector(u, n), axe: w.clone().cross(u) };
  }
  const rx = a => q().setFromAxisAngle(v(1, 0, 0), a), borne = (x, a, b) => Math.max(a, Math.min(b, x));

  function poser(P, F, e, t) {
    const S = av.sq.bones, B = n => S[I[n]], P3 = (p, x) => F ? v(p[0] * K3, p[1] * K3 + BASE, x) : v(x, p[1] * K3 + BASE, p[0] * K3);
    av.repos(); av.avantBras = /^plank|^enfant|^laterale/.test(e.ident);
    const dx = P.s[0] - P.h[0], dy = P.s[1] - P.h[1], incl = Math.atan2(dx, dy), c = F ? 0 : P.v[1], beta = borne(Math.atan(c / 26), -.75, .75), tete = P.v[0] * Math.PI / 180;
    const rot = a => F ? q().setFromAxisAngle(v(0, 0, 1), -a) : rx(a), souffle = Math.sin(t * 1.7) * .012;
    const h = P3(P.h, 0), hq = rot(incl - beta), cl = av.J[I['cuisse.L']], hj = av.J[I.hips];
    B('hips').quaternion.copy(hq); B('hips').position.copy(h).sub(v(0, cl[1] - hj[1], cl[2] - hj[2]).applyQuaternion(hq)); av.racine.updateMatrixWorld(true);
    setMonde(B('spine'), rot(incl)); setMonde(B('chest'), rot(incl + beta).multiply(rx(-souffle))); setMonde(B('neck'), rot((incl + beta + tete) / 2)); setMonde(B('head'), rot(tete).multiply(rx(souffle)));
    { let D = 0, X = 0, T_ = 1; for (const [s, f] of [['.R', F ? P.g : P.f], ['.L', F ? P.f : P.g]]) { const j = av.J, a = v(...j[I['cuisse' + s]]), b = v(...j[I['tibia' + s]]), c = v(...j[I['pied' + s]]), d = B('cuisse' + s).getWorldPosition(v()).distanceTo(P3(f, F ? 0 : (s === '.L' ? .92 : -.92))); if (d > D) { D = d; T_ = a.distanceTo(b) + b.distanceTo(c); X = D / T_; } }
      if (Math.abs(incl) < 1.35 && P.h[1] > 70) { const m = THREE.MathUtils.smoothstep(X, .9, .965); B('hips').position.y += Math.max(0, .993 * T_ - D) * m; av.racine.updateMatrixWorld(true); } }
    const mains = {}, couche = Math.abs(incl) > 1.1;
    for (let [s, m, f, pa] of [['.R', F ? P.b : P.a, F ? P.g : P.f, F ? P.p[1] : P.p[0]], ['.L', F ? P.a : P.b, F ? P.f : P.g, F ? P.p[0] : P.p[1]]]) {
      const k = s === '.L' ? 1 : -1;
      /* jambe */
      const A = B('cuisse' + s).getWorldPosition(v()), l1 = v(...av.J[I['tibia' + s]]).distanceTo(v(...av.J[I['cuisse' + s]])), l2 = v(...av.J[I['pied' + s]]).distanceTo(v(...av.J[I['tibia' + s]]));
      const T = P3(f, F ? (e.pz || 0) * K3 : k * .92); let u = T.clone().sub(A).normalize();
      const pole = e.cote ? v(e.pz ? -1 : 0, 0, 1) : F ? v(k * .45, 0, 1) : v(k * .12, -u.z * 0 + u.z, -u.y).normalize();
      const g = deuxOs(A, 0, T, pole, l1, l2), fin = g.e.clone().sub(g.m);
      setMonde(B('cuisse' + s), base(g.m.clone().sub(A), g.axe).multiply(rep['c' + s])); setMonde(B('tibia' + s), base(fin, g.axe).multiply(rep['t' + s]));
      const pr = -pa * Math.PI / 180, ouv = F ? k * .18 : k * .05; setMonde(B('pied' + s), e.cote ? rot(incl).multiply(rx(e.pz ? 1.5 : 0)) : q().setFromAxisAngle(v(0, 1, 0), ouv).multiply(rx(pr)));
      if (pa < 0 && f[1] < 26) setMonde(B('orteil' + s), q().setFromAxisAngle(v(0, 1, 0), ouv).multiply(rx(pr * .15)));
      /* bras */
      const E = B('bras' + s).getWorldPosition(v()), b1 = v(...av.J[I['avant' + s]]).distanceTo(v(...av.J[I['bras' + s]])), b2 = v(...av.J[I['main' + s]]).distanceTo(v(...av.J[I['avant' + s]])), pl = rep['pl' + s];
      if (F) { const w = 1 - THREE.MathUtils.smoothstep(Math.hypot(Math.abs(m[0]) - 23, m[1] - 86), 2, 26), u2 = e.poids ? THREE.MathUtils.smoothstep(m[1], 150, 176) : 0; m = [m[0] + k * (6 * w - 2 * u2), m[1] - 30 * w + 30 * u2]; }
      if (e.ident === 'repos') m = [k * 29, 58 + (m[1] - 97) * .5];
      const sol = m[1] <= 9.5 && !e.poids, mur = e.mur, table = e.table;
      let lat = 1.5; if (!F) { if (e.poids === 'g') lat = .42; else if (Math.hypot(m[0] - P.h[0], m[1] - P.h[1]) < 30 && !couche) lat = 2.1; else if (couche && Math.abs(m[0] - P.h[0]) < 14 && m[1] < 20) lat = 2.15; if (sol && !couche) lat = 1.6; if (e.bande) lat = .9; if (e.ident === 'respi') lat = .6; }
      let zf = .55; if (F) { const haut = m[1] > 128, large = Math.abs(m[0]) > 34; zf = haut ? .35 : large || m[1] < 80 ? .3 : .55; }
      if (e.ident === 'apart') zf = Math.max(.3, Math.sqrt(Math.max(0, 23 - (Math.abs(m[0]) * K3 - 1.56) ** 2)));
      let M = P3(m, F ? zf : k * lat), po, H, N;
      if (F) po = v(k, m[1] > 120 ? -.25 : -.1, m[1] > 120 ? .15 : -.75);
      else { const d2 = M.clone().sub(E).normalize(); po = v(k * .42, -d2.z, d2.y); if (po.length() < .3) po.set(k, 0, -1); if (couche && dx < 0 && !sol) po = v(k, -.8, 0); }
      if (sol || table) { const y = table ? 57 * K3 + BASE + .1 : .42; H = v(0, 0, 1); N = v(0, -1, 0); M.y = y; if (sol && e.cote) { M.x = E.x; M.z = b2 + .1; po = v(0, -1, 0); } else if (sol && av.avantBras) { M.z -= pl; po = v(k * .12, .2, -1); } }
      else if (e.cuisine) { const c = cuisiniere(s, t); M = c.M; H = c.H; N = c.N; po = c.po; }
      else if (mur) { H = v(0, 1, 0); N = v(0, 0, 1); M.z = 62 * K3 - .28; M.y -= .3; }
      else { const D = M.clone().sub(E), n = D.length(), tot = b1 + b2 + pl, m2 = THREE.MathUtils.smoothstep(Math.hypot(m[0] - (F ? P.s[0] + k * 16 : P.s[0]), m[1] - P.s[1] + 2) / 56, .8, .95); M = E.clone().addScaledVector(D.normalize(), Math.min(n, tot) * (1 - m2) + tot * .985 * m2 - pl); }
      const a = deuxOs(E, 0, M, po.normalize(), b1, b2), av2 = a.e.clone().sub(a.m).normalize();
      setMonde(B('bras' + s), base(a.m.clone().sub(E), a.axe).multiply(rep['b' + s]));
      if (!H) { H = av2.clone(); N = v(-k, 0, 0); if (Math.abs(H.x) > .8) N = v(0, -1, 0); if (e.poids === 'g') N = v(-k, 0, 0); if (F && m[1] > 128) N = v(0, 0, 1); if (e.bande === 'mains') N = v(0, -1, 0).lerp(v(0, 0, 1), m[1] > 128 ? 1 : 0); }
      const Qm_ = base(H, N).multiply(rep['m' + s]); let Qa = base(av2, a.axe).multiply(rep['a' + s]);
      { const rel = Qa.clone().invert().multiply(Qm_), ax = v(...av.J[I['main' + s]]).sub(v(...av.J[I['avant' + s]])).normalize(), pr2 = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z; let an = 2 * Math.atan2(pr2, rel.w); if (an > Math.PI) an -= 2 * Math.PI; if (an < -Math.PI) an += 2 * Math.PI; Qa = Qa.multiply(q().setFromAxisAngle(ax, borne(an * .5, -1.2, 1.2))); }
      setMonde(B('avant' + s), Qa); setMonde(B('main' + s), Qm_);
      const O = B('main' + s).getWorldPosition(v()); mains[s] = { p: O.clone().addScaledVector(H, pl * 1.02).addScaledVector(N, av.poing ? .2 : .1), H: H.clone(), N: N.clone(), ax: H.clone().cross(N).normalize() };
    }
    return mains;
  }

  /* ---------- Expressions : le visage suit le geste, le souffle et la fatigue ---------- */
  const CARDIO = new Set(['marche', 'genouxH', 'stepjack', 'boxe']), CALME = new Set(['bras', 'chatvache', 'enfant', 'hanche', 'respi']), YEUXCLOS = { enfant: .95, respi: .9, hanche: .25 };
  const POUSSE = /^(pousse|remonte|repousse|monte|tire|écarte|redresse|étire|tends|souffle|l’autre)/i, onde = x => .5 + .5 * Math.sin(x);
  function humeur(G, e) {                          // -> réglages du visage visés, 0 à 1
    const id = e.ident, t = G.t, h = G.o.humeur?.() || {}, f = borne(h.fatigue ?? .35, 0, 1), k = G.k[Math.max(0, G.ph3)] || {}, eff = POUSSE.test(k.l || '') && !/lentement/.test(k.l) ? 1 : 0;
    if (id === 'victoire') return { sourire: 1, ouvre: .22 + .12 * onde(t * 7), plisse: .35, leve: .6, cam: 1 };
    if (id === 'salut') return { sourire: .85, ouvre: .10, leve: .35 + .3 * onde(t * 2.4), cam: 1 };
    if (id === 'cuisine') { const g = gout(t), r = onde(t * .8); return { sourire: .45 + .35 * g + .15 * r, clos: g > .9 ? .85 : 0, leve: .3 * g, ouvre: g > .3 && g < .9 ? .22 : 0, cam: t % 13 < 3.2 ? 1 : 0, bas: t % 13 >= 3.2 && g < .5 ? 1 : 0 }; }
    if (id === 'repos') return { sourire: .38 + .2 * onde(t * .5), leve: .25 * onde(t * .37 + 2), cam: 1 };
    if (h.repos) { const s = borne(h.depuis / 7, 0, 1), r = onde(t * 3.4); return { souffle: (1 - s) * .55 * r, ouvre: (1 - s) * .16 * (1 - r), triste: (1 - s) * .55, clos: (1 - s) * .25, sourire: s * .6, leve: s * .2, cam: s }; }      // reprend son souffle, puis sourit
    if (CALME.has(id)) { const s = /^souffle/i.test(k.l || ''); return { sourire: .32, souffle: s ? .35 : 0, triste: .15, clos: YEUXCLOS[id] || 0, leve: id === 'bras' ? .3 : 0 }; }
    if (CARDIO.has(id)) { const r = onde(t * (3.2 + 2.6 * f)); return id === 'boxe' ? { fronce: .6 + .3 * f, plisse: .3, souffle: .55 * r, sourire: -.15 } : { sourire: .5 - .45 * f, souffle: (.15 + .5 * f) * r, ouvre: (.05 + .15 * f) * (1 - r), triste: .5 * f, leve: .2 * (1 - f) }; }
    if (id.startsWith('plank')) return { fronce: .45 + .45 * f, serre: .15 + .7 * f * (1 - eff), souffle: eff * (.35 + .3 * f), plisse: .15 + .45 * f, sourire: -.2 };
    return eff ? { fronce: .45 + .5 * f, souffle: .5 * (1 - f * .6), serre: .15 + .75 * f, plisse: .15 + .5 * f, sourire: -.2 - .2 * f }        // pousse : souffle, puis grimace quand la fin approche
      : { fronce: .25 + .2 * f, ouvre: .05 + .08 * f, triste: .35 * f, sourire: .12 * (1 - f) };                                               // redescend : inspire, concentrée
  }
  const TRAITS = ['sourire', 'ouvre', 'souffle', 'serre', 'plisse', 'ecarquille', 'fronce', 'leve', 'triste', 'clos', 'gx', 'gy'];
  function mimer(G, e) {
    const c = humeur(G, e), t = G.t, dt = t - (G.tv ?? -9), sec = dt < 0 || dt > .5 || !G.vis; G.tv = t; const x = G.vis ||= {};
    if (c.cam) { const h = av.sq.bones[I.head], p = h.parent && h.worldToLocal(cam.position.clone()), y = p.y - 1; c.gx = borne(Math.atan2(p.x, Math.abs(p.z)), -.26, .26) * c.cam; c.gy = borne(Math.atan2(y, Math.hypot(p.x, p.z)), -.16, .16) * c.cam; if (p.z < 0) c.gx = c.gy = 0; }
    else { c.gx = Math.sin(Math.floor(t / 2.3) * 2.4) * .06; c.gy = 0; }
    if (c.bas) { c.gx = -.06; c.gy = -.2; }
    for (const n of TRAITS) { const v = c[n] || 0, w = n[0] === 'g' ? 14 : 7; x[n] = sec ? v : x[n] + (v - x[n]) * (1 - Math.exp(-w * dt)); }
    const cy = Math.floor(t / 3.4), u = t - cy * 3.4 - 1.1 - 1.5 * (cy * .618 % 1), cl = u > 0 && u < .22 ? (u < .07 ? u / .07 : 1 - (u - .07) / .15) : 0;      // clignements irréguliers
    av.visage(x, Math.max(cl, x.clos) * 1.25); av.regard(x.gx, x.gy);
  }

  /* ---------- Décor et matériel ---------- */
  const mat = (c, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
  const boite = (w, h, d, m, x = 0, y = 0, z = 0, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g?.add(b); return b; };
  const cyl = (r, h, m, g, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g?.add(b); return b; };
  function haltere() { const g = new THREE.Group(), a = mat('#CDBFB2', .3, { metalness: .8 }), n = mat('#B98A72', .45); cyl(.13, 1.5, a, g); for (const s of [1, -1]) { cyl(.44, .42, n, g, 0, s * .78); cyl(.36, .16, n, g, 0, s * 1.06); } return g; }
  function decor(e, F) {
    if (props) { props.traverse(o => { o.geometry?.dispose(); }); scene.remove(props); }
    const g = props = new THREE.Group(), k = K3; scene.add(g); g.h = []; g.b = [];
    if (e.tapis) { const m = boite(6.4, .16, 224 * k, mat('#D9B8AE', .85), 0, .08, 0, g); m.castShadow = false; if (F) m.rotation.y = Math.PI / 2; }
    if (e.mur) { const m = boite(9, 19, .5, mat('#F7EFE4', .95), 0, 9.5, 62 * k + .25, g); m.castShadow = false; boite(9, .7, .62, mat('#DDCBB6', .9), 0, .35, 62 * k + .2, g); }
    if (e.chaise != null) { const c = new THREE.Group(), b = mat('#C9A486', .6), p = mat('#9A765C', .6); c.position.z = e.chaise * k; if (e.chaiseInv) c.rotation.y = Math.PI; for (const x of [-1.7, 1.7]) for (const z of [-1.6, 1.6]) cyl(.16, 3.8, p, c, x, 1.9, z); boite(4, .4, 4, b, 0, 3.75, 0, c); for (const x of [-1.7, 1.7]) cyl(.15, 4.4, p, c, x, 6, -1.75); boite(4, 1.9, .3, b, 0, 7.6, -1.75, c); g.add(c); }
    if (e.table) { const b = mat('#C9A486', .6), p = mat('#9A765C', .6); boite(9, .5, 7, b, 0, 57 * k + BASE - .25, 77 * k, g); for (const x of [-4, 4]) for (const z of [50, 104]) cyl(.22, 5, p, g, x, 2.5, z * k); }
    if (e.cuisine) {
      const n = mat('#4A3A31', .35, { metalness: .3 }), b = mat('#B98A65', .6), s = mat('#D9663F', .35), c = g.k = new THREE.Group(); c.position.copy(CASS); g.add(c);
      const bol = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.75, 0], [2.02, .18], [2.12, 1.15], [2.02, 1.15], [1.92, .3], [0, .22]].map(p => new THREE.Vector2(...p)), 48), n); bol.castShadow = bol.receiveShadow = true; c.add(bol); cyl(1.96, .1, s, c, 0, .72, 0).castShadow = false;
      const cr = mat('#F6E3C6', .4); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(.35 + i * .3, .05, 8, 40, 2.6), cr); o.rotation.set(Math.PI / 2, 0, i * 2.1); o.position.y = .78; c.add(o); } for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), mat('#7F9468', .7)); f.scale.set(1.3, .3, .7); f.position.set(Math.cos(i * 2.4) * (.4 + i * .14), .8, Math.sin(i * 2.4) * (.4 + i * .14)); f.rotation.y = i; c.add(f); }
      const q1 = CASS.clone().add(v(1.95, .85, -.55)), m = cyl(.17, 1, b, g); g.man = [m, q1];
      g.cuil = new THREE.Group(); g.add(g.cuil); cyl(.09, 3.1, b, g.cuil, 0, -.95, 0); const t = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), b); t.scale.set(1, 1.35, .4); t.position.y = -2.65; t.castShadow = true; g.cuil.add(t);
      g.vap = []; for (let i = 0; i < 5; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: Scene3.brume ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(255,250,242,.9)'); d.addColorStop(1, 'rgba(255,250,242,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false })); g.add(o); g.vap.push(o); }
    }
    if (e.poids) for (let i = 0; i < (e.poids === 2 ? 2 : 1); i++) { const h = haltere(); g.add(h); g.h.push(h); }
    if (e.bande) { const m = mat('#C98F84', .5); for (let i = 0; i < 2; i++) { const b = cyl(.11, 1, m, g); g.b.push(b); } }
  }
  const relier = (b, A, B) => { const d = B.clone().sub(A), n = d.length(); b.position.copy(A).addScaledVector(d, .5); b.scale.set(1, n, 1); b.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); };
  function tenir(e, M, F, t) {
    const g = props; if (!g) return; const Y = v(0, 1, 0);
    if (e.cuisine) {                               // la cuillère suit le poing : tête dans la sauce, ou à la bouche
      const k = gout(t), p = M['.R'].p, l = M['.L'].p; relier(g.man[0], g.man[1], l.clone().add(l.clone().sub(g.man[1]).normalize().multiplyScalar(.45))); const but = v(CASS.x + Math.cos(t * 2.5) * .8, CASS.y + .75, CASS.z + Math.sin(t * 2.5) * .75).lerp(bouche(0, 0, .12), k);
      const d = but.clone().sub(p), n = d.length(); g.cuil.position.copy(p); g.cuil.quaternion.setFromUnitVectors(v(0, -1, 0), d.normalize()); g.cuil.scale.setScalar(1); g.cuil.position.addScaledVector(d, n - 2.95);
      g.vap.forEach((o, i) => { const u = (t * .22 + i / 5) % 1; o.position.set(CASS.x + Math.sin(i * 2.3 + u * 3) * .7, CASS.y + 1 + u * 5, CASS.z + .3 + Math.cos(i * 1.7) * .6); o.scale.setScalar(1.1 + u * 2.2); o.material.opacity = Math.sin(u * Math.PI) * .2; });
      return;
    }
    if (e.poids === 'g') { g.h[0].position.copy(M['.L'].p).add(M['.R'].p).multiplyScalar(.5); g.h[0].quaternion.identity(); if (e.ident === 'pontL') g.h[0].quaternion.setFromUnitVectors(Y, v(1, 0, 0)); }
    else g.h.forEach((h, i) => { const m = M[(i ? 1 : 0) ^ (g.mir && g.h.length < 2 ? 1 : 0) ? '.L' : '.R']; h.position.copy(m.p); h.quaternion.setFromUnitVectors(Y, m.ax); });
    if (g.b.length) { const [a, b] = [M['.R'].p, M['.L'].p]; if (e.bande === 'pieds') { const S = av.sq.bones; relier(g.b[0], a, S[I['orteil.R']].getWorldPosition(v()).add(v(0, .3, .5))); relier(g.b[1], b, S[I['orteil.L']].getWorldPosition(v()).add(v(0, .3, .5))); } else { const m = a.clone().add(b).multiplyScalar(.5); if (m.y < 14.4) m.z = Math.max(m.z, 1.75); relier(g.b[0], a, m); relier(g.b[1], m, b); } }
  }

  /* ---------- Accessoires de tête ---------- */
  let acc = null, accId = null;
  /* Chaque couvre-chef a son repère : centre du bord (y, z), inclinaison, demi-axes. Les cheveux, chignon compris, sont ramenés dessous. */
  const CHEF = { casquette: { y: 7.66, z: .45, inc: -.17, a: 1.18, b: 1.18, c: 1.36 }, bonnet: { y: 7.60, z: .44, inc: -.20, a: 1.19, b: 1.24, c: 1.36 }, bandeau: { y: 7.86, z: .43, inc: -.24, a: 1.13, c: 1.25 } };
  const tasser = k => A => { const C = Math.cos(k.inc), S = Math.sin(k.inc); for (let i = 0; i < A.length; i += 3) {
    const Y = A[i + 1] - k.y, Z = A[i + 2] - k.z, y = Y * C + Z * S, z = Z * C - Y * S, x = A[i], h = Math.hypot(x / k.a, z / k.c); let nx = x, ny = y, nz = z;
    if (k.b) { if (y > 0) { const d = Math.hypot(h, y / k.b), m = .925 - .4 * THREE.MathUtils.smoothstep(y, .15, .5); if (d > m) { const e = m / d; nx *= e; ny *= e; nz *= e; } } else { const m = .925 + THREE.MathUtils.smoothstep(-y, .05, .6) * .5; if (h > m) { nx *= m / h; nz *= m / h; } } }
    else { const m = .985 + THREE.MathUtils.smoothstep(Math.abs(y), .07, .42) * .8; if (h > m) { nx *= m / h; nz *= m / h; } }
    A[i] = nx; A[i + 1] = k.y + ny * C - nz * S; A[i + 2] = k.z + nz * C + ny * S; } };
  function coiffe(id) {
    if (accId === id) return; accId = id; acc?.removeFromParent(); acc = null; const k = CHEF[id]; av.coiffeSous(k ? tasser(k) : null); if (!id) return;
    const g = acc = new THREE.Group(), h = av.J[I.head], nr = mat('#16323A', .3);
    if (k) {
      const t = new THREE.Group(); t.position.set(0, k.y - h[1], k.z - h[2]); t.rotation.x = k.inc; g.add(t);
      const pose = (geo, m, x, y, z) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = true; t.add(b); return b; };
      const dome = c => { const m = mat(c, .85); pose(new THREE.SphereGeometry(1, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0, 0).scale.set(k.a, k.b, k.c); };
      const bord = (c, r, haut, y = 0) => { const b = pose(new THREE.TorusGeometry(1, r, 14, 72), mat(c, .9), 0, y, 0); b.rotation.x = Math.PI / 2; b.scale.set(k.a, k.c, haut); };
      if (id === 'bandeau') bord('#E6C7A4', .042, 2.6);
      if (id === 'casquette') { dome('#B98A72'); bord('#A77A63', .022, 2.2, .03); const v2 = pose(new THREE.CylinderGeometry(1, 1, .05, 48, 1, false, -Math.PI / 2, Math.PI), mat('#8A6650', .75), 0, .17, k.c * .62); v2.scale.set(.98, 1, 1.22); v2.rotation.x = .30; const p = pose(new THREE.SphereGeometry(.06, 16, 10), mat('#8A6650', .75), 0, k.b, 0); p.scale.y = .5; }
      if (id === 'bonnet') { dome('#E23D1C'); bord('#ffffff', .075, 2.3, .06); pose(new THREE.SphereGeometry(.21, 24, 16), mat('#ffffff', .95), 0, k.b + .13, 0); }
    }
    if (id === 'lunettes') { for (const s of ['L', 'R']) { const [c, r] = Av.D.yeux[s], t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.55, .032, 12, 44), nr); t.position.set(c[0] * 1.02 - h[0], c[1] - h[1] - .02, c[2] - h[2] + r * 1.56); g.add(t); const b = cyl(.03, 1.3, nr, g, Math.sign(c[0]) * .98, c[1] - h[1] + .06, c[2] - h[2] - .35); b.rotation.x = Math.PI / 2; } const p = cyl(.03, .12, nr, g, 0, Av.D.yeux.L[0][1] - h[1] + .06, Av.D.yeux.L[0][2] - h[2] + Av.D.yeux.L[1] * 1.62); p.rotation.z = Math.PI / 2; }
    av.sq.bones[I.head].add(g);
  }

  const miroir = (P, F) => F ? { ...P, h: [-P.h[0], P.h[1]], s: [-P.s[0], P.s[1]], a: [-P.b[0], P.b[1]], b: [-P.a[0], P.a[1]], f: [-P.g[0], P.g[1]], g: [-P.f[0], P.f[1]], p: [P.p[1], P.p[0]], v: [-P.v[0], P.v[1]] } : { ...P, a: P.b, b: P.a, f: P.g, g: P.f, p: [P.p[1], P.p[0]] };
  let porteur = null;
  function rendre(G, ctx, w, h) {
    if (!pret() || perdu) return false; const o = G.o, e = G.e, F = G.face, te = TENUES[o.tenue] || TENUES.nuit;
    const reg = o.reglage || Scene3.reglage || { maigre: .5 }, poing = e.poids || e.bande || e.cuisine ? 1 : 0, c1 = JSON.stringify(reg) + poing;
    if (c1 !== cle) { cle = c1; av.corps(reg, poing); }
    if (porteur !== G || G.neuf) {
      porteur = G; G.neuf = false; decor(e, F);
      av.coiffer(!o.acc && (o.cheveux || (e.cache && !e.cuisine ? 'libre' : 'attache')) === 'libre' ? 'libre' : 'attache'); av.habiller(Scene3.long ? 'long' : [te.h || 'brassiere', te.b || 'short']); coiffe(o.acc || '');
      const m = av.mats; m.haut.color.set(te.top); m['lisere-haut'].color.set(te.top2); m.legging.color.set(te.leg); m['lisere-legging'].color.set(te.leg2); m.basket.color.set(te.shoe); m.logo.color.set(te.logo || te.top2);
    }
    const piece = !!o.piece, mir = piece && G.mir; props.mir = mir;
    const q0 = mir ? miroir(G.q, F) : G.q, M = poser(q0, F, e, G.t); tenir(e, M, F, G.t); mimer(G, e);
    const lieu = piece && (e.cuisine ? 'cuisine' : 'creer'); if (lieu && !lieux[lieu]) { const l = lieux[lieu] = Piece[lieu](); scene.add(l.R); scene.userData.env = null; }
    for (const k in lieux) lieux[k].R.visible = k === lieu; const ch = lieux[lieu]; sol.visible = !piece; const soir = piece && Scene3.soir(); if (ch) ch.heure(!!soir);
    feux.cle.intensity = piece ? (soir ? 1.25 : 2.3) : 2.1; feux.cle.color.set(soir ? '#FFDCC4' : '#FFE6D0'); feux.contre.intensity = piece ? (soir ? .7 : .9) : 1.7; feux.contre.color.set(soir ? '#FFB98A' : '#FFE6D2'); feux.ciel.intensity = piece ? (soir ? .3 : .3) : .35; R.toneMappingExposure = piece ? (soir ? .8 : .78) : .95;
    const env = piece ? (soir ? .42 : .62) : 1; if (scene.userData.env !== env) { scene.userData.env = env; scene.traverse(x => { if (x.material && !x.material.isMeshBasicMaterial && !x.material.isShadowMaterial) x.material.envMapIntensity = env; }); }
    const px = Math.round(w), py = Math.round(h); const T = R.getSize(new THREE.Vector2()); if (T.x !== px || T.y !== py) R.setSize(px, py, false);
    const vu = G.angle(), C = G.cadre, az = vu.az * (mir && !F ? -1 : 1) + G.az, el = vu.el, asp = px / py, k = G.q2, mg = (typeof o.marge === 'function' ? o.marge() : o.marge) || { h: 0, b: 0 }, lu = px - (mg.d || 0) * k, util = py - (mg.h + mg.b) * k;
    cam.fov = piece ? 32 : 20; const cote = Math.abs(Math.cos(az)), long = F ? 1 : piece ? .3 + .7 * Math.sqrt(1 - cote * cote) : e.tapis ? 1.02 : .94;
    const larg = Math.max(C.w * long, piece ? 70 : 0) * K3, net = Math.max(C.h * K3, larg / (lu / util)), haut = net * py / util, d = haut / 2 / Math.tan(cam.fov * Math.PI / 360) + 2;
    const cy = (C.h * K3 >= larg / (lu / util) ? C.y * K3 : (C.y - C.h / 2) * K3 + net / 2 * (piece ? .8 : .96)) + BASE, cible = F ? v(C.x * K3, cy, 0) : v(0, cy, C.x * K3);
    cam.aspect = asp; cam.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d).add(cible); cam.lookAt(cible);
    if (mg.h || mg.b || mg.d) cam.setViewOffset(px, py, (mg.d || 0) / 2 * k, (mg.b - mg.h) / 2 * k, px, py); else cam.clearViewOffset(); cam.updateProjectionMatrix(); if (piece) ch.voir(cam);
    R.render(scene, cam); ctx.clearRect(0, 0, px, py); ctx.drawImage(R.domElement, 0, 0, px, py, 0, 0, px, py); return true;
  }
  return { rendre, reglage: null, soir: () => { const h = new Date().getHours(); return h >= 19 || h < 7; }, long: false, av: () => av };
})();

const doux = matchMedia('(prefers-reduced-motion:reduce)').matches;
class Guide3D {
  constructor(box, o = {}) {
    this.box = box; this.o = { tenue: 'nuit', acc: '', ...o }; this.az = 0; this.pause = false; this.t = 0; this.last = 0; this.q2 = Math.min(2, devicePixelRatio || 1); this.lent = 0;
    const c = this.c = document.createElement('canvas'); c.className = 'guide'; c.setAttribute('role', 'img'); if (!o.fixe) c.style.touchAction = 'pan-y'; box.replaceChildren(c); this.x = c.getContext('2d');
    if (!o.fixe) { let x0 = null, a0; c.onpointerdown = e => { x0 = e.clientX; a0 = this.az; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (x0 != null) { this.az = a0 - (e.clientX - x0) * .012 * (this.mir ? -1 : 1); if (this.pause) this.draw(); } }; c.onpointerup = c.onpointercancel = () => x0 = null; }
    this.run = now => {
      if (!c.isConnected && this.last) return; const dt = this.last ? Math.min(.1, (now - this.last) / 1000) : 0;
      if (this.last && dt > .036) { if (++this.lent > 40 && this.q2 > 1) { this.q2 = Math.max(1, this.q2 - .5); this.lent = 0; } } else this.lent = Math.max(0, this.lent - 1);
      this.last = now; if (!this.pause) { this.t += dt * (this.vit || 1); const b = c.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) this.draw(); } this.raf = requestAnimationFrame(this.run);
    };
    if (o.ex) this.set(o.ex); if (!o.fixe) this.raf = requestAnimationFrame(this.run); else if (!c.clientWidth) requestAnimationFrame(() => this.draw());
  }
  stop() { cancelAnimationFrame(this.raf); }
  set(id) {
    const e = this.e = { ...EXOS[id], ident: id }, F = this.face = e.v === 'f'; this.id = id; this.t = 0; this.reps = 0; this.phase = -1; this.neuf = true; this.vis = null; this.az = this.o.az || 0; this.vn = 0; this.vt = 0; this.main = false; this.fondu = 0;
    this.k = e.k.map(x => ({ p: pose(x, F), d: x.d ?? 1.5, w: x.w ?? .25, l: x.l || '' })); this.total = this.k.reduce((s, x) => s + x.d + x.w, 0);
    this.c.setAttribute('aria-label', 'Démonstration animée : ' + e.n);
    if (this.o.vb) { const [x, y, w, h] = this.o.vb.split(' ').map(Number); this.cadre = { x: x + w / 2, y: -y - h / 2, w, h }; }
    else {
      let a = -20, b = 20, hh = 0; for (const { p } of this.k) { for (const n of ['a', 'b', 'f', 'g', 'h', 's']) { a = Math.min(a, p[n][0]); b = Math.max(b, p[n][0]); hh = Math.max(hh, p[n][1] + 10); } const r = rad(p.v[0]); a = Math.min(a, p.s[0] + Math.sin(r) * 44); b = Math.max(b, p.s[0] + Math.sin(r) * 44); hh = Math.max(hh, p.s[1] + Math.cos(r) * 46 + 14); }
      if (e.chaise != null) { a = Math.min(a, e.chaise - 22); b = Math.max(b, e.chaise + 22); } if (e.table) b = 112; if (e.mur) b = 74;
      const h = Math.max(hh, 112) + 22; this.cadre = { x: (a + b) / 2, y: h / 2 - 14, w: b - a + 44, h };
    }
    this.draw();
  }
  mirror(on) { this.mir = on; if (!this.o.piece) this.c.style.transform = on ? 'scaleX(-1)' : ''; }
  /* Points de vue : la caméra tourne, l'avatar reste au centre */
  vues() { const e = this.e, r = Math.PI / 180; return (e.cuisine ? [['Face', 6, .13], ['Trois quarts', -30, .16], ['Autre côté', 32, .2], ['D’en haut', 10, .5]] : e.mur ? [['Profil', -100, .1], ['Autre profil', 104, .12], ['De dos', -140, .2]] : this.face ? [['Face', 13, .06], ['Trois quarts', -36, .12], ['Autre côté', 42, .16], ['De dos', 158, .14], ['D’en haut', 8, .52]] : [['Trois quarts', -58, .15], ['Profil', -90, .07], ['Presque face', -30, .2], ['Autre côté', 64, .14], ['D’en haut', -48, .56]]).filter((_, i) => !this.o.angles || !this.face || this.o.angles.includes(i)).map(([n, a, el]) => ({ n, az: a * r, el })); }
  angle() { const V = this.vues(); if (!this.o.piece) return this.face ? { az: .26, el: .07 } : { az: (this.e.mur ? -104 : -58) * Math.PI / 180, el: .16 }; const a = V[(this.vn || 0) % V.length], u = this.t - (this.vt || 0); return { ...a, az: a.az + (this.o.fixeVue ? 0 : Math.sin(u * .22) * .07) }; }
  vue(n, main) { const V = this.vues(); if (main) this.main = true; if (this.c.width && !this.sansFondu && !this.pause && !doux) { const f = this.f ||= document.createElement('canvas'); f.width = this.c.width; f.height = this.c.height; f.getContext('2d').drawImage(this.c, 0, 0); this.fondu = 1; } this.vn = (n + V.length) % V.length; this.vt = this.t; this.az = 0; this.draw(); return V[this.vn].n; }
  draw() {
    const [q, ph, bouge] = Guide.prototype.frame.call(this, this.t), r = Math.floor(this.t / this.total); this.q = q; this.ph3 = ph;
    if (r !== this.reps) { this.reps = r; this.o.onRep && this.o.onRep(r); }
    if (bouge && ph !== this.phase) { this.phase = ph; this.o.onPhase && this.o.onPhase(this.k[ph].l); }
    const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return;
    const W = Math.round(w * this.q2), H = Math.round(h * this.q2); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    if (this.o.piece && this.o.auto && !this.main && !doux && this.t - (this.vt || 0) > 9 && !this.pause) this.vue((this.vn || 0) + 1);
    if (!Scene3.rendre(this, this.x, W, H)) return;
    if (this.fondu > 0) { this.fondu -= .035; const a = Math.max(0, this.fondu); this.x.globalAlpha = a * a * (3 - 2 * a); this.x.drawImage(this.f, 0, 0, W, H); this.x.globalAlpha = 1; }
  }
}
