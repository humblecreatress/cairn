/* Personnage articulé : squelette 2D, bras et jambes résolus par cinématique inverse.
   Repère : x vers la droite, y vers le haut, sol à y = 0. */
const LOOKS = {
  moi:   { nom: 'Moi',   skin: '#EDBE9A', skin2: '#D39C76', hair: '#241815', style: 'bun' },
  nour:  { nom: 'Nour',  skin: '#B9764A', skin2: '#9A5E38', hair: '#2A1A1F', style: 'bun' },
  milo:  { nom: 'Milo',  skin: '#F3C19D', skin2: '#DDA07A', hair: '#C2502A', style: 'short' },
  sacha: { nom: 'Sacha', skin: '#E3A877', skin2: '#C78B5B', hair: '#1E2430', style: 'bob' }
};
/* h, b : coupe du haut et du bas en 3D ; logo : trois pierres empilées, inventé pour Cairn */
const TENUES = {
  nuit:   { nom: 'Noir',         h: 'brassiere', b: 'short',   top: '#2B2A2C', top2: '#1F1E20', leg: '#272628', leg2: '#1B1A1C', shoe: '#F6EFE6', logo: '#D9C7B2' },
  corail: { nom: 'Rose poudré',  h: 'brassiere', b: 'short',   top: '#D3A29C', top2: '#BC8781', leg: '#D3A29C', leg2: '#BC8781', shoe: '#F6EFE6', logo: '#FBF3EA' },
  avoine: { nom: 'Avoine',       h: 'licou',     b: 'legging', top: '#D8CEBF', top2: '#BFB09B', leg: '#D8CEBF', leg2: '#BFB09B', shoe: '#FBF6EE', logo: '#8A6B55' },
  lac:    { nom: 'Sauge',        h: 'tee',       b: 'short',   top: '#F3ECE0', top2: '#DDD0BD', leg: '#A3AD90', leg2: '#87926F', shoe: '#F3ECE0', logo: '#76815F' },
  moka:   { nom: 'Moka',         h: 'croisee',   b: 'evase',   top: '#8A6450', top2: '#6E4D3B', leg: '#8A6450', leg2: '#6E4D3B', shoe: '#F1E4D3', logo: '#EBD6BD' },
  argile: { nom: 'Argile',       h: 'manche',    b: 'short',   top: '#E9DACB', top2: '#CDB69F', leg: '#A8705D', leg2: '#8B5747', shoe: '#F6EFE6', logo: '#8C5B4B' },
  creme:  { nom: 'Lait chaud',   h: 'veste',     b: 'legging', top: '#C4A88F', top2: '#A3866C', leg: '#F1E8DB', leg2: '#D9C9B4', shoe: '#FFFFFF', logo: '#6B4A38' },
  or:     { nom: 'Nuit dorée',   h: 'licou',     b: 'evase',   top: '#4B382F', top2: '#C9A26B', leg: '#4B382F', leg2: '#C9A26B', shoe: '#EBD6BD', logo: '#D9B47C' }
};
const L = { cuisse: 42, tibia: 42, buste: 52, bras: 28, avant: 28 };
const rad = d => d * Math.PI / 180;

function membre(a, b, l1, l2, sens) {            // renvoie [articulation, extrémité]
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .001;
  const m = l1 + l2 - .4;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const u = [dx / d, dy / d], k = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const o = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [[a[0] + u[0] * k - u[1] * o * sens, a[1] + u[1] * k + u[0] * o * sens], [a[0] + dx, a[1] + dy]];
}
const debout = { h: [0, 88], t: 3, a: [8, 86], b: [2, 86], f: [4, 6], g: [-4, 6] };
function pose(p, face) {                          // complète une pose
  const q = face
    ? { h: [0, 88], t: 0, a: [23, 86], b: [-23, 86], f: [11, 6], g: [-11, 6], ...p }
    : { ...debout, ...p };
  const s = q.s || [q.h[0] + L.buste * Math.sin(rad(q.t)), q.h[1] + L.buste * Math.cos(rad(q.t))];
  const ang = q.s ? Math.atan2(s[0] - q.h[0], s[1] - q.h[1]) * 180 / Math.PI : q.t;
  return { h: q.h, s, a: q.a, b: q.b, f: q.f, g: q.g, v: [ang + (q.n || 0), q.c || 0], p: [q.p || 0, q.q || 0] };
}
const mix = (A, B, k) => { const o = {}; for (const i in A) o[i] = [A[i][0] + (B[i][0] - A[i][0]) * k, A[i][1] + (B[i][1] - A[i][1]) * k]; return o; };
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const i in a) e.setAttribute(i, a[i]); p && p.append(e); return e; };
const P = p => p[0].toFixed(1) + ' ' + (-p[1]).toFixed(1);
const seg = (a, b) => `M${P(a)}L${P(b)}`;

