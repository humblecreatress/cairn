/* Mesures du corps, courbes, et choix du guide 2D ou 3D. */
const MESURES = {
  kg: { n: 'Poids', u: 'kg', min: 30, max: 250, d: 'Le matin, une fois par semaine au plus.' },
  waist: { n: 'Taille', u: 'cm', min: 45, max: 180, d: 'Au plus étroit, au-dessus du nombril.' },
  hips: { n: 'Hanches', u: 'cm', min: 60, max: 200, d: 'Au plus large des fesses.' },
  bust: { n: 'Poitrine', u: 'cm', min: 60, max: 180, d: 'Au plus fort, mètre à l’horizontale.' },
  thigh: { n: 'Cuisse', u: 'cm', min: 30, max: 110, d: 'Juste sous le pli de la fesse.' },
  upperarm: { n: 'Bras', u: 'cm', min: 15, max: 70, d: 'Bras relâché, à mi-hauteur.' }
};
const nb = x => (Math.round(x * 10) / 10).toLocaleString('fr-FR');
const dateFr = (d, o = { day: 'numeric', month: 'long' }) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', o).replace(/^1 /, '1er ');
const releves = () => (S.mes ||= []).sort((a, b) => a.d < b.d ? -1 : 1);

/* ---------- Chargement de la 3D : l'appli s'affiche sans l'attendre ---------- */
const Trois = { etat: 'attente', file: [] };
(async () => {
  const fin = e => { Trois.etat = e; Trois.file.splice(0).forEach(f => f()); };
  try {
    const t = document.createElement('canvas'), gl = t.getContext('webgl2') || t.getContext('webgl'); if (!gl) return fin('non'); gl.getExtension('WEBGL_lose_context')?.loseContext();
    for (const f of ['vendor/three.min', 'avatar-data', 'avatar', 'piece', 'guide3d']) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = `js/${f}.js`; s.onload = ok; s.onerror = ko; document.head.append(s); });
    majCorps(); fin('pret');
  } catch (e) { fin('non'); }
})();

/* Le corps à une position de l'historique : i peut tomber entre deux relevés */
function corpsAu(i) {
  const L = releves(), der = {}; const etat = n => { const m = {}; L.slice(0, n + 1).forEach(r => { for (const k in MESURES) if (r[k]) m[k] = r[k]; }); return m; };
  if (!L.length) return null; const a = etat(Math.floor(i)), b = etat(Math.min(L.length - 1, Math.ceil(i))), f = i - Math.floor(i);
  for (const k in b) der[k] = a[k] ? a[k] + (b[k] - a[k]) * f : b[k];
  return { taille: S.taille || 165, ...der };
}
const DEPART = { maigre: .5 };
const reglageAu = i => { const c = corpsAu(i); return c ? Av.regler(c) : DEPART; };
function majCorps() {
  if (typeof Scene3 === 'undefined') return;
  Scene3.long = (S.profil?.age || S.quiz.age) === 'ado'; Scene3.reglage = Scene3.long || S.regl.fige || !S.mes?.length ? DEPART : reglageAu(S.mes.length - 1);
}

