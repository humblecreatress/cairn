/* Avatar 3D : corps réglable en centimètres, squelette, matières. Nécessite THREE et AVATAR_DATA. */
const Av = (() => {
  const D = AVATAR_DATA, V3 = (x, y, z) => new THREE.Vector3(x, y, z), I = Object.fromEntries(D.os.map((o, i) => [o, i]));
  const oct = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const i16 = s => Float32Array.from(new Int16Array(oct(s)), v => v * D.echelle), u16 = s => new Uint16Array(oct(s));
  const creux = o => o && { i: u16(o.i), d: i16(o.d) };
  const PC = D.pieces.map(p => ({ nom: p.nom, n: p.n, pos: i16(p.pos), t: u16(p.t), wi: new Uint8Array(oct(p.wi)), ww: new Uint8Array(oct(p.ww)), col: p.col && new Uint8Array(oct(p.col)), couv: p.couv && new Uint8Array(oct(p.couv)), uv: p.uv && new Float32Array(oct(p.uv)), m: p.m && Object.fromEntries(Object.entries(p.m).map(([k, v]) => [k, creux(v)])), poing: creux(p.poing), cligne: creux(p.cligne), expr: p.expr && Object.fromEntries(Object.entries(p.expr).map(([k, v]) => [k, creux(v)])) }));
  const EX = ['cligne', 'sourire', 'ouvre', 'souffle', 'serre', 'plisse', 'ecarquille', 'fronce', 'leve', 'triste'];      // déformations du visage

  /* ---------- Mesures (cm, kg) -> réglages du corps ---------- */
  const K = ['bust', 'waist', 'hips', 'thigh', 'upperarm'], borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const lire = (r, taille = 165) => { const v = [...D.cal.base]; for (const k in r) if (D.cal[k]) for (let i = 0; i < 6; i++) v[i] += D.cal[k][i] * r[k]; return { ...Object.fromEntries(K.map((k, i) => [k, v[i] * taille])), kg: v[5] * taille ** 3 / 1000 * 1.1 }; };
  function regler(m) {                            // m = {taille, kg, bust, waist, hips, thigh, upperarm} : tout est facultatif
    const h = m.taille || 165, p = { w: 0 }; K.forEach(k => p[k] = 0);
    const plein = () => { const r = {}; if (p.w > 0) r.rond = p.w; else r.maigre = -p.w; K.forEach(k => { r[p[k] < 0 ? k + '-' : k] = Math.abs(p[k]); }); return r; };
    const donne = K.filter(k => m[k]);
    for (let t = 0; t < 40; t++) {
      if (m.kg) { const e = m.kg - lire(plein(), h).kg, c = donne.length ? donne.reduce((a, k) => a + p[k], 0) / donne.length : 0; p.w = borne(p.w + (donne.length ? e * .012 + c * .3 : e * .05), -1.8, 3.5); }
      else if (donne.length) { let e = 0; const l = lire(plein(), h); donne.forEach(k => e += (m[k] - l[k]) / l[k]); p.w = borne(p.w + e / donne.length * 1.6, -1.8, 3.5); }
      for (const k of donne) { const l = lire(plein(), h), i = K.indexOf(k), pente = (m[k] > l[k] ? D.cal[k][i] : -D.cal[k + '-'][i]) * h; p[k] = borne(p[k] + (m[k] - l[k]) / pente * .7, -1.5, 1.7); }
    }
    return plein();
  }

  /* ---------- Matières ---------- */
  const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  function texIris(teinte) {
    return toile(512, 512, (g, w) => {
      g.fillStyle = '#FBF7F4'; g.fillRect(0, 0, w, w); const c = w / 2; let r = g.createRadialGradient(c, c, 60, c, c, 256); r.addColorStop(0, '#fff'); r.addColorStop(.75, '#FAF3F0'); r.addColorStop(1, '#E4C9C2'); g.fillStyle = r; g.fillRect(0, 0, w, w);
      const R = 104; r = g.createRadialGradient(c, c + 24, 10, c, c, R); r.addColorStop(0, teinte[0]); r.addColorStop(.62, teinte[1]); r.addColorStop(.9, teinte[2]); r.addColorStop(1, '#120805'); g.fillStyle = r; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
      g.globalAlpha = .28; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; g.strokeStyle = i % 3 ? teinte[0] : '#1b0c06'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(c + Math.cos(a) * 46, c + Math.sin(a) * 46); g.lineTo(c + Math.cos(a) * (86 + (i * 37 % 12)), c + Math.sin(a) * (86 + (i * 37 % 12))); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#080404'; g.beginPath(); g.arc(c, c, 47, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(c - 34, c - 40, 19, 23, .5, 0, 7); g.fill(); g.globalAlpha = .65; g.beginPath(); g.arc(c + 38, c + 42, 9, 0, 7); g.fill();
    });
  }
  let _ch; const texCheveux = () => _ch ??= toile(512, 256, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); let s = 7; const al = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { const x = al() * w, v = al(); g.strokeStyle = v > .5 ? `rgba(255,255,255,${.05 + al() * .16})` : `rgba(0,0,0,${.06 + al() * .22})`; g.lineWidth = .6 + al() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * .3, x - 6, h * .6, x + al() * 8, h); g.stroke(); } });
  let _tr; const texTricot = () => _tr ??= toile(64, 64, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) { g.fillStyle = (x + y) % 8 ? '#8c8c8c' : '#707070'; g.fillRect(x, y, 3, 3); } });

  const HABITS = new Set(['brassiere', 'licou', 'croisee', 'tee', 'manche', 'veste', 'haut', 'short', 'legging', 'evase']);
  class Avatar {
    constructor(o = {}) {
      this.o = { cheveux: 'attache', tenue: 'short', haut: '#2B2D33', bas: '#24262B', basket: '#F3F1EE', semelle: '#FFFFFF', chevelure: '#241815', yeux: ['#8A5230', '#4A2514', '#25110A'], reglage: { maigre: .5 }, ...o };
      this.racine = new THREE.Group(); this.os = D.os.map(n => { const b = new THREE.Bone(); b.name = n; return b; });
      D.parents.forEach((p, i) => p < 0 ? this.racine.add(this.os[i]) : this.os[p].add(this.os[i]));
      this.sq = new THREE.Skeleton(this.os, D.os.map(() => new THREE.Matrix4())); this.M = {}; this.G = {};
      const O = this.o, phys = a => new THREE.MeshPhysicalMaterial(a), lin = c => new THREE.Color(c);
      const mats = {
        peau: phys({ vertexColors: true, roughness: .52, sheen: .55, sheenRoughness: .45, sheenColor: lin('#FF9A80'), clearcoat: .08, clearcoatRoughness: .5 }),
        cils: phys({ color: '#0E0807', roughness: .6, side: THREE.DoubleSide }), sourcils: phys({ color: '#33231C', roughness: .9, side: THREE.DoubleSide }),
        dents: phys({ color: '#FFF8EE', roughness: .3 }),
        haut: phys({ color: O.haut, roughness: .78, sheen: .5, sheenRoughness: .6, sheenColor: lin('#ffffff').multiplyScalar(.25), side: THREE.DoubleSide }),
        legging: phys({ color: O.bas, roughness: .72, sheen: .6, sheenRoughness: .5, sheenColor: lin('#ffffff').multiplyScalar(.25), side: THREE.DoubleSide }),
        basket: phys({ color: O.basket, roughness: .6 }), semelle: phys({ color: O.semelle, roughness: .5 }),
        cheveux: phys({ color: O.chevelure, roughness: .42, bumpMap: texCheveux(), bumpScale: .3, map: null, sheen: .8, sheenRoughness: .35, sheenColor: lin('#8A5A40'), clearcoat: .25, clearcoatRoughness: .38, side: THREE.DoubleSide })
      };
      { const c = texCheveux().clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; mats.cheveux.bumpMap = c; }
      mats['lisere-haut'] = phys({ color: O.lisere || O.haut, roughness: .6, side: THREE.DoubleSide }); mats['lisere-legging'] = phys({ color: O.bas, roughness: .65, side: THREE.DoubleSide });
      for (const n of ['brassiere', 'licou', 'croisee', 'tee', 'manche', 'veste']) { mats[n] = mats.haut; mats['lisere-' + n] = mats['lisere-haut']; } for (const n of ['short', 'evase']) { mats[n] = mats.legging; mats['lisere-' + n] = mats['lisere-legging']; }
      mats.logo = phys({ color: '#fff', roughness: .45, side: THREE.DoubleSide }); mats['logo-haut'] = mats['logo-bas'] = mats.zip = mats.logo;
      this.mats = mats;
      this.pcs = PC.map(p => {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos.slice(), 3)); g.setIndex(new THREE.BufferAttribute(p.t, 1));
        g.setAttribute('skinIndex', new THREE.BufferAttribute(p.wi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(p.ww, 4, true));
        if (p.col) { const c = new Float32Array(p.col.length), k = new THREE.Color(); for (let i = 0; i < c.length; i += 3) { k.setRGB(p.col[i] / 255, p.col[i + 1] / 255, p.col[i + 2] / 255, THREE.SRGBColorSpace); c[i] = k.r; c[i + 1] = k.g; c[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
        if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
if (p.expr) { g.morphAttributes.position = EX.map(k => { const o = k === 'cligne' ? p.cligne : p.expr[k], d = new Float32Array(p.n * 3); if (o) o.i.forEach((v, j) => { for (let c = 0; c < 3; c++) d[v * 3 + c] = o.d[j * 3 + c]; }); return new THREE.BufferAttribute(d, 3); }); g.morphTargetsRelative = true; }
        const m = new THREE.SkinnedMesh(g, mats[p.nom.startsWith('cheveux') ? 'cheveux' : p.nom]); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(this.sq, new THREE.Matrix4()); this.racine.add(m); return { p, m };
      });
      this.yeux = []; const ti = texIris(O.yeux);
      for (const s of ['L', 'R']) {
        const [c, r, pl] = D.yeux[s], g = new THREE.SphereGeometry(r, 40, 32); g.rotateY(-Math.PI / 2);
        const uv = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < uv.count; i++) { const x = ps.getX(i) / r, y = ps.getY(i) / r, z = ps.getZ(i) / r, a = Math.acos(borne(z, -1, 1)) / 1.28; const n = Math.hypot(x, y) || 1; uv.setXY(i, .5 + x / n * a * .5, .5 + y / n * a * .5); }
        const e = new THREE.Mesh(g, phys({ map: ti, roughness: .12, clearcoat: 1, clearcoatRoughness: .03 })); const h = D.joints[I.head]; e.scale.set(.985, 1.06, pl); e.position.set(c[0] - h[0], c[1] - h[1], c[2] - h[2] - .03); this.os[I.head].add(e); this.yeux.push(e);
      }
      this.poing = 0; this.corps(O.reglage); this.coiffer(O.cheveux); this.habiller(O.tenue);
    }
    coiffer(n) { for (const { p, m } of this.pcs) if (p.nom.startsWith('cheveux')) m.visible = p.nom === 'cheveux-' + n; this.former(); }
    /* t = [haut, bas], ou 'short' / 'long'. Les hauts laissent le ventre découvert, sauf 'haut' (tenue couvrante des moins de 18 ans) */
    habiller(t) {
      const [h, b] = t === 'long' ? ['haut', 'legging'] : Array.isArray(t) ? t : ['brassiere', 'short'], O = ['brassiere', 'licou', 'croisee', 'tee', 'manche', 'short', 'legging', 'haut'], bit = n => 1 << O.indexOf({ veste: 'manche', evase: 'legging' }[n] || n), masque = bit(h) | bit(b);
      for (const { p, m } of this.pcs) {
        const n = p.nom.replace('lisere-', ''); if (HABITS.has(n)) m.visible = n === h || n === b; if (n === 'zip') m.visible = h === 'veste';
        if (p.couv) { const o = []; for (let i = 0; i < p.t.length; i += 3) if (!(p.couv[p.t[i]] & p.couv[p.t[i + 1]] & p.couv[p.t[i + 2]] & masque)) o.push(p.t[i], p.t[i + 1], p.t[i + 2]); m.geometry.setIndex(o); }
      }
      this.former();
    }
    corps(r, poing = this.poing) {                // recalcule la surface : pas de surcoût ensuite à l'animation
      this.reglage = r; this.poing = poing; this.J = D.joints.map((j, i) => j.map((v, c) => { for (const k in r) if (D.jm[k]) v += D.jm[k][i][c] * r[k]; return v; }));
      this.serie = (this.serie || 0) + 1; this.former();
      this.repos();
      this.os.forEach((b, i) => { const [x, y, z] = this.J[i]; this.sq.boneInverses[i].makeTranslation(-x, -y, -z); });
    }
    former() {                                    // surface des seules pièces portées
      const r = this.reglage; if (!r) return;
      for (const q of this.pcs) {
        const { p, m } = q; if (!m.visible || q.serie === this.serie) continue; q.serie = this.serie;
        const a = m.geometry.attributes.position.array; a.set(p.pos);
        const aj = (o, k) => { if (o && k) for (let j = 0; j < o.i.length; j++) { const v = o.i[j] * 3; a[v] += o.d[j * 3] * k; a[v + 1] += o.d[j * 3 + 1] * k; a[v + 2] += o.d[j * 3 + 2] * k; } };
        if (p.m) for (const k in r) aj(p.m[k], r[k]); aj(p.poing, this.poing); if (this.tasse && p.nom.startsWith('cheveux')) this.tasse(a);
        m.geometry.attributes.position.needsUpdate = true; const ix = m.geometry.index; if (p.couv) m.geometry.setIndex(q.plein ??= new THREE.BufferAttribute(p.t, 1)); m.geometry.computeVertexNormals(); m.geometry.setIndex(ix);
      }
    }
    repos() { this.os.forEach((b, i) => { const p = D.parents[i], j = this.J[i], q = p < 0 ? [0, 0, 0] : this.J[p]; b.position.set(j[0] - q[0], j[1] - q[1], j[2] - q[2]); b.quaternion.identity(); }); this.racine.updateMatrixWorld(true); }
    /* e = { sourire: 0..1, fronce: 0..1, … } ; ferme = paupières baissées 0..1 */
    visage(e, ferme = 0) { for (const { p, m } of this.pcs) if (p.expr) { if (p.nom === 'dents') m.visible = (e.ouvre || 0) + (e.souffle || 0) * .4 > .05; EX.forEach((k, i) => { m.morphTargetInfluences[i] = i ? e[k] || 0 : ferme; }); } }
    coiffeSous(f) { this.tasse = f; for (const q of this.pcs) if (q.p.nom.startsWith('cheveux')) q.serie = -1; this.former(); }      // cheveux aplatis sous un couvre-chef
    regard(x, y) { for (const e of this.yeux) e.rotation.set(-y, x, 0); }      // radians : x vers sa gauche, y vers le haut
    cligner(k) { this.visage({}, k * 1.25); }
  }
  function eclairage(scene, rendu) {
    const env = new THREE.Scene(); env.background = new THREE.Color('#b3a598');
    const pan = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    pan('#fff1e0', 7, 5, 5, -5, 5, 6); pan('#f6e8dc', 5, 3, 7, 7, 2, -3); pan('#ffffff', 3, 8, 8, 0, 9, 0); pan('#6b574a', 1, 14, 14, 0, -6, 0);
    const g = new THREE.PMREMGenerator(rendu); scene.environment = g.fromScene(env, .03).texture; g.dispose();
    const cle = new THREE.DirectionalLight('#FFE6D0', 2.1); cle.position.set(-9, 15, 13); cle.castShadow = true; cle.shadow.mapSize.set(1024, 1024); const c = cle.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.near = 2; c.far = 48; cle.shadow.bias = -.0006; cle.shadow.normalBias = .05; cle.shadow.radius = 5; scene.add(cle, cle.target);
    const contre = new THREE.DirectionalLight('#FFE6D2', 1.7); contre.position.set(9, 9, -12); scene.add(contre); const ciel = new THREE.HemisphereLight('#FFF6EC', '#B98D78', .35); scene.add(ciel); return { cle, contre, ciel };
  }
  return { D, I, V3, Avatar, eclairage, regler, lire, K };
})();