function cheveux(style, face) {
  if (face) return {
    bun: 'M-16.500 2C-19-20 19-20 16.500 2C13-7 5-9 0-9S-13-7-16.500 2Z M-8-17a8.500 8.500 0 1 1 16 0Z',
    short: 'M-17 0C-20-21 20-21 17 0L14-6C8-10-2-6-14-7Z',
    bob: 'M-18 11C-23-23 23-23 18 11L12 9L13-4C5-7-6-7-13-4L-12 9Z' }[style];
  return {
    bun: 'M12-9C6-21-19-20-17 4C-16 9-13 10-10 8C-11 0-6-6 12-9Z M-13-12a8 8 0 1 0-8-9a8 8 0 0 0 8 9Z',
    short: 'M14-7C10-22-19-21-17 1L-12 5L-9-4C-2-9 6-6 14-7Z',
    bob: 'M14-7C10-23-20-22-19 11L-5 12C-9 3-6-5 14-7Z' }[style];
}
function accessoire(g, acc, face) {
  if (acc === 'bandeau') el('path', { d: face ? 'M-16.500-5Q0-12 16.500-5L16-10Q0-17-16-10Z' : 'M15-6Q-2-13-17-3L-17-8Q-3-18 14-11Z', fill: '#E6C7A4' }, g);
  if (acc === 'casquette') { el('path', { d: 'M-17-4C-18-24 17-24 16-6Z', fill: '#B98A72' }, g); el('path', { d: face ? 'M-15-5Q0-11 15-5Q0 0-15-5Z' : 'M8-8L27-5Q27-2 22-2L6-4Z', fill: '#8A6650' }, g); }
  if (acc === 'lunettes') { el('path', { d: face ? 'M-13-2h11v7h-11zM2-2h11v7h-11z' : 'M4-3h11v7h-9z', fill: '#16323A' }, g); el('path', { d: face ? 'M-2 0h4' : 'M5-1L-9-2', stroke: '#16323A', 'stroke-width': 2 }, g); }
  if (acc === 'bonnet') { el('path', { d: 'M-17-3C-19-27 18-27 16.500-5Z', fill: '#C98F84' }, g); el('path', { d: face ? 'M-18-3Q0-9 18-3L17-9Q0-15-17-9Z' : 'M-18-1Q0-8 17.500-4L17-10Q-1-14-18-7Z', fill: '#fff' }, g); el('circle', { cx: 0, cy: -24, r: 5, fill: '#fff' }, g); }
}