/* Même interface que Guide ; passe à la 3D dès qu'elle est prête */
class Perso {
  constructor(box, o = {}) {
    this.box = box; this.o = o; this._p = false; this._m = false;
    if (o.look !== 'moi' || Trois.etat === 'non') this.voir(new Guide(box, o));
    else if (Trois.etat === 'pret') this.voir(new Guide3D(box, o));
    else {
      this.id = o.ex; box.dataset.d = 3; box.innerHTML = '<div class="attente3d" role="img" aria-label="Ton avatar arrive"></div>';
      const T = setTimeout(() => { if (!this.i && box.isConnected) this.poser(new Guide(box, { ...o, ex: this.id })); }, 6000);
      Trois.file.push(() => { clearTimeout(T); if (this.fini || !box.isConnected) return; const t = this.i?.t || this._t || 0; this.i?.stop(); this.poser(Trois.etat === 'pret' ? new Guide3D(box, { ...o, ex: this.id }) : new Guide(box, { ...o, ex: this.id })); this.i.t = t; this.i.draw(); });
    }
  }
  voir(g) { this.i = g; this.box.dataset.d = g instanceof Guide ? 2 : 3; }
  poser(g) { this.voir(g); g.pause = this._p; g.vit = this._v || 1; g.mirror(this._m); }
  set(id) { this.id = id; this.i?.set(id); }
  tourne() { const i = this.i; return i?.vue ? i.vue((i.vn || 0) + 1, true) : ''; }
  mirror(x) { this._m = x; this.i?.mirror(x); }
  stop() { this.fini = true; this.i?.stop(); }
  draw() { this.i?.draw(); }
  get pause() { return this._p; } set pause(x) { this._p = x; if (this.i) this.i.pause = x; }
  get t() { return this.i ? this.i.t : this._t || 0; } set t(x) { this._t = x; if (this.i) this.i.t = x; }
  get total() { return this.k.reduce((s, x) => s + x.d + x.w, 0); }
  get reps() { return this.i?.reps || 0; }
  set vit(v) { this._v = v; if (this.i) this.i.vit = v; }                    /* 1 = vitesse d'origine */
  zero() { this.t = 0; if (this.i) { this.i.vt = 0; this.i.reps = 0; this.i.phase = -1; } }
  get k() { return EXOS[this.id || this.o.ex].k.map(x => ({ d: x.d ?? 1.5, w: x.w ?? .25 })); }
}

/* ---------- Courbe : une mesure à la fois, une seule échelle ---------- */
function courbe(box, k) {
  const M = MESURES[k], P = releves().filter(r => r[k]).map(r => ({ t: +new Date(r.d + 'T12:00'), d: r.d, v: r[k] })), W = Math.max(280, box.clientWidth), H = 210, g = 40, dr = 16, h = 26, b = 28;
  const vs = P.map(p => p.v), ec = Math.max(k === 'kg' ? 4 : 4, (Math.max(...vs) - Math.min(...vs)) * 1.35), mi = (Math.max(...vs) + Math.min(...vs)) / 2, pas = [1, 2, 5, 10, 20, 50].find(p => ec / p <= 4) || 50;
  const lo = Math.floor((mi - ec / 2) / pas) * pas, hi = Math.ceil((mi + ec / 2) / pas) * pas, t0 = P[0].t, t1 = P[P.length - 1].t, uni = t1 === t0;
  const X = t => uni ? (g + W - dr) / 2 : g + 6 + (t - t0) / (t1 - t0) * (W - g - dr - 12), Y = v => h + (hi - v) / (hi - lo) * (H - h - b), T = []; for (let v = lo; v <= hi + .01; v += pas) T.push(v);
  const D = P.map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(''), n = P.length, mar = n <= 14 ? P : [P[0], P[n - 1]], z = P[n - 1];
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" tabindex="0" role="img" aria-label="${M.n}, ${n} relevé${n > 1 ? 's' : ''}, de ${nb(P[0].v)} à ${nb(z.v)} ${M.u}. Flèches gauche et droite pour parcourir.">
    ${T.map(v => `<path d="M${g} ${Y(v)}H${W - dr}" stroke="var(--line)"/><text x="${g - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    <path d="${D}" fill="none" stroke="var(--serie)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${mar.map(p => `<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="4.500" fill="var(--serie)" stroke="var(--bg)" stroke-width="2"/>`).join('')}
    <text x="${uni ? X(t0) : g + 6}" y="${H - 6}" ${uni ? 'text-anchor="middle"' : ''}>${dateFr(P[0].d, { day: 'numeric', month: 'short' })}</text>${uni ? '' : `<text x="${W - dr}" y="${H - 6}" text-anchor="end">${dateFr(z.d, { day: 'numeric', month: 'short' })}</text>`}
    <g class="vise" visibility="hidden"><path d="M0 ${h - 8}V${H - b}" stroke="var(--soft)"/><circle r="6" fill="var(--serie)" stroke="var(--bg)" stroke-width="2"/></g></svg><div class="bulle" hidden></div>`;
  const svg = box.querySelector('svg'), vz = box.querySelector('.vise'), bu = box.querySelector('.bulle'); let cur = n - 1;
  const voir = i => { cur = Math.max(0, Math.min(n - 1, i)); const p = P[cur], x = X(p.t); vz.setAttribute('visibility', 'visible'); vz.children[0].setAttribute('transform', `translate(${x} 0)`); vz.children[1].setAttribute('transform', `translate(${x} ${Y(p.v)})`); bu.hidden = false; bu.innerHTML = `<b>${nb(p.v)} ${M.u}</b> ${dateFr(p.d)}`; const l = bu.offsetWidth; bu.style.left = Math.max(0, Math.min(box.clientWidth - l, x / W * box.clientWidth - l / 2)) + 'px'; };
  const pres = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; let m = 0; P.forEach((p, i) => { if (Math.abs(X(p.t) - x) < Math.abs(X(P[m].t) - x)) m = i; }); voir(m); };
  const non = () => { vz.setAttribute('visibility', 'hidden'); bu.hidden = true; };
  svg.onpointermove = svg.onpointerdown = pres; svg.onpointerleave = e => { if (e.pointerType === 'mouse') non(); }; svg.onfocus = () => { if (svg.matches(':focus-visible')) voir(cur); }; svg.onblur = non;
  svg.onkeydown = e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); voir(cur + s); } };
}

