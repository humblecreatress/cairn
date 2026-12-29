/* La chambre : décor 3D autour de l'avatar, qui reste au centre (0,0,0). 1 mètre = 10,6 unités.
   Chaque mur porte ses meubles et disparaît quand la caméra passe derrière lui. */
const Piece = (() => {
  const L = 31, H = 28, C = {}, tex = {};
  const M = (c, r = .75, o = {}) => C[c + r + (o.cle || '')] ??= new THREE.MeshStandardMaterial({ color: c, roughness: r, ...(({ cle, ...x }) => x)(o) });
  const toile = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
  const alea = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  /* Boîte aux arêtes rondes ; pli > 0 = tissu */
  function boite(w, h, d, r, m, x, y, z, g, pli = 0, n = 5) {
    const G = new THREE.BoxGeometry(w, h, d, pli ? 26 : n, pli ? 8 : n, pli ? 26 : n), p = G.attributes.position, N = G.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(); r = Math.min(r, w / 2, h / 2, d / 2);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); for (const [a, s] of [['x', w], ['y', h], ['z', d]]) { const k = v[a] / s * 2; v[a] = Math.sign(k) * (1 - Math.max(0, 1 - Math.abs(k)) ** 1.8) * s / 2; }
      c.set(...[['x', w], ['y', h], ['z', d]].map(([a, s]) => Math.max(-s / 2 + r, Math.min(s / 2 - r, v[a])))); v.sub(c).normalize(); N.setXYZ(i, v.x, v.y, v.z);
      let e = r; if (pli) { e += pli * (Math.sin(c.x * 1.1 + c.z * .7) * .5 + Math.sin(c.x * .43 - c.z * 1.3 + 2) * .6 + Math.sin(c.z * 2.1 + c.x * .3) * .25); } p.setXYZ(i, c.x + v.x * e, c.y + v.y * e, c.z + v.z * e);
    }
    if (pli) G.computeVertexNormals(); const b = new THREE.Mesh(G, m); b.position.set(x, y, z); b.receiveShadow = true; g.add(b); return b;
  }
  const cyl = (a, b, h, m, x, y, z, g, n = 28) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
  const plan = (w, h, m, x, y, z, ry, g) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); c.position.set(x, y, z); c.rotation.y = ry; g.add(c); return c; };
  const tache = () => tex.o ??= toile(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(28,20,30,.62)'); r.addColorStop(.55, 'rgba(28,20,30,.32)'); r.addColorStop(1, 'rgba(28,20,30,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  function ombre(w, d, x, z, g) { const m = C.omb ??= new THREE.MeshBasicMaterial({ map: tache(), transparent: true, depthWrite: false }); const o = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, d * 1.35), m); o.rotation.x = -Math.PI / 2; o.position.set(x, .05, z); o.renderOrder = 1; g.add(o); }
  /* Tableaux et paysage : la montagne de Cairn */
  function mont(g, w, h, ciel, plans, astre) {
    const d = g.createLinearGradient(0, 0, 0, h); ciel.forEach((c, i) => d.addColorStop(i / (ciel.length - 1), c)); g.fillStyle = d; g.fillRect(0, 0, w, h);
    if (astre) { g.fillStyle = astre[3]; g.beginPath(); g.arc(w * astre[0], h * astre[1], w * astre[2], 0, 7); g.fill(); }
    plans.forEach(([c, y, a, s], k) => { const r = alea(s); g.fillStyle = c; g.beginPath(); g.moveTo(0, h); let x = 0; g.lineTo(0, h * y); while (x < w) { const p = w * (.1 + r() * .14); g.lineTo(x + p * .5, h * (y - a * (.4 + r() * .6))); g.lineTo(x + p, h * (y - a * r() * .25)); x += p; } g.lineTo(w, h); g.fill(); });
  }
  const pierres = (g, w, h, fond, cs) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); let y = h * .82; cs.forEach((c, i) => { const l = w * (.58 - i * .1), e = h * .115; y -= e; g.fillStyle = c; g.beginPath(); g.ellipse(w / 2 + (i % 2 ? 6 : -4), y + e / 2, l / 2, e / 2 * .96, 0, 0, 7); g.fill(); }); };
  function cadre(w, h, f, x, y, z, ry, g, bois = '#6B4F3F') { const o = new THREE.Group(); boite(w + .8, h + .8, .5, .14, M(bois, .5), 0, 0, 0, o); plan(w, h, new THREE.MeshStandardMaterial({ map: toile(256, Math.round(256 * h / w), f), roughness: .55 }), 0, 0, .27, 0, o); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); }
  function feuillage(g, x, y, z, n, ech, c = ['#8C9A78', '#77866A', '#A5B08E'], s = 5) {
    const r = alea(s); for (let i = 0; i < n; i++) {
      const G = new THREE.PlaneGeometry(1.7, 5.4, 4, 8), p = G.attributes.position; for (let k = 0; k < p.count; k++) { const u = (p.getY(k) + 2.7) / 5.4, l = Math.sin(Math.PI * Math.min(1, u * .93 + .07)) ** .75; const X = p.getX(k) * l; p.setXYZ(k, X, u * 5.4 - u * u * 1.7, u * u * 2.6 + Math.abs(X) * .35); } G.computeVertexNormals();
      const f = new THREE.Mesh(G, M(c[i % c.length], .6, { side: 2, cle: 'f' })); f.position.set(x, y + r() * 2.2 * ech, z); f.rotation.set(-.15 + r() * .75, i * 2.4, 0, 'YXZ'); f.scale.setScalar(ech * (.7 + r() * .5)); g.add(f);
    }
  }
  function lampe(g, x, y, z, e = 1) { cyl(.9 * e, 1.1 * e, .4 * e, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), x, y + .2 * e, z, g); cyl(.14 * e, .14 * e, 3.4 * e, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), x, y + 2 * e, z, g); const a = cyl(1.25 * e, 1.95 * e, 2.5 * e, C.abat, x, y + 4.6 * e, z, g); a.material.side = 2; }

  /* Réunit les objets d'un mur par matière : dix fois moins d'appels de dessin sur téléphone */
  function fondre(g) {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), T = new Map();
    g.traverse(o => { if (o.isMesh && !(o.material.isMeshBasicMaterial && o.material.transparent)) (T.get(o.material) || T.set(o.material, []).get(o.material)).push(o); });
    T.forEach((L, m) => { if (L.length < 2) return; const A = { position: [], normal: [], uv: [] }, I = []; let b = 0, rs = false;
      for (const o of L) { const G = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const k in A) for (const x of G.attributes[k].array) A[k].push(x); for (const x of G.index.array) I.push(x + b); b += G.attributes.position.count; rs ||= o.receiveShadow; o.geometry.dispose(); o.removeFromParent(); }
      const G = new THREE.BufferGeometry(); for (const k in A) G.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); G.setIndex(I); const o = new THREE.Mesh(G, m); o.receiveShadow = rs; g.add(o); });
  }
  function creer() {
    const R = new THREE.Group(), murs = {};
    C.abat = new THREE.MeshStandardMaterial({ color: '#FFF1DA', roughness: .9, emissive: '#FFB765', emissiveIntensity: .15 });
    C.glace = new THREE.MeshBasicMaterial({ map: toile(128, 128, (g, w) => { const d = g.createLinearGradient(0, 0, w, w); ['#e6dccf', '#f6efe6', '#d8cab9', '#ece1d3'].forEach((c, i) => d.addColorStop([0, .42, .44, 1][i], c)); g.fillStyle = d; g.fillRect(0, 0, w, w); }) });
    /* sol */
    const bois = toile(1024, 1024, (g, w) => { const r = alea(9), n = 9, l = w / n; for (let i = 0; i < n; i++) { let y = -r() * 500; while (y < w) { const h = 330 + r() * 260, t = r(); g.fillStyle = `hsl(${29 + t * 4} ${34 + t * 8}% ${70 + t * 8}%)`; g.fillRect(i * l, y, l - 1.6, h - 1.6); g.globalAlpha = .1; g.strokeStyle = '#8A6448'; for (let k = 0; k < 9; k++) { const x = i * l + r() * l; g.beginPath(); g.moveTo(x, y + 4); g.bezierCurveTo(x + r() * 12 - 6, y + h * .3, x + r() * 12 - 6, y + h * .7, x, y + h - 5); g.stroke(); } g.globalAlpha = 1; y += h; } } }, [1.6, 1.6]);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, L * 2), new THREE.MeshStandardMaterial({ map: bois, roughness: .5 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; R.add(sol);
    const tapis = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 15.6, .12, 72), M('#F3EADD', 1)); tapis.position.y = -.0; tapis.receiveShadow = true; R.add(tapis); ombre(33, 33, 0, 0, R);
    const lis = new THREE.Mesh(new THREE.TorusGeometry(14.1, .16, 6, 90), M('#C9A08C', 1)); lis.rotation.x = Math.PI / 2; lis.scale.z = .3; lis.position.y = .06; R.add(lis);
    /* murs : même peinture, un dégradé doux vers le bas en guise d'ombre */
    const peint = toile(64, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ece4da'); d.addColorStop(.25, '#ffffff'); d.addColorStop(.8, '#f8f3ec'); d.addColorStop(1, '#ddd0c2'); g.fillStyle = d; g.fillRect(0, 0, w, h); });
    C.mur = new THREE.MeshStandardMaterial({ map: peint, color: '#F6E8D8', roughness: .95 });
    for (const [k, x, z, ry] of [['n', 0, -L, 0], ['s', 0, L, Math.PI], ['o', -L, 0, Math.PI / 2], ['e', L, 0, -Math.PI / 2]]) { const g = murs[k] = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.add(g); const m = plan(L * 2, H, C.mur, 0, H / 2, 0, 0, g); m.receiveShadow = true; boite(L * 2, 1.3, .4, .1, M('#FAF4EA', .6), 0, .65, .2, g, 0, 1); }

    /* --- mur du fond : lit, chevets, tableaux --- (repère local : x à droite, z vers la pièce) */
    { const g = murs.n, lx = 15.5, blanc = M('#FBF5EC', .95), cor = M('#D6A595', .95);
      boite(20, 11.5, 1.8, .8, M('#C39C7C', .9), lx, 6.2, 1.1, g); for (const i of [-1, 0, 1]) boite(6, 9.6, .7, .6, M('#D3B090', .95), lx + i * 6.3, 6.6, 2, g);
      boite(18.4, 2.6, 22, .5, M('#A98468', .7), lx, 2, 12.2, g); boite(17.8, 2.8, 21.4, 1.1, blanc, lx, 4.5, 12.2, g);
      boite(19, 1.9, 15.6, .9, M('#F1E6D7', .97), lx, 5.7, 15.4, g, .13); boite(19.5, 1.3, 6.4, .6, cor, lx, 6.75, 19.4, g, .12);
      for (const s of [-1, 1]) { const o = boite(7.6, 2.6, 4.8, 1.2, blanc, lx + s * 4.4, 7.4, 4.4, g, .1); o.rotation.x = -.42; } const c = boite(5, 4.6, 1.9, .9, M('#E3C39C', .95), lx, 8, 6.7, g, .06); c.rotation.x = -.35;
      ombre(21, 24, lx, 12.5, g);
      boite(6, 5.6, 5.2, .35, M('#FAF4EA', .6), 1.6, 3.6, 3, g); boite(5, 1.9, .2, .1, M('#EADDCB', .6), 1.6, 4.6, 5.6, g); cyl(.24, .24, .3, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), 1.6, 4.6, 5.8, g).rotation.x = Math.PI / 2; ombre(7, 6.5, 1.6, 3.2, g); lampe(g, 1.2, 6.4, 2.8, 1.05);
      boite(2.2, .5, 1.6, .1, M('#8F6E5A', .8), 3.3, 6.65, 4.1, g).rotation.y = .3; boite(2, .45, 1.5, .1, M('#E3C39C', .8), 3.3, 7.12, 4.1, g).rotation.y = -.1;
      cadre(8.4, 10.6, (c, w, h) => mont(c, w, h, ['#F0D6BE', '#F8E9D3'], [['#D9B39B', .62, .3, 3], ['#B48872', .78, .24, 8], ['#7D5C4B', .95, .2, 21]], [.66, .27, .09, '#FFF3DC']), 10.6, 18.8, .4, 0, g); cadre(5.8, 7.6, (c, w, h) => pierres(c, w, h, '#F3EDE4', ['#8F6E5A', '#D6A595', '#E3C39C', '#E9D8C5', '#6B4F3F']), 20, 19.6, .4, 0, g, '#C39C7C');
      /* commode et plante à gauche */
      boite(15, 9, 5.6, .4, M('#C39C7C', .65), -16.5, 5.6, 3.2, g); for (const y of [7.8, 3.9]) for (const s of [-1, 1]) { boite(6.8, 3.4, .25, .1, M('#CFAB8C', .65), -16.5 + s * 3.6, y, 6.05, g); boite(1.6, .3, .3, .1, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), -16.5 + s * 3.6, y + .9, 6.3, g); } for (const s of [-1, 1]) cyl(.25, .18, 1.2, M('#8A6650', .6), -16.5 + s * 6.6, .6, 4.6, g); ombre(17, 7, -16.5, 3.6, g);
      const mi = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, .35, 60), M('#C9A26B', .3, { metalness: .7, cle: 'm' })); mi.rotation.x = Math.PI / 2; mi.position.set(-16.5, 18.6, .3); g.add(mi); const gl = new THREE.Mesh(new THREE.CircleGeometry(4.85, 60), C.glace); gl.position.set(-16.5, 18.6, .52); g.add(gl);
      cyl(1.3, 1, 2.2, M('#FAF4EA', .5), -21.4, 11.2, 3.2, g); feuillage(g, -21.4, 12, 3.2, 11, .62, undefined, 3); let y = 10.35; [['#8F6E5A', 3], ['#D6A595', 2.6], ['#FAF4EA', 2.8]].forEach(([c, w]) => { boite(w, .55, 2.1, .1, M(c, .8), -12.6, y, 3.2, g); y += .56; }); lampe(g, -16.8, 10.1, 3, .8);
    }
    /* --- mur de gauche : grande fenêtre --- */
    { const g = murs.o; C.vue = new THREE.MeshBasicMaterial({ toneMapped: false }); plan(24, 17, C.vue, 0, 15.5, .1, 0, g); const b = M('#FAF4EA', .5);
      for (const x of [-12.2, 0, 12.2]) boite(.8, 18, .9, .15, b, x, 15.5, .3, g, 0, 2); for (const y of [6.8, 24.2]) boite(25.2, .8, .9, .15, b, 0, y, .3, g, 0, 2); boite(27, .7, 2.6, .2, b, 0, 6.3, 1, g, 0, 2);
      const rid = (x, w) => { const G = new THREE.PlaneGeometry(w, 24.5, 60, 1), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4.2) * .42); G.computeVertexNormals(); const c = new THREE.Mesh(G, M('#FBF7F2', .95, { side: 2, cle: 'r' })); c.position.set(x, 13.2, 1.6); g.add(c); }; rid(-15.4, 6.4); rid(15.4, 6.4); cyl(.2, .2, 40, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), 0, 25.6, 1.6, g).rotation.z = Math.PI / 2;
      boite(23, 4.4, 5, .5, M('#C39C7C', .7), 0, 2.4, 3, g); boite(22.4, 1.3, 4.8, .6, M('#8F6E5A', .95), 0, 5.1, 3, g, .05); for (const [x, c] of [[-8, '#E3C39C'], [-3.4, '#FBF5EC'], [8.4, '#D6A595']]) { const o = boite(4.4, 4.2, 1.6, .8, M(c, .95), x, 7.4, 2, g, .05); o.rotation.x = -.25; } ombre(24, 6, 0, 3.4, g);
      cyl(2.6, 2, 4.6, M('#EBDFCF', .8), 23.6, 2.3, 5, g); feuillage(g, 23.6, 4.4, 5, 20, 1.75, undefined, 11); ombre(7, 7, 23.6, 5, g);
    }
    /* --- mur de droite : bureau, étagères --- */
    { const g = murs.e, b = M('#C39C7C', .65), n = M('#FAF4EA', .6);
      boite(22, .8, 8.4, .25, b, 9, 7.9, 4.6, g); for (const x of [-1, 19]) for (const z of [1.4, 7.8]) cyl(.28, .2, 7.6, M('#8A6650', .6), x, 3.8, z, g); ombre(23, 9, 9, 4.8, g); boite(8.4, 5.4, .3, .12, M('#4A3A31', .3), 9, 12.2, 3, g).rotation.x = -.12; boite(8.6, .25, 5.4, .1, M('#D8CBBB', .35, { metalness: .5, cle: 'o' }), 9, 8.45, 5.7, g); lampe(g, 17, 8.3, 3.4, .95); cyl(.75, .65, 1.7, M('#D6A595', .7), 2.4, 9.1, 5.4, g);
      const ch = new THREE.Group(); boite(5.4, .8, 5.2, .35, M('#E3C39C', .9), 0, 5, 0, ch); boite(5.2, 5.6, .7, .33, M('#E3C39C', .9), 0, 9.4, 2.7, ch); for (const x of [-2, 2]) for (const z of [-2, 2.2]) cyl(.18, .14, 4.8, M('#8A6650', .6), x, 2.4, z, ch); ch.position.set(8.4, 0, 11.4); ch.rotation.y = .25; g.add(ch); ombre(7, 7, 8.4, 11.4, g);
      const r = alea(4), cs = ['#8F6E5A', '#D6A595', '#E3C39C', '#FAF4EA', '#B99A84', '#8A6650', '#EAD0BF']; for (const y of [16.4, 21.6]) { boite(18, .55, 3.4, .12, b, 9, y, 1.8, g); let x = 1; while (x < (y > 20 ? 11 : 14)) { const w = .55 + r() * .6, h = 2.6 + r() * 1.1; boite(w, h, 2.3, .08, M(cs[Math.floor(r() * 7)], .8), x + w / 2, y + .28 + h / 2, 1.8, g, 0, 1); x += w + .05; } } cyl(.95, .75, 1.6, n, 15.8, 22.7, 1.8, g); feuillage(g, 15.8, 23.2, 1.8, 9, .5, undefined, 8);
      boite(16, 24, 7, .3, M('#F1E6D7', .6), -19.6, 12.4, 3.6, g); boite(.12, 21.6, .1, .04, M('#CDB9A3', .7), -19.6, 12.6, 7.12, g, 0, 1); for (const s of [-1, 1]) boite(.35, 3.4, .5, .15, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), -19.6 + s * .9, 12.4, 7.3, g, 0, 2); ombre(18, 9, -19.6, 4, g);
    }
    /* --- mur derrière la caméra : porte, miroir en pied, affiches --- */
    { const g = murs.s, b = M('#FAF4EA', .55); boite(11.6, 23.6, .6, .15, b, -17, 11.8, .2, g, 0, 2); boite(10, 22.4, .5, .12, M('#CFAB8C', .6), -17, 11.3, .5, g, 0, 2); for (const y of [16, 6.4]) boite(7.4, y > 10 ? 9.4 : 7.6, .2, .1, M('#C39C7C', .6), -17, y, .8, g, 0, 2); cyl(.45, .45, .5, M('#C9A26B', .35, { metalness: .6, cle: 'l' }), -13, 10.6, 1.1, g).rotation.x = Math.PI / 2;
      const m = new THREE.Group(); boite(8.4, 20, .6, .3, M('#C39C7C', .6), 0, 10, 0, m); plan(7.2, 18.6, C.glace, 0, 10, .34, 0, m); m.position.set(12, .2, 3); m.rotation.x = -.09; g.add(m); ombre(9, 5, 12, 2.6, g);
      cadre(7, 9, (c, w, h) => mont(c, w, h, ['#E9D9C6', '#F6EADB'], [['#CDB49C', .6, .3, 13], ['#AA8B74', .8, .26, 5], ['#7D6250', .97, .2, 2]], [.3, .24, .06, '#F8F3DF']), -3, 17.6, .4, 0, g); boite(5, 5.4, 5, 2.2, M('#D6A595', .95), 22, 2.8, 5, g, .08); ombre(7, 7, 22, 5, g); }
    const plaf = new THREE.Mesh(new THREE.PlaneGeometry(L * 2, L * 2), new THREE.MeshStandardMaterial({ color: '#FBF5EC', roughness: 1, emissive: '#A6937F', emissiveIntensity: .3 })); plaf.rotation.x = Math.PI / 2; plaf.position.y = H; R.add(plaf);
    /* guirlande sur le fond et la droite */
    C.amp = new THREE.MeshBasicMaterial({ color: '#FFE2A8' });
    for (const k of ['n', 'e']) { const n = 17; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -L + 1 + u * (L * 2 - 2), s = u * 3 % 1, b = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), C.amp); b.position.set(x, 26.6 - Math.sin(s * Math.PI) * 1.8, .5); murs[k].add(b); } }
    /* soleil au sol */
    const rai = toile(256, 256, (g, w) => { g.filter = 'blur(5px)'; g.fillStyle = '#FFE9C4'; g.transform(1, .16, -.24, 1, 46, 8); for (const x of [18, 108]) for (const y of [22, 112]) g.fillRect(x, y, 80, 80); });
    C.rai = new THREE.MeshBasicMaterial({ map: rai, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false }); const so = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), C.rai); so.rotation.x = -Math.PI / 2; so.position.set(-15, .1, 3); so.renderOrder = 2; R.add(so);
    const lueur = [new THREE.PointLight('#FFB266', 0, 60, 1.6), new THREE.PointLight('#FFB266', 0, 60, 1.6)]; lueur[0].position.set(1.5, 13, -25); lueur[1].position.set(25, 14, 14); R.add(...lueur);
    Object.values(murs).forEach(fondre);
    const vues = {}; let etat = null;
    const heure = soir => { if (etat === soir) return; etat = soir; C.glace.color.set(soir ? '#6d6f80' : '#e8dfd4');
      C.vue.map = vues[soir] ??= toile(768, 544, (g, w, h) => soir ? mont(g, w, h, ['#4E4149', '#8A6B68', '#D9A48F'], [['#7F6660', .66, .32, 3], ['#634D49', .8, .26, 17], ['#463733', .97, .16, 7]], [.76, .2, .035, '#FFF4D6']) : mont(g, w, h, ['#D5DFE0', '#EFE8DC', '#FBEBD9'], [['#DCCDBE', .62, .34, 3], ['#C4AE9A', .77, .28, 17], ['#A9AE8E', .93, .18, 7], ['#8C9674', 1.0, .1, 29]], [.72, .2, .05, '#FFFBEA'])); C.vue.needsUpdate = true;
      C.rai.opacity = soir ? 0 : .08; C.abat.emissiveIntensity = soir ? 1.5 : .12; C.amp.color.set(soir ? '#FFD88A' : '#F3E9D6'); lueur.forEach(l => l.intensity = soir ? 520 : 0); };
    return { R, murs, heure, voir(cam) { const p = cam.position; murs.n.visible = p.z > -L + 1; murs.s.visible = p.z < L - 1; murs.o.visible = p.x > -L + 1; murs.e.visible = p.x < L - 1; } };
  }
  return { creer };
})();