class Guide {
  constructor(box, o = {}) {
    this.box = box; this.o = { look: 'nour', tenue: 'corail', acc: '', ...o };
    this.svg = el('svg', { viewBox: o.vb || '-118 -212 236 226', role: 'img', class: 'guide' });
    box.replaceChildren(this.svg);
    this.pause = false; this.t = 0; this.last = 0;
    this.run = now => {
      if (!this.svg.isConnected && this.last) return;   // s'arrête tout seul quand l'écran change
      const dt = this.last ? Math.min(.1, (now - this.last) / 1000) : 0; this.last = now;
      if (!this.pause) { this.t += dt * (this.vit || 1); this.draw(); }
      this.raf = requestAnimationFrame(this.run);
    };
    if (o.ex) this.set(o.ex);
    if (!o.fixe) this.raf = requestAnimationFrame(this.run);
  }
  stop() { cancelAnimationFrame(this.raf); }
  set(id) {
    const e = this.e = EXOS[id]; this.id = id; this.t = 0; this.reps = 0; this.phase = -1;
    const F = this.face = e.v === 'f';
    this.k = e.k.map(x => ({ p: pose(x, F), d: x.d ?? 1.5, w: x.w ?? .25, l: x.l || '' }));
    this.total = this.k.reduce((s, x) => s + x.d + x.w, 0);
    const lk = LOOKS[this.o.look], te = TENUES[this.o.tenue], s = this.svg; s.replaceChildren();
    s.setAttribute('aria-label', 'Démonstration animée : ' + e.n);
    this.g = el('g', {}, s);
    const ch = (c, w) => el('path', { stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, this.g);
    this.ombre = el('ellipse', { cy: 1, ry: 4.5, fill: '#0B2A33', opacity: .22 }, this.g);
    if (e.tapis) el('rect', { x: -112, y: -1, width: 224, height: 6, rx: 3, fill: '#7B4FA3' }, this.g);
    if (e.mur) { el('rect', { x: 62, y: -208, width: 54, height: 210, fill: '#fff', opacity: .85 }, this.g); el('rect', { x: 62, y: -8, width: 54, height: 10, fill: '#CBDCE0' }, this.g); }
    if (e.chaise != null) {
      const c = el('g', { transform: `translate(${e.chaise} 0)` + (e.chaiseInv ? ' scale(-1 1)' : '') }, this.g);
      el('path', { d: 'M-18-40V0M18-40V0M-18-40V-88', stroke: '#8A5A35', 'stroke-width': 5, 'stroke-linecap': 'round' }, c);
      el('rect', { x: -22, y: -43, width: 44, height: 7, rx: 3, fill: '#C98A54' }, c);
      el('rect', { x: -22, y: -92, width: 7, height: 26, rx: 3, fill: '#C98A54' }, c);
    }
    if (e.table) { el('path', { d: 'M46-52V0M108-52V0', stroke: '#8A5A35', 'stroke-width': 6, 'stroke-linecap': 'round' }, this.g); el('rect', { x: 38, y: -57, width: 78, height: 8, rx: 3, fill: '#C98A54' }, this.g); }
    const jambe = loin => ({ c: ch(loin ? te.leg2 : te.leg, 19), t: ch(loin ? lk.skin2 : lk.skin, 13), ch: ch('#fff', 13), s: el('path', { fill: loin && !F ? te.top2 : te.shoe, transform: '' }, this.g) });
    const brasF = loin => ({ b: ch(loin ? lk.skin2 : lk.skin, 11), m: ch(loin ? te.top2 : (F ? te.top : te.top2), 14), h: el('circle', { r: 6.5, fill: loin ? lk.skin2 : lk.skin }, this.g) });
    this.poids2 = null;
    if (!F) { this.B = brasF(true); if (e.poids === 2) this.poids2 = this.haltere(true); }
    this.G = jambe(true); 
    if (F) this.F = jambe(false);
    this.cou = ch(lk.skin2, 11);
    this.buste = ch(te.top, F ? 34 : 28);
    this.bassin = ch(te.leg, F ? 24 : 24);
    if (!F) this.F = jambe(false);
    this.tete = el('g', {}, this.g);
    el('circle', { r: 16.5, fill: lk.skin }, this.tete);
    const yeux = el('g', { fill: '#16323A' }, this.tete);
    if (F) {
      el('circle', { cx: -6, cy: 1, r: 2 }, yeux); el('circle', { cx: 6, cy: 1, r: 2 }, yeux);
      el('path', { d: 'M-4.500 7Q0 11 4.500 7', stroke: '#16323A', 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }, this.tete);
      for (const x of [-10.5, 10.5]) el('circle', { cx: x, cy: 6, r: 2.8, fill: '#FF5A3C', opacity: .35 }, this.tete);
    } else {
      el('circle', { cx: 9, cy: 0, r: 2.1 }, yeux); el('circle', { cx: 16, cy: 3, r: 2.8, fill: lk.skin }, this.tete);
      el('path', { d: 'M7 8.500Q10 10.500 13 7.500', stroke: '#16323A', 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }, this.tete);
      el('circle', { cx: 5, cy: 6, r: 2.8, fill: '#FF5A3C', opacity: .35 }, this.tete);
    }
    this.yeux = yeux;
    el('path', { d: cheveux(lk.style, F), fill: lk.hair }, this.tete);
    if (!F) el('circle', { cx: -3, cy: 2, r: 3.2, fill: lk.skin2 }, this.tete);
    accessoire(this.tete, this.o.acc, F);
    this.bande = e.bande ? ch('#E6249A', 4.5) : null;
    if (F) this.B = brasF(false);
    if (e.poids === 'g') this.poids1 = this.haltere();
    this.A = brasF(false);
    this.poids1 = e.poids && e.poids !== 'g' ? this.haltere() : this.poids1;
    if (!e.poids) this.poids1 = null;
    if (F && e.poids === 2) this.poids2 = this.haltere();
    this.draw();
  }
  haltere(loin) {
    const g = el('g', {}, this.g), c = loin ? '#2B4650' : '#16323A';
    el('path', { d: 'M-9 0H9', stroke: '#9FB4BA', 'stroke-width': 4 }, g);
    for (const x of [-15, 8]) el('rect', { x, y: -7.5, width: 7, height: 15, rx: 2.5, fill: c }, g);
    return g;
  }
  mirror(on) { this.svg.style.transform = on ? 'scaleX(-1)' : ''; }
  frame(t) {
    let x = t % this.total;
    for (let i = 0; i < this.k.length; i++) {
      const c = this.k[i], n = this.k[(i + 1) % this.k.length];
      if (x < c.w) return [c.p, i, false];
      x -= c.w;
      if (x < n.d) { const u = x / n.d; return [mix(c.p, n.p, u * u * (3 - 2 * u)), (i + 1) % this.k.length, true]; }
      x -= n.d;
    }
    return [this.k[0].p, 0, false];
  }
  draw() {
    const [q, ph, bouge] = this.frame(this.t), F = this.face;
    const r = Math.floor(this.t / this.total);
    if (r !== this.reps) { this.reps = r; this.o.onRep && this.o.onRep(r); }
    if (bouge && ph !== this.phase) { this.phase = ph; this.o.onPhase && this.o.onPhase(this.k[ph].l); }
    const d = (e, v) => e.setAttribute('d', v);
    const hx = F ? 9 : 0, sx = F ? 16 : 0;
    const dessJ = (J, pied, ang, cote) => {
      const a = [q.h[0] + hx * cote, q.h[1]];
      const [k, e] = membre(a, pied, L.cuisse, L.tibia, F ? cote : 1);
      const m = (i) => [k[0] + (e[0] - k[0]) * i, k[1] + (e[1] - k[1]) * i];
      d(J.c, `${seg(a, k)}L${P(m(.12))}`); d(J.t, seg(m(.32), e)); d(J.ch, seg(m(.8), m(.95)));
      J.s.setAttribute('transform', `translate(${P(e)}) rotate(${-ang})`);
      d(J.s, F ? 'M-8-3Q0-9 8-3L9 4Q9 6 7 6H-7Q-9 6-9 4Z' : 'M-8-6H5L17 0Q20 2 19 6H-7Q-9 6-9 3Z');
    };
    const dessB = (B, main, cote) => {
      const a = [q.s[0] + sx * cote, q.s[1] - (F ? 3 : 2)];
      const [k, e] = membre(a, main, L.bras, L.avant, F ? 0 : -1);
      let c = k;
      if (F) { const u = membre(a, main, L.bras, L.avant, 1)[0], w = membre(a, main, L.bras, L.avant, -1)[0]; c = u[0] * cote > w[0] * cote ? u : w; }
      const m = [a[0] + (c[0] - a[0]) * .62, a[1] + (c[1] - a[1]) * .62];
      d(B.b, `${seg(m, c)}L${P(e)}`); d(B.m, seg(a, m)); B.h.setAttribute('cx', e[0]); B.h.setAttribute('cy', -e[1]);
      return e;
    };
    const eb = dessB(this.B, q.b, -1), ea = dessB(this.A, q.a, 1);
    dessJ(this.G, q.g, q.p[1], -1); dessJ(this.F, q.f, q.p[0], 1);
    const [ang, c] = q.v, mx = (q.h[0] + q.s[0]) / 2, my = (q.h[1] + q.s[1]) / 2;
    const dx = q.s[0] - q.h[0], dy = q.s[1] - q.h[1], n = Math.hypot(dx, dy) || 1;
    const u = [dx / n, dy / n], bas = [q.h[0] + u[0] * 9, q.h[1] + u[1] * 9], haut = [q.s[0] - u[0] * 5, q.s[1] - u[1] * 5];
    d(this.buste, `M${P(bas)}Q${P([mx - u[1] * c, my + u[0] * c])} ${P(haut)}`);
    d(this.bassin, F ? `M${P([q.h[0] - 5, q.h[1] + 2])}L${P([q.h[0] + 5, q.h[1] + 2])}` : seg(q.h, [q.h[0] + u[0] * 4, q.h[1] + u[1] * 4]));
    const hd = [Math.sin(rad(ang)), Math.cos(rad(ang))], T = [q.s[0] + hd[0] * 27, q.s[1] + hd[1] * 27];
    d(this.cou, seg(q.s, [q.s[0] + hd[0] * 15, q.s[1] + hd[1] * 15]));
    this.tete.setAttribute('transform', `translate(${P(T)}) rotate(${ang.toFixed(1)})`);
    this.yeux.setAttribute('transform', (this.t % 3.7) > 3.58 ? 'scale(1 .15)' : '');
    const xs = [q.h[0], q.s[0], ea[0], q.f[0], q.g[0]], lo = Math.min(...xs), hi = Math.max(...xs);
    this.ombre.setAttribute('cx', (lo + hi) / 2); this.ombre.setAttribute('rx', (hi - lo) / 2 + 18);
    const pl = (h, p, r = 0) => h && h.setAttribute('transform', `translate(${P(p)}) rotate(${r})`);
    if (this.e.poids === 'g') pl(this.poids1, [ea[0] + 4, ea[1] + 2], 90); else pl(this.poids1, ea, this.e.rot || 0);
    pl(this.poids2, eb, this.e.rot || 0);
    if (this.bande) d(this.bande, this.e.bande === 'pieds' ? `M${P(ea)}L${P([q.f[0] + 6, q.f[1] + 6])}L${P(eb)}` : `M${P(eb)}L${P(ea)}`);
  }
}
