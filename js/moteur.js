/* Logique pure : profil, séances, progression, courses. Aucune interface ici. */
const NB = 36;
const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const lundi = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const etatNeuf = () => ({ v: 1, id: Math.random().toString(36).slice(2), maj: 0, quiz: {}, qi: -1, profil: null, niv: {}, hist: [], cur: null, tests: [], hab: {}, pas: {}, courses: {}, regl: { son: true, voix: false, acc: '', tenue: 'nuit' }, vus: {}, mes: [], taille: null });

function creerProfil(q) {
  const n = k => parseInt(q[k]) || 0, z = (q.zones || []).filter(x => x !== 'aucune'), s = (q.sante || []).filter(x => x !== 'rien');
  const prudent = s.length > 0 || q.age === 'c';
  const base = (n('chaise') + n('pompe') + n('souffle')) / 3;
  const b = x => Math.max(0, prudent ? Math.min(x, .4) : x);
  const niv = {
    squat: b([0, .6, 1.4, 2][n('chaise')]), hinge: b(base * .6), push: b([0, 1, 2, 3][n('pompe')]), press: b(base * .3), pull: b(base * .5),
    pull2: b(base * .3), core: b(base * .5), acc: 0, cardio: b(n('souffle') * .6)
  };
  const archi = prudent ? ['Pas à pas', 'Ta sécurité passe d’abord : on démarre très doucement, et on monte quand ton corps dit oui.']
    : q.passe === 'lache' ? ['Relance durable', 'Tu sais commencer. Cette fois, tout est construit pour que tu puisses reprendre après une pause.']
    : base < .8 ? ['Premiers pas', 'Des séances courtes et faciles, pour que venir devienne naturel avant de forcer.']
    : base < 1.9 ? ['Bonne base', 'Tu as déjà de quoi avancer. On construit la technique, puis la force.']
    : ['Moteur en veille', 'Ton corps se souvient. On remonte vite, sans brûler les étapes.'];
  return { nom: q.nom || '', guide: q.guide || 'moi', but: q.but, freins: q.freins || [], zones: z, sante: s, prudent, age: q.age, duree: n('duree') || 20, jours: n('jours') || 3, ancre: q.ancre, poids: n('poids'), regime: q.regime, evite: (q.evite || []).filter(x => x !== 'aucun'), cuisine: q.cuisine, budget: n('budget') || 35, kg: q.kg || null, archi, niv };
}
const echelle = (p, prof) => { const e = ECHELLES[p]; for (const z of ['genoux', 'dos', 'epaules', 'poignets']) if (prof.zones.includes(z) && e.alt[z]) return e.alt[z]; return e.l; };
function choisir(p, S, n) {                       // mouvement et dosage du jour
  const l = echelle(p, S.profil), v = S.niv[p] || 0, e = ECHELLES[p];
  const i = e.tourne ? Math.floor(n / 2) % l.length : Math.min(l.length - 1, Math.floor(v));
  const f = e.tourne ? Math.min(1.2, n / 30) : Math.min(1.3, v - i), id = l[i], x = EXOS[id];
  const [a, b] = x.r || x.s, q = Math.round(a + (b - a) * f);
  return { id, p, [x.r ? 'r' : 's']: x.s ? Math.round(q / 5) * 5 : q };
}
const ROTATION = [['squat', 'push', 'pull', 'core', 'hinge', 'acc'], ['hinge', 'press', 'pull2', 'squat', 'core', 'acc'], ['squat', 'pull', 'push', 'hinge', 'core', 'acc']];
function seance(n, S, court) {                    // liste des blocs d'une étape
  const p = S.profil, z = p.zones; let M = [...ROTATION[n % 3]];
  if (p.but === 'dos') { const r = ['hinge', n % 2 ? 'pull2' : 'pull', 'core']; M = [...r, ...M.filter(x => !r.includes(x) && x !== 'pull' && x !== 'pull2')]; }
  const nb = court ? 3 : { 10: 3, 20: 4, 30: 6 }[p.duree]; M = M.slice(0, nb);
  if (!court && p.duree > 10 && ['energie', 'poids', 'stress'].includes(p.but)) M[M.length - 1] = 'cardio';
  let series = court ? 1 : { 10: 2, 20: 3, 30: 3 }[p.duree]; if (n < 2) series = Math.max(1, series - 1);
  const w = (id, s) => ({ id, s, g: 'Échauffement', n: 1 }), c = (id, s) => ({ id, s, g: 'Retour au calme', n: 1 });
  const chaud = court ? [w('marche', 40)] : [w('marche', 40), w('bras', 30)];
  if (!court && p.duree > 10) chaud.push(z.includes('poignets') || z.includes('genoux') ? w('charniere', 30) : w('chatvache', 40));
  const col = !court && n % 6 === 5 ? [{ id: 'chaise', s: 30, g: 'Passage de refuge', n: 1, test: 1 }] : [];
  const vus = new Set(), coeur = [];
  for (const k of M) { const x = choisir(k, S, n); if (vus.has(x.id)) continue; vus.add(x.id); coeur.push({ ...x, g: 'La montée', n: k === 'cardio' ? Math.max(1, series) : series }); }
  const fin = court ? [] : z.includes('genoux') ? [c('respi', 60)] : p.duree === 10 ? [c('enfant', 40)] : [c('hanche', 30), c('enfant', 40)];
  if (!court && (p.but === 'stress' || p.duree === 30) && !z.includes('genoux')) fin.push(c('respi', p.but === 'stress' ? 90 : 60));
  const tout = () => [...chaud, ...col, ...coeur, ...fin], max = p.duree + 2;
  if (!court) while (duree(tout(), S) > max) {     // le temps promis est respecté
    const m = Math.max(...coeur.map(b => b.n)), b = coeur.findLast(x => x.n === m);
    if (m > 2) b.n--; else if (coeur.length > 3) coeur.pop(); else if (fin.length > 1) fin.pop(); else if (m > 1) b.n--; else break;
  }
  return tout();
}
const REPOS = S => S.profil.prudent ? 60 : 45;
function duree(B, S) {                            // minutes estimées
  let t = 0; for (const b of B) { const x = EXOS[b.id], u = x.uni ? 2 : 1; const cyc = x.k.reduce((s, f) => s + (f.d ?? 1.5) + (f.w ?? .25), 0) / (x.k.length > 2 ? 2 : 1);
    t += 15 + b.n * ((b.s || b.r * cyc * 1.12 + 4) * u + (u - 1) * 9) + (b.n - 1) * REPOS(S) + (b.g === 'La montée' ? 25 : 0); }
  return Math.max(4, Math.round(t / 60));
}
/* Conseils parlés : complets les 3 premières séances d'un mouvement, puis des détails, puis un seul rappel, puis plus rien */
const niveauConseil = (S, id) => { const m = S.regl.cons || 'prog'; if (m === 'tous') return 0; if (m === 'non') return 3; const v = (S.vus?.[id] || 0) - (S.cur?.dits?.[id] ? 1 : 0); return v < 3 ? 0 : v < 6 ? 1 : v < 10 ? 2 : 3; };
const noterVu = (S, id) => { const d = S.cur.dits ||= {}; if (d[id]) return; d[id] = 1; (S.vus ||= {})[id] = (S.vus[id] || 0) + 1; };
function consignes(S, b, k) {                    // ce que dit le coach avant la série k (0 = première)
  const c = COACH[b.id], n = niveauConseil(S, b.id), v = S.vus?.[b.id] || 0; if (!c || n === 3 || b.test) return '';
  if (k) return n < 2 ? c.a[(k - 1 + v) % c.a.length] : '';
  return n === 0 ? `${c.p} ${c.f} ${c.m}` : n === 1 ? `${c.m} ${c.a[v % c.a.length]}` : c.a[v % c.a.length];
}
function finir(S, ressenti, cur) {                // enregistre la séance et ajuste les niveaux
  const der = S.hist.at(-1), pause = der ? (Date.now() - der.t) / 864e5 : 0;
  const pas = { facile: .34, bien: .2, dur: -.15 }[ressenti];
  for (const b of cur.blocs) if (b.p && !ECHELLES[b.p].tourne) S.niv[b.p] = Math.max(0, Math.min(echelle(b.p, S.profil).length + .3, (S.niv[b.p] || 0) + pas * (cur.court ? .5 : 1)));
  S.hist.push({ n: S.hist.length, t: Date.now(), r: ressenti, c: cur.court ? 1 : 0, m: cur.min, re: pause > Math.max(6, 14 / S.profil.jours + 2) ? 1 : 0 });
  S.cur = null;
}
function reprise(S) {                             // allège après une longue absence
  const d = S.hist.at(-1); if (!d) return 0; const j = Math.floor((Date.now() - d.t) / 864e5);
  if (j >= 10 && S.allege !== d.t) { S.allege = d.t; const k = j >= 21 ? .8 : .35; for (const p in S.niv) S.niv[p] = Math.max(0, S.niv[p] - k); }
  return j;
}
/* ---------- Courses ---------- */
function recettesOk(p) {
  const kit = { micro: ['micro'], plaque: ['plaque', 'micro'], four: ['plaque', 'micro', 'four'] }[p.cuisine] || ['plaque', 'micro'];
  const ok = i => { const a = ALIMENTS[i], t = a.a || []; if (a.viande && p.regime !== 'tout') return false; if (t.includes('poisson') && ['vege', 'vegan'].includes(p.regime)) return false; if (p.regime === 'vegan' && (t.includes('lait') || t.includes('oeuf'))) return false; return !t.some(x => p.evite.includes(x)); };
  const T = RECETTES.filter(r => kit.includes(r.k) && Object.keys(r.i).every(ok)), B = T.filter(r => r.u);
  return { R: B.length >= 6 ? B : T, P: PETITDEJ.filter(r => Object.keys(r.i).every(ok)) };
}
const prixPortion = r => Object.entries(r.i).reduce((s, [k, q]) => s + q / ALIMENTS[k].q * ALIMENTS[k].p, 0);
function liste(menu, pdj, placard) {               // additionne puis arrondit au paquet
  const q = {}; const add = (i, n) => { for (const k in i) q[k] = (q[k] || 0) + i[k] * n; };
  for (const m of menu) add(RECETTES.find(r => r.id === m.id).i, m.n);
  if (pdj) add(pdj.i, 7);
  const L = Object.keys(q).map(k => { const a = ALIMENTS[k], n = Math.ceil(q[k] / a.q - .04) || 1; return { k, a, besoin: q[k], n, prix: n * a.p, placard: !!placard[k] }; });
  return { L, total: L.reduce((s, x) => s + (x.placard ? 0 : x.prix), 0) };
}
function composer(p, repas, avecPdj, graine, placard) {
  const { R, P } = recettesOk(p), pdj = avecPdj ? P[0] || null : null;
  const nb = Math.min(R.length, { 6: 3, 10: 5, 14: 5 }[repas]); let s = graine * 9301 + 49297;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  let best = null;
  for (let e = 0; e < 120; e++) {
    const l = [...R]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    const m = Math.max(Math.min(2, nb), nb - e % 3), c = l.slice(0, m), menu = c.map((r, i) => ({ id: r.id, n: Math.floor(repas / m) + (i < repas % m ? 1 : 0) }));
    const { total } = liste(menu, pdj, placard), prot = c.reduce((a, r) => a + r.prot, 0) / m;
    /* d'abord le prix, puis la rapidité et la simplicité ; les protéines et les notes départagent */
    const moy = f => c.reduce((a, r) => a + f(r), 0) / m, note = (total > p.budget ? 100 : 0) + total + moy(r => r.t) * .2 + moy(r => Object.keys(r.i).length) * .5 - prot / 10 - moy(r => r.note?.[0] || 4) + (nb - m) * 4 - (e === 0 ? 3 : 0);
    if (!best || note < best.note) best = { menu, note };
  }
  return best.menu;
}
if (typeof module !== 'undefined') module.exports = {};