/* ---------- Section du profil ---------- */
let mesK = null;
const htmlCorps = () => {
  if (S.profil.age === 'ado') return `<section class="tu x2 v2 podium"><div class="piece"><div id="av" class="p3"></div></div></section><section class="tu x2"><h2>Ton avatar</h2><p class="soft">Fais-le tourner avec ton doigt. Avant 18 ans, ton corps grandit encore : ici on suit tes gestes, pas tes mensurations.</p></section>`;
  const L = releves(), n = L.length, dispo = Object.keys(MESURES).filter(k => L.some(r => r[k])); if (!dispo.includes(mesK)) mesK = dispo[0] || null;
  const s = mesK && L.filter(r => r[mesK]), M = MESURES[mesK], e = s && s.length > 1 ? s[s.length - 1][mesK] - s[0][mesK] : 0;
  return `<section class="tu x2 v2 podium" id="corps"><div class="piece"><div id="av" class="p3"></div></div>${n ? `<p class="quand" id="quand"></p>` : ''}
  ${n > 1 ? `<label class="temps"><span>${dateFr(L[0].d, { day: 'numeric', month: 'short' })}</span><input type="range" id="tps3" min="0" max="${n - 1}" step="0.02" value="${n - 1}" aria-label="Remonter dans le temps"><span>${dateFr(L[n - 1].d, { day: 'numeric', month: 'short' })}</span></label>` : ''}</section>
  <section class="tu x2"><h2>${dispo.length ? 'Évolution' : 'Tes mesures'}</h2>${n ? '' : '<p class="soft">Pour l’instant, la silhouette est une estimation. Entre une mesure, même une seule, et elle s’ajuste à la tienne.</p>'}
  ${dispo.length ? `<div class="pile" style="gap:12px">${dispo.length > 1 ? `<div class="puces" role="group" aria-label="Mesure affichée">${dispo.map(k => `<button data-mk="${k}" aria-pressed="${k === mesK}">${MESURES[k].n}</button>`).join('')}</div>` : ''}
  <p><b class="gros" style="font-size:38px">${nb(s[s.length - 1][mesK])} ${M.u}</b> <span class="soft">${s.length > 1 ? `${M.n.toLowerCase()}, ${Math.abs(e) < .05 ? 'stable' : (e > 0 ? '+' : '−') + nb(Math.abs(e)) + ' ' + M.u} depuis le ${dateFr(s[0].d)}` : `${M.n.toLowerCase()}, premier relevé. La courbe se dessine au prochain.`}</span></p><div class="courbe" id="courbe"></div>
  <details><summary>Tous les relevés</summary>${L.slice().reverse().map(r => `<button class="releve" data-md="${r.d}"><b>${dateFr(r.d)}</b><span class="soft petit">${Object.keys(MESURES).filter(k => r[k]).map(k => `${MESURES[k].n.toLowerCase()} ${nb(r[k])} ${MESURES[k].u}`).join(', ')}</span>${ic('suite')}</button>`).join('')}</details></div>
  <label class="coche"><input type="checkbox" id="suit" ${S.regl.fige ? '' : 'checked'}> Mon avatar suit mes mesures</label>` : ''}${alerteCorps()}<button class="btn w bas" id="mesurer">${ic('plus')}Entrer mes mesures</button></section>`;
};
/* 'vite' : le poids descend vite ; 'bas' : poids bas pour la taille */
function poidsAlerte() {
  const L = releves().filter(r => r.kg), z = L[L.length - 1]; if (!z) return '';
  const imc = S.taille ? z.kg / (S.taille / 100) ** 2 : 0, a = L.filter(r => new Date(z.d) - new Date(r.d) >= 14 * 864e5 && new Date(z.d) - new Date(r.d) <= 60 * 864e5)[0];
  const vite = a && (a.kg - z.kg) / a.kg / ((new Date(z.d) - new Date(a.d)) / 6048e5) > .01;
  return vite ? 'vite' : imc && imc < 18.5 ? 'bas' : '';
}
function alerteCorps() {
  const w = poidsAlerte(), vite = w === 'vite'; return w ? `<div class="note"><p>${vite ? 'Ton poids descend vite. Manger assez fait partie de l’entraînement' : 'Pour ta taille, ce poids est plutôt bas. Manger assez fait partie de l’entraînement'} : parles-en à un médecin, surtout si tu te sens fatigué·e.</p></div>` : '';
}
function brancherCorps(re) {
  const opt = { look: 'moi', tenue: S.regl.tenue, acc: S.regl.acc, angles: [0, 1, 2, 3], marge: () => ({ h: 30, b: (document.querySelector('.temps')?.offsetHeight || 0) + 18 }) }, n = releves().length;
  const g = chambre($('#av'), 'repos', opt); if (S.profil.age === 'ado') return;
  const quand = i => { if ($('#quand')) $('#quand').textContent = S.regl.fige ? 'Silhouette figée' : i >= n - 1 ? 'Aujourd’hui' : dateFr(S.mes[Math.round(i)].d); }; quand(n - 1);
  if ($('#tps3')) $('#tps3').oninput = e => { const i = +e.target.value; quand(i); if (g.i?.cadre) { g.i.o.reglage = S.regl.fige ? null : reglageAu(i); } };
  $('#mesurer').onclick = () => saisir(null, re);
  app.querySelectorAll('[data-md]').forEach(b => b.onclick = () => saisir(b.dataset.md, re));
  app.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { mesK = b.dataset.mk; re(); });
  if ($('#suit')) $('#suit').onchange = e => { S.regl.fige = !e.target.checked; majCorps(); re(); };
  if (mesK) courbe($('#courbe'), mesK);
  if (brancherCorps.avant && g.i?.cadre && !S.regl.fige && !calme) {              // l'avatar passe en douceur de l'ancienne silhouette à la nouvelle
    const A = brancherCorps.avant, B = Scene3.reglage, t0 = performance.now(), i = g.i, K = new Set([...Object.keys(A), ...Object.keys(B)]);
    const pas = () => { const u = Math.min(1, (performance.now() - t0) / 1300), e = u * u * (3 - 2 * u); if (u < 1 && i.c.isConnected) { const o = {}; K.forEach(k => o[k] = (A[k] || 0) + ((B[k] || 0) - (A[k] || 0)) * e); i.o.reglage = o; requestAnimationFrame(pas); } else i.o.reglage = null; }; pas();
  }
  brancherCorps.avant = null;
}
function saisir(d, re) {
  const auj = jourCle(), R = S.mes?.find(r => r.d === (d || auj)) || {}, der = {}; releves().forEach(r => { for (const k in MESURES) if (r[k]) der[k] = r[k]; });
  ouvrirDlg(`<div style="padding-right:52px"><h2>${d ? 'Modifier le relevé' : 'Tes mesures'}</h2><p class="soft">Remplis ce que tu veux, laisse le reste vide.</p></div>
  <div class="champs"><label><span>Date</span><input type="date" id="m-d" max="${auj}" value="${d || auj}"></label><label><span>Hauteur, une fois suffit</span><i><input inputmode="decimal" id="m-taille" value="${S.taille ? nb(S.taille) : ''}" placeholder="165">cm</i></label>
  ${Object.entries(MESURES).map(([k, m]) => `<label><span>${k === 'kg' ? 'Poids' : 'Tour de ' + m.n.toLowerCase()}</span><i><input inputmode="decimal" id="m-${k}" value="${R[k] ? nb(R[k]) : ''}" placeholder="${der[k] ? nb(der[k]) : ''}">${m.u}</i><small>${m.d}</small></label>`).join('')}</div>
  <p id="m-err" role="alert" class="soft petit">Ces chiffres restent dans ta sauvegarde. Le poids varie de 1 à 2 kg d’un jour à l’autre : c’est la courbe qui compte.</p>
  <button class="btn w" id="m-ok">Enregistrer</button>${d ? `<button class="btn b2 w" id="m-sup">Supprimer ce relevé</button>` : ''}`, () => {
    const fin = t => { const p = S.profil, kg = releves().filter(r => r.kg).pop()?.kg; p.kg = kg || null; S.quiz.kg = p.kg; brancherCorps.avant = typeof Scene3 !== 'undefined' ? Scene3.reglage : null; majCorps(); dlg.close(); re(); toast(t); };
    $('#m-ok').onclick = () => {
      const lire = (id, a, b) => { const e = $('#m-' + id), t = e.value.replace(',', '.').replace(/\s/g, ''); e.removeAttribute('aria-invalid'); if (!t) return null; const x = +t; if (!(x >= a && x <= b)) { e.setAttribute('aria-invalid', 'true'); throw [e, `${id === 'taille' ? 'Hauteur' : MESURES[id].n} : entre un nombre de ${a} à ${b}.`]; } return Math.round(x * 10) / 10; };
      try {
        const h = lire('taille', 120, 220), r = { d: $('#m-d').value || auj }; if (r.d > auj) r.d = auj; let q = 0;
        for (const k in MESURES) { const x = lire(k, MESURES[k].min, MESURES[k].max); if (x) { r[k] = x; q++; } }
        if (!q && !(h && !d)) { $('#m-err').textContent = 'Il manque au moins une mesure.'; return; }
        if (h) S.taille = h; if (q) { const vieux = !d || d !== r.d ? S.mes.find(x => x.d === r.d) : null; S.mes = S.mes.filter(x => x.d !== r.d && x.d !== d).concat({ ...vieux, ...r }); if (!d) mesK = mesK || Object.keys(r).find(k => MESURES[k]); releves(); }
        fin(S.mes.length > 1 ? 'Relevé ajouté à ta courbe' : 'Avatar mis à jour');
      } catch (e) { if (!Array.isArray(e)) throw e; $('#m-err').textContent = e[1]; e[0].focus(); }
    };
    if ($('#m-sup')) $('#m-sup').onclick = () => { S.mes = S.mes.filter(x => x.d !== d); fin('Relevé supprimé'); };
  });
}
