/* Logique pure : profil, séances, progression, courses. Aucune interface ici. */
const NB = 36;
const jourCle = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const lundi = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const etatNeuf = () => ({ v: 1, id: Math.random().toString(36).slice(2), maj: 0, quiz: {}, qi: -1, q2: 0, profil: null, niv: {}, hist: [], cur: null, tests: [], hab: {}, pas: {}, courses: {}, regl: { son: true, voix: false, acc: '', tenue: 'nuit' }, vus: {}, mes: [], taille: null });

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
  return { nom: q.nom || '', guide: q.guide || 'moi', but: q.but, freins: q.freins || [], zones: z, sante: s, prudent, age: q.age, cibles: (q.cibles || []).filter(c => CIBLES[c]).slice(0, 2), duree: n('duree') || 20, jours: n('jours') || 3, ancre: q.ancre, poids: n('poids'), regime: q.regime, evite: (q.evite || []).filter(x => x !== 'aucun'), cuisine: q.cuisine, budget: n('budget') || 35, kg: q.kg || null, archi, niv };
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
/* Zones choisies : une par séance de 10 min (à tour de rôle), deux mouvements au plus pour les autres */
function zonesDuJour(p, n, nb) {
  const C = (p.cibles || []).filter(c => CIBLES[c]); if (!C.length) return [];
  const m = (c, k) => { const l = CIBLES[c].m; return l[k % l.length]; };
  if (nb < 4) return [m(C[n % C.length], C.length > 1 ? n >> 1 : n)];
  if (C.length > 1) return [...new Set(C.slice(0, 2).map(c => m(c, n)))];
  const c = C[0]; return nb < 6 ? [m(c, n)] : [m(c, n), CIBLES[c].plus || m(c, n + 1)];
}
/* Le reste de la séance fait tourner tous les grands mouvements, pour ne rien laisser de côté */
function avecZones(M, Z, n, nb) {
  const base = ['squat', 'push', 'pull', 'hinge', 'press', 'pull2', 'core'], cardio = M.at(-1) === 'cardio', place = nb - Z.length - (cardio ? 1 : 0);
  const memes = { fes: 'hinge', abd: 'core', epa: 'press' }, pris = new Set([...Z, ...Z.map(z => memes[z])]), L = [];
  for (let i = 0, k = n * place; i < base.length && L.length < place; i++, k++) { const b = base[k % base.length]; if (!pris.has(b)) L.push(b); }
  const gros = new Set(Object.values(CIBLES).filter(c => c.gros).flatMap(c => c.m)), G = Z.filter(z => gros.has(z)), P = Z.filter(z => !gros.has(z)), R = G.length ? [...G, ...L] : [...L];
  R.splice(Math.min(1, R.length), 0, ...(G.length ? [] : P)); if (G.length) R.splice(G.length + 1, 0, ...P);
  return cardio ? [...R, 'cardio'] : R;
}
/* Séries par semaine pour une zone : moyenne sur 12 séances, une série partielle compte pour moitié */
function volumeZone(S, c) {
  const Z = CIBLES[c], n0 = Math.max(S.hist.length + 1, 3 + (S.profil.ciblesN || 0)); let t = 0;
  for (let i = 0; i < 12; i++) for (const b of seance(n0 + i, S)) if (b.g === 'La montée') t += b.n * (Z.d.includes(b.id) ? 1 : Z.i.includes(b.id) ? .5 : 0);
  return Math.round(t / 12 * S.profil.jours);
}
function seance(n, S, court) {                    // liste des blocs d'une étape
  const p = S.profil, z = p.zones; let M = [...ROTATION[n % 3]];
  if (p.but === 'dos') { const r = ['hinge', n % 2 ? 'pull2' : 'pull', 'core']; M = [...r, ...M.filter(x => !r.includes(x) && x !== 'pull' && x !== 'pull2')]; }
  const nb = court ? 3 : { 10: 3, 20: 4, 30: 6 }[p.duree]; M = M.slice(0, nb);
  if (!court && p.duree > 10 && ['energie', 'poids', 'stress'].includes(p.but)) M[M.length - 1] = 'cardio';
  const Z = zonesDuJour(p, n, nb), prio = new Set(Z); if (Z.length) M = avecZones(M, Z, n, nb);
  let series = court ? 1 : { 10: 2, 20: 3, 30: 3 }[p.duree]; if (n < 2) series = Math.max(1, series - 1);
  const w = (id, s) => ({ id, s, g: 'Échauffement', n: 1 }), c = (id, s) => ({ id, s, g: 'Retour au calme', n: 1 });
  const chaud = court ? [w('marche', 40)] : [w('marche', 40), w('bras', 30)];
  if (!court && p.duree > 10) chaud.push(z.includes('poignets') || z.includes('genoux') ? w('charniere', 30) : w('chatvache', 40));
  const col = !court && n % 6 === 5 ? [{ id: 'chaise', s: 30, g: 'Passage de refuge', n: 1, test: 1 }] : [];
  const vus = new Set(), coeur = [], idz = new Set(M.filter(k => prio.has(k)).map(k => choisir(k, S, n).id)), plus = !court && !p.prudent && p.age !== 'ado' && n > 2 + (p.ciblesN || 0) && !(nb > 5 && (p.cibles || []).length < 2 && CIBLES[p.cibles?.[0]]?.m.length > 1) ? 1 : 0;   // la série en plus arrive après trois séances
  for (const k of M) { const x = choisir(k, S, n); if (vus.has(x.id) || !prio.has(k) && idz.has(x.id)) continue; vus.add(x.id); coeur.push({ ...x, g: 'La montée', n: k === 'cardio' ? Math.max(1, series) : series + (prio.has(k) && (nb < 6 || p.cibles.length > 1 || k === Z[0]) ? plus : 0), ...(prio.has(k) ? { z: 1 } : {}) }); }
  const fin = court ? [] : z.includes('genoux') ? [c('respi', 60)] : p.duree === 10 ? [c('enfant', 40)] : [c('hanche', 30), c('enfant', 40)];
  if (!court && (p.but === 'stress' || p.duree === 30) && !z.includes('genoux')) fin.push(c('respi', p.but === 'stress' ? 90 : 60));
  const pas = court || n !== S.hist.length ? '' : etatPas(S);        // la marche d'hier et du jour ajuste la séance
  if (pas === 'charge') for (const b of coeur) if (['squat', 'hinge', 'fes'].includes(b.p) && b.n > 1) b.n--;
  if (pas === 'calme') chaud[0].s = 60;
  const tout = () => [...chaud, ...col, ...coeur, ...fin], max = p.duree + 2;
  if (!court) while (duree(tout(), S) > max) {     // le temps promis est respecté
    const libres = coeur.filter(x => !x.z), ml = Math.max(0, ...libres.map(b => b.n));   // on rogne d'abord hors des zones choisies
    if (prio.size && ml > 2) { libres.findLast(x => x.n === ml).n--; continue; }
    if (prio.size && libres.length > 1 && coeur.length > 3) { coeur.splice(coeur.indexOf(libres.at(-1)), 1); continue; }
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

/* ---------- Pas : historique, objectif et effet sur la séance ---------- */
const decale = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return jourCle(d); };
/* Un jour n'est entier que s'il a été relu un jour suivant ; le premier jour d'un import peut être coupé */
const dernierImport = S => S.pasMaj ? jourCle(new Date(S.pasMaj)) : Object.keys(S.pas).sort().at(-1) || '';
const entier = (S, d) => S.pas[d] != null && d < dernierImport(S) && !S.coupe?.[d];
const joursPas = (S, fin, n) => Array.from({ length: n }, (_, i) => { const d = decale(fin, i - n + 1); return { d, n: S.pas[d] ?? null, ok: entier(S, d) }; });
const moyPas = L => { const v = L.filter(x => x.ok).map(x => x.n); return v.length ? { m: Math.round(v.reduce((a, b) => a + b, 0) / v.length), nb: v.length } : { m: null, nb: 0 }; };
const mediane = v => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/* Objectif : la médiane des 14 derniers jours entiers, plus un petit cran, fixé pour la semaine. Au-delà de 7 000, on entretient. */
function butPas(S, auj = jourCle()) {
  const sem = jourCle(lundi(new Date(auj + 'T12:00'))); if (S.but?.sem === sem) return S.but;
  const v = joursPas(S, decale(auj, -1), 14).filter(x => x.ok).map(x => x.n); if (v.length < 3) return null;
  const base = Math.round(mediane(v)), r = x => Math.round(x / 250) * 250, cran = S.profil?.prudent ? 500 : Math.max(500, Math.min(1000, base * .12));
  return S.but = { sem, base, v: Math.max(2000, base < 7000 ? Math.min(7000, r(base + cran)) : Math.min(10000, r(base))) };
}
/* Grosse marche hier ou aujourd'hui : jambes allégées. Journée très assise hier : échauffement plus long. */
function etatPas(S, auj = jourCle()) {
  const b = butPas(S, auj); if (!b) return ''; const h = decale(auj, -1), a = S.pas[auj] || 0, v = S.pas[h];
  if (Math.max(a, v || 0) >= Math.max(10000, b.base * 1.6)) return 'charge';
  return entier(S, h) && v < Math.min(4000, b.base * .55) && a < b.v ? 'calme' : '';
}
/* Ce que montrent ses propres données : des liens, pas des causes, et seulement avec assez de jours */
function constatsPas(S, auj = jourCle()) {
  const T = joursPas(S, decale(auj, -1), 84).filter(x => x.ok), R = [], f = n => n.toLocaleString('fr-FR'), moy = v => v.reduce((a, x) => a + x.n, 0) / v.length, c = x => Math.round(x / 100) * 100; if (T.length < 14) return { jours: T.length, R };
  const M = moy(T), se = new Set(S.hist.map(h => jourCle(new Date(h.t)))), ba = new Set((S.balades || []).map(b => jourCle(new Date(b.t))));
  const duo = (E, dit) => { const a = T.filter(x => E.has(x.d)), b = T.filter(x => !E.has(x.d)); if (a.length > 2 && b.length > 2 && Math.abs(moy(a) - moy(b)) >= 500) R.push(dit(c(moy(a) - moy(b)))); };
  duo(se, d => d > 0 ? `Les jours de séance, tu fais environ ${f(d)} pas de plus.` : `Les jours de séance, tu fais environ ${f(-d)} pas de moins. Une balade de 10 minutes après la séance suffit à compenser une partie.`);
  duo(ba, d => d > 0 ? `Les jours avec balade, tu fais environ ${f(d)} pas de plus.` : 'Tes balades tombent surtout les jours où tu marches peu. C’est là qu’elles servent le plus.');
  const N = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], J = N.map((n, i) => ({ n, l: T.filter(x => new Date(x.d + 'T12:00').getDay() === i) })).filter(x => x.l.length > 2).map(x => ({ n: x.n, m: moy(x.l) })).sort((a, b) => a.m - b.m);
  if (J.length > 4 && J[0].m < M * .8) R.push(`Le ${J[0].n} est ton jour le plus calme, avec ${f(c(J[0].m))} pas en moyenne. C’est le meilleur jour pour prévoir une balade.`);
  const bi = (S.balades || []).filter(b => b.r); if (bi.length > 4) { const m = bi.filter(b => b.r === 'mieux').length; if (m / bi.length >= .6) R.push(`Après ${m} balades sur ${bi.length}, tu te sentais mieux qu’avant.`); }
  return { jours: T.length, R };
}
/* Le conseil du moment, selon l'heure, les pas déjà faits et la séance */
function conseilPas(S, now = new Date(), tour = 0) {
  const k = jourCle(now), h = now.getHours() + now.getMinutes() / 60, b = butPas(S, k), lu = S.pasMaj && jourCle(new Date(S.pasMaj)) === k, t = lu ? S.pas[k] || 0 : null, f = n => n.toLocaleString('fr-FR');
  const seanceFaite = S.hist.some(x => jourCle(new Date(x.t)) === k), faite = (S.balades || []).some(x => jourCle(new Date(x.t)) === k), ado = S.profil.age === 'ado', etat = etatPas(S, k);
  const manque = b && t != null ? b.v - t : null, minutes = manque == null || S.profil.prudent || S.profil.sante?.length && !S.accord ? 10 : manque <= 0 ? 0 : Math.max(10, Math.min(20, Math.ceil(manque / 500) * 5)), hier = S.pas[decale(k, -1)], n = Math.floor(+new Date(k + 'T12:00') / 864e5) + tour;
  const APRES = 'Marcher juste après manger réduit la montée de sucre dans le sang, plus qu’en attendant une heure.', SOIR = 'Une activité douce le soir ne gêne pas le sommeil chez l’adulte en bonne santé.';
  if (h >= 23 || h < 5) return { t: 'Garde la marche pour demain', d: 'À cette heure, ton sommeil passe avant tes pas. Rien à rattraper.', w: '' };
  if (faite && h >= 19) return { t: 'Balade faite, soirée tranquille', d: 'Tu as déjà marché aujourd’hui. Tu peux poser l’écran et te reposer.', w: '' };
  if (etat === 'charge' && h >= 17) return { t: 'Tes jambes ont bien travaillé', d: `${f(Math.max(t || 0, hier || 0))} pas, c’est beaucoup plus que d’habitude. Ce soir, repos ou étirements doux.`, w: '' };
  if (h >= 19) {
    const m = minutes || 10, d0 = manque == null ? 'Sors 10 minutes après le dîner, à un rythme où tu peux parler.' : manque <= 0 ? 'Ton objectif de pas est atteint. Dix minutes tranquilles après le dîner, seulement si ça te fait envie.' : manque <= m * 100 ? `Il te manque ${f(manque)} pas. Une balade de ${m} minutes après le dîner suffit.` : `Une balade de ${m} minutes après le dîner ajoute environ ${f(m * 100)} pas. Pas besoin de tout rattraper.`;
    return { t: now.getMonth() > 8 || now.getMonth() < 3 || h >= 21 ? 'Petite marche de nuit' : 'Petite marche du soir', d: d0 + (!seanceFaite && !S.cur && manque > 0 ? ' Pas l’énergie pour une séance ce soir ? La balade compte aussi.' : ''), m, soir: 1, ado, w: `${APRES} ${ado ? '' : SOIR}`.trim(), u: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10036272/' };
  }
  if (h >= 11.75 && h < 14.5) return { t: 'Dix minutes après le déjeuner', d: 'Fais un tour dehors juste après manger, même lentement.', m: 10, w: APRES, u: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10036272/' };
  const BLOC = { w: 'Chez des adultes qui font moins de 8 000 pas, marcher par blocs de 10 minutes ou plus est associé à moins de maladies du cœur que les petits bouts dispersés.', u: 'https://www.acpjournals.org/doi/10.7326/ANNALS-25-01547' }, ASSIS = { w: 'L’Anses conseille de marcher 3 à 5 minutes toutes les 30 minutes.', u: SCIENCE.find(s => s.t.includes('assises')).u };
  const MATIN = [{ t: 'Descends un arrêt plus tôt', d: 'Ou gare-toi un peu plus loin : dix minutes d’un seul tenant, sans rien ajouter à ton agenda.', m: 10, ...BLOC }, { t: 'Un café, puis un tour du quartier', d: 'Dix minutes dehors avant de t’asseoir, et la journée commence déjà bien.', m: 10, ...BLOC }, { t: 'Prépare ta balade de ce soir', d: 'Pose tes chaussures près de la porte et choisis l’heure maintenant.', w: 'Décider à l’avance quand et où aide un peu à passer à l’action.', u: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6235272/' }];
  const APREM = [{ t: 'Ton prochain appel, en marchant', d: 'Dix minutes de téléphone, c’est environ 1 000 pas.', m: 10, ...BLOC }, { t: 'Trois minutes toutes les demi-heures', d: 'Remplis ta gourde, monte un étage, fais le tour du couloir.', ...ASSIS }, { t: 'Les courses à pied', d: 'Va chercher un seul article de ta liste en marchant, avec un sac à dos.', m: 15, ...BLOC }, { t: 'Le détour du retour', d: 'Rentre par une rue que tu ne connais pas. Une playlist, cinq morceaux.', m: 15, ...BLOC }];
  const L = h < 11.75 ? MATIN : APREM, x = { ...L[((n % L.length) + L.length) % L.length], autre: 1 };
  if (!tour && h < 11.75 && etat === 'calme') return { t: 'On relance doucement', d: `Hier : ${f(hier)} pas, une journée plutôt assise. Dix minutes de marche ce matin ou ce midi, et ta séance aura un échauffement plus long.`, m: 10, autre: 1, ...BLOC };
  return x;
}
