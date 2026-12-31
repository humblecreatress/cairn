/* Interface. L'état S est la mémoire : gardé sur l'appareil et, dans Claude, synchronisé avec le compte. */
const dlg = document.querySelector('#dlg'), $ = s => (dlg.open && dlg.querySelector(s)) || document.querySelector(s), app = $('#app'), nav = $('#nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = n => n.toFixed(2).replace('.', ',') + ' €';
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CLE = 'cairn.v1';
let S = etatNeuf(), vue = 'auj', jeu = null;

/* ---------- Mémoire ---------- */
try { const x = JSON.parse(localStorage.getItem(CLE)); if (x && x.v) S = propreExt({ ...S, ...x }); } catch {}
/* etatN : où en est la copie sur le compte. local (hors de Claude), attente, ok, non (pas de compte joignable), erreur (écriture refusée ou réseau) */
let nuage = null, attente = 0, enCours = false, encore = false, essais = 0, etatN = window.claude?.use ? 'attente' : 'local';
const disque = (() => { try { localStorage.setItem(CLE + '.t', '1'); localStorage.removeItem(CLE + '.t'); return true; } catch { return false; } })();
function noter(e) { etatN = e; majSauve(); }
function sauver() {
  S.maj = Date.now();
  try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {}
  clearTimeout(attente); attente = setTimeout(envoyer, 500);
}
async function envoyer() {
  clearTimeout(attente); if (!nuage) return; if (enCours) { encore = true; return; }
  enCours = true; let ok = false; try { await nuage.set({ maj: S.maj, j: JSON.stringify(S) }); ok = true; essais = 0; noter('ok'); } catch { noter('erreur'); } enCours = false;
  if (!ok) { if (essais++ < 6) attente = setTimeout(envoyer, 1500 * 2 ** essais); } else if (encore) { encore = false; envoyer(); }
}
/* Ce que la personne voit : jamais de perte silencieuse */
const sauveHtml = () => etatN === 'local' ? (disque ? '' : 'Ce navigateur bloque l’enregistrement. Copie ton code de sauvegarde avant de fermer.')
  : etatN === 'ok' ? '' : etatN === 'attente' ? 'Connexion à ta sauvegarde…' : etatN === 'non' ? 'Ta progression n’est pas enregistrée. Connecte-toi à Claude dans ce navigateur, puis rouvre Cairn.' : 'La dernière modification n’est pas encore enregistrée. Je réessaie.';
function majSauve() {
  document.querySelectorAll('[data-sauve]').forEach(e => { const t = sauveHtml(), grave = t && etatN !== 'attente'; e.hidden = !t; e.className = grave ? 'ado' : 'soft petit'; e.innerHTML = t ? `<p>${t}</p>${grave && S.profil ? `<button class="btn b2" style="background:#fff;color:#3A2C24">${ic('copie')}Copier mon code de sauvegarde</button>` : ''}` : ''; const b = e.querySelector('button'); if (b) b.onclick = copierCode; });
  document.querySelectorAll('[data-ou]').forEach(e => e.textContent = etatN === 'ok' ? 'Ta progression est enregistrée sur ton compte Claude.' : etatN === 'local' ? 'Ta progression est gardée sur cet appareil.' : 'Ta progression n’est pas encore enregistrée sur ton compte Claude.');
}
const code = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
async function copierCode() { try { await navigator.clipboard.writeText(code()); toast('Code copié. Colle-le dans tes Notes.'); } catch { ouvrirDlg(`<h2 style="padding-right:52px">Ton code de sauvegarde</h2><p>Sélectionne tout et garde-le dans tes Notes.</p><textarea rows="6" readonly>${code()}</textarea>`, () => $('textarea').select()); } }
/* Séances vidéo et mouvements appris des deux côtés, sans faire revenir ce qui a été supprimé */
const extNeuf = (g, o) => { const a = new Set([...(g.ext || []).map(e => e.id), ...(g.extX || [])]), manque = (x, y) => Object.keys(y || {}).some(k => !(k in (x || {}))); return (o.ext || []).some(e => !a.has(e.id)) || (o.extX || []).some(i => !(g.extX || []).includes(i)) || manque(g.appris, o.appris) || manque(g.noms, o.noms); };
const extDe = (g, o) => { if (!o.ext?.length && !o.appris && !o.noms) return {}; const X = [...new Set([...(g.extX || []), ...(o.extX || [])])], E = {}; [...(o.ext || []), ...(g.ext || [])].forEach(e => { if (!X.includes(e.id)) E[e.id] = (g.ext || []).includes(e) ? e : { ...e, niv: {} }; }); return { ext: Object.values(E).sort((a, b) => a.t - b.t), extX: X, appris: { ...o.appris, ...g.appris }, noms: { ...o.noms, ...g.noms } }; };
const prefere = (a, b) => { const g = prefereBase(a, b), o = g === b ? a : b, x = [a, b].filter(y => y?.jeune && y.v).sort((p, q) => (q.jeune.m || 0) - (p.jeune.m || 0))[0]; return !x || !g.profil || (x.jeune.m || 0) <= Math.max(g.jeune?.m || 0, g.raz || 0) ? g : { ...g, jeune: x.jeune }; };   // le jeûne le plus récent des deux appareils
const prefereBase = (a, b) => {                       // a = ici, b = compte
  if (!b || !b.v) return a; if (!a.profil && !b.profil) return (a.maj || 0) >= (b.maj || 0) ? a : b; if (!a.profil) return (a.raz || 0) > (b.maj || 0) ? a : b;
  if ((a.raz || 0) > (b.maj || 0)) return a; if ((b.raz || 0) > (a.maj || 0)) return b;
  if (a.hist.length !== b.hist.length) { const g = a.hist.length > b.hist.length ? a : b, o = g === a ? b : a; const D = {}; [...(o.mes || []), ...(g.mes || [])].forEach(m => D[m.d] = m); return { ...g, ...extDe(g, o), mes: Object.values(D), taille: g.taille || o.taille }; }
  const g = (a.maj || 0) >= (b.maj || 0) ? a : b, o = g === a ? b : a; return extNeuf(g, o) ? { ...g, ...extDe(g, o) } : g;
};
function fusion(s) {
  if (s.exists && !jeu) { const r = JSON.parse(s.data().j), p = prefere(S, r), memo = JSON.stringify(p), g = memo === JSON.stringify(S) ? S : memo === JSON.stringify(r) ? r : p, mixte = g !== S && g !== r; if (mixte || g !== S && g.maj !== S.maj) { const m = Math.max(S.maj || 0, r.maj || 0) + 1; S = propreExt({ ...etatNeuf(), ...g }); if (mixte) { S.maj = m; setTimeout(envoyer, 50); } try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} if (dlg.open) dlg.close(); ouvrir(); } else if (S.maj > r.maj) setTimeout(envoyer, 50); }
  else if (!s.exists && S.maj) setTimeout(envoyer, 50);
}
/* Première lecture : on attend la réponse confirmée du compte (une copie locale périmée ne compte pas) */
const confirme = ref => new Promise((ok, ko) => { let fin = false, stop; stop = ref.onSnapshot(s => { if (fin || s.metadata?.fromCache) return; fin = true; ok(s); setTimeout(() => stop?.(), 0); }, ko); });
let ref = null, liaison = false;
async function relier() {
  if (nuage || liaison || !window.claude?.use) return; liaison = true;
  const T = setTimeout(() => { if (!nuage) noter('non'); }, 12000);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user && await user.id();
    if (!id) noter('non'); else { ref = db.doc(`data/users/${id}/cairn`); const s = await confirme(ref); nuage = ref; noter('ok'); fusion(s); }
  } catch { noter('non'); }
  clearTimeout(T); liaison = false;
}
relier(); if (!window.claude?.use) navigator.storage?.persist?.().catch(() => {});
addEventListener('pagehide', envoyer); addEventListener('online', () => { essais = 0; relier(); envoyer(); });
document.addEventListener('visibilitychange', async () => { if (document.hidden) return envoyer(); if (!nuage) return relier(); try { const s = await ref.get(); if (!s.metadata?.fromCache) fusion(s); } catch {} });

/* ---------- Petits outils ---------- */
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const PLAYLIST = 'https://music.apple.com/fr/playlist/run-muscu-musique-pour-courir-et-salle-de-sport/pl.c8639c0271164268aa3a993433e19d98';
/* Bips et musique : sur iPhone, un son de page peut couper Apple Music. On se déclare comme son d'accompagnement, et si ça ne suffit pas
   sur cet appareil, le test de la feuille « Musique et sons » essaie les autres façons de faire et garde celle qui marche. */
const MIX = ['ambient', 'transient', 'auto'];
const mixer = () => { try { if (navigator.audioSession) navigator.audioSession.type = S.regl.micro ? 'play-and-record' : MIX[S.regl.mix || 0] || 'ambient'; } catch {} }; mixer();
let actx; const son = (f = 660, d = .12, q = 0) => { if (!S.regl.son) return; try { if (!actx) mixer(); actx ??= new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + q; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .05); } catch {} };
/* La voix parle phrase par phrase : certains téléphones coupent les longs textes */
const parle = () => { try { return speechSynthesis.speaking || speechSynthesis.pending; } catch { return false; } };
const taire = () => { try { if (parle()) speechSynthesis.cancel(); } catch {} };
const dire = t => { if (!S.regl.voix || !t) return; try { taire(); const V = speechSynthesis.getVoices().filter(v => /^fr[-_]FR/i.test(v.lang)), v = V.find(v => /premium|enhanced|amélior|natural/i.test(v.name + v.voiceURI)); for (const m of t.match(/[^.!?]+[.!?]*/g) || []) { const x = m.trim(); if (!x) continue; const u = new SpeechSynthesisUtterance(x); u.lang = 'fr-FR'; if (v) u.voice = v; u.rate = .98; speechSynthesis.speak(u); } } catch {} };
const dureeVoix = t => S.regl.voix && t ? Math.ceil(t.length / 13) + 2 : 0;
const teinte = k => { const t = k[0] === 't' && TENUES[k.slice(2)]; return t ? `<i aria-hidden="true" style="flex:none;width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1px #0002;background:linear-gradient(${t.top} 50%,${t.leg} 50%)"></i>` : ''; };
const look = () => ({ look: S.profil?.guide || S.quiz.guide || 'moi', tenue: S.regl.tenue, acc: S.regl.acc });
const G = (box, ex, o = {}) => new Perso(box, { ...look(), ex, ...o });
/* La chambre 3D autour du guide, avec le bouton qui change l'angle de vue */
const chambre = (box, ex, o = {}) => {
  const g = G(box, ex, { piece: 1, ...o }); if (look().look !== 'moi') return g;
  const b = document.createElement('button'); b.className = 'rond cam'; b.setAttribute('aria-label', 'Changer l’angle de vue'); b.innerHTML = ic('angle'); b.onclick = () => { const n = g.tourne(); if (n) toast(n); }; box.parentNode.append(b); return g;
};
const compter = () => { if (calme) return; app.querySelectorAll('[data-cpt]').forEach(e => { const v = +e.dataset.cpt, d = +(e.dataset.dec || 0), t0 = performance.now(), f = x => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }), T = e.firstChild; if (!v || !T) return; const pas = t => { const u = Math.min(1, Math.max(0, (t - t0) / 800)); T.data = f(u < 1 ? v * (1 - 2 ** (-10 * u)) : v); if (u < 1 && e.isConnected) requestAnimationFrame(pas); }; requestAnimationFrame(pas); }); };
if (matchMedia('(hover:hover)').matches) document.addEventListener('pointermove', e => { const t = e.target.closest?.('.tu'); if (t) { const r = t.getBoundingClientRect(); t.style.setProperty('--mx', e.clientX - r.left + 'px'); t.style.setProperty('--my', e.clientY - r.top + 'px'); } }, { passive: true });
const etape = () => S.hist.length, campDe = n => Math.floor(n / 6) % 6, exped = n => Math.floor(n / NB);
const altitude = n => 600 + Math.round((n % NB || (n ? NB : 0)) * 4200 / NB);
const nomEtape = n => CAMPS[campDe(n)].e[n % 6];
const zone = n => { const c = CAMPS[campDe(n)]; document.body.style.setProperty('--z', c.c); document.body.style.setProperty('--zl', c.cl); };
const joursExt = () => { const H = new Set(S.hist.map(h => jourCle(new Date(h.t)))); return new Set((S.ext || []).filter(compteExt).map(e => jourCle(new Date(e.t))).filter(k => !H.has(k))); };
const cetteSemaine = () => { const l = +lundi(), a = jourCle(lundi()); return S.hist.filter(h => h.t >= l).length + [...joursExt()].filter(k => k >= a).length; };   // une séance vidéo compte une fois par jour, et jamais en double
const dose = b => (b.n > 1 ? b.n + ' × ' : '') + (b.s ? b.s + ' s' : b.r + ' reps') + (EXOS[b.id].uni ? ' par côté' : '');
function ouvrirDlg(h, apres) { dlg.innerHTML = `<div class="pile"><div class="ligne" style="justify-content:flex-end;margin-bottom:-56px;pointer-events:none"><button class="rond d" data-x style="pointer-events:auto;z-index:2" aria-label="Fermer">${ic('croix')}</button></div>${h}</div>`; dlg.querySelector('[data-x]').onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; apres && apres(); }
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { dlg.replaceChildren(); if (jeu?.pause === 'auto') reprendre(); if (vue === 'ext' && typeof D !== 'undefined' && D?.mv) verifier(); });

/* ---------- Test de départ ---------- */
function accueil() {
  nav.hidden = true; zone(0);
  app.innerHTML = `<section class="quiz"><div class="piece"><div id="p" class="p3"></div></div>
  <div class="qbas"><h1>Une montagne, une étape à la fois.</h1><p>Le sport n’a jamais tenu ? On change de méthode : des séances courtes à la maison, un guide qui te montre chaque geste, et une pierre posée à chaque étape.</p>
  <div data-sauve></div><button class="btn w" id="go">${S.qi > 0 ? 'Reprendre le test' : 'Faire le test, 3 minutes'}</button>
  <button class="btn b2 w" id="imp">J’ai déjà un code de sauvegarde</button></div></section>`; majSauve();
  chambre($('#p'), 'salut', { marge: { h: 24, b: 44 }, auto: 1, angles: [0, 1, 2] }); $('#go').onclick = () => { S.qi = Math.max(0, S.qi); question(); }; $('#imp').onclick = importer;
}
function question() {
  const i = S.qi, x = QUIZ[i], v = S.quiz[x.id]; nav.hidden = true; zone(Math.floor(i / QUIZ.length * 6) * 6);
  let c = '';
  if (x.t === 'texte') c = `<input type="text" id="nom" maxlength="24" autocomplete="given-name" placeholder="${x.ph}" value="${esc(v || '')}" aria-label="${x.ph}">`;
  else if (x.t === 'guide') c = `<div class="guides">${Object.keys(LOOKS).map(k => `<button data-v="${k}" aria-pressed="${v === k}"><div></div>${LOOKS[k].nom}</button>`).join('')}</div>`;
  else if (x.t === 'poids') c = `<label class="pile" style="gap:2px"><b class="gros" style="font-size:44px"><span id="kgv">${v || 65}</span> kg</b><input type="range" id="kg" min="40" max="160" value="${v || 65}" aria-label="Poids en kilos"></label>`;
  else c = `<div class="choix ${x.o.length > 4 ? 'deux' : ''}">${x.o.map(o => `<button data-v="${o[0]}" aria-pressed="${x.multi ? (v || []).includes(o[0]) : v === o[0]}">${x.id === 'cibles' && S.quiz.age === 'ado' && CIBLES[o[0]]?.ado || o[1]}${ic('ok')}</button>`).join('')}</div>`;
  app.innerHTML = `<section class="quiz"><div class="piece"><div class="qhaut"><button class="rond" id="ret" aria-label="Question précédente">${ic('retour')}</button><div class="barres" role="img" aria-label="Question ${i + 1} sur ${QUIZ.length}">${QUIZ.map((_, k) => `<i class="${k < i ? 'f' : k === i ? 'c' : ''}"></i>`).join('')}</div><b>${i + 1}/${QUIZ.length}</b></div><div id="p" class="p3"></div></div>
    <div class="qbas"><div class="pile" style="gap:6px"><h1>${x.q}</h1>${x.d ? `<p class="soft">${x.d}</p>` : ''}</div>
    ${x.chrono ? `<button class="btn b2" id="chr">${ic('horloge')}<span>Lancer 30 secondes</span></button>` : ''}${c}
    ${x.multi || x.t ? `<button class="btn w" id="ok">Continuer</button>` : ''}${x.t === 'poids' ? `<button class="btn b2 w" id="sans">Je préfère ne pas le dire</button>` : ''}</div></section>`;
  const g = chambre($('#p'), v && x.id === 'pompe' ? (x.o.find(o => o[0] === v)[2] || x.ex) : x.ex, { marge: { h: 66, b: 44 } });
  S.q2 = 1; const suite = () => { son(520 + i * 18, .09); if (i + 1 < QUIZ.length) { S.qi = i + 1; sauver(); question(); app.scrollTo?.(0, 0); scrollTo(0, 0); } else { S.qi = QUIZ.length; const ancien = S.profil; S.profil = creerProfil(S.quiz); if (S.quiz.kg && S.profil.age !== 'ado' && releves().filter(m => m.kg).pop()?.kg !== S.quiz.kg) { const j = jourCle(); S.mes = S.mes.filter(m => m.d !== j).concat({ ...S.mes.find(m => m.d === j), d: j, kg: S.quiz.kg }); } majCorps(); S.niv = { ...S.profil.niv }; if (ancien) S.cur = null; S.courses = {}; sauver(); bilan(); } };
  $('#ret').onclick = () => { if (i) { S.qi--; question(); } else if (S.profil) { S.qi = QUIZ.length; ouvrir(); } else accueil(); };
  if (x.t === 'texte') { const n = $('#nom'); const ok = () => { S.quiz.nom = n.value.trim(); suite(); }; $('#ok').onclick = ok; n.onkeydown = e => { if (e.key === 'Enter') ok(); }; return; }
  if (x.t === 'poids') { $('#kg').oninput = e => $('#kgv').textContent = e.target.value; $('#ok').onclick = () => { S.quiz.kg = +$('#kg').value; suite(); }; $('#sans').onclick = () => { S.quiz.kg = null; suite(); }; return; }
  if (x.t === 'guide') app.querySelectorAll('.guides button').forEach(b => new Perso(b.firstChild, { look: b.dataset.v, tenue: b.dataset.v === 'moi' ? 'nuit' : 'corail', cheveux: 'attache', ex: 'repos', vb: '-60 -206 120 214' }));
  if (x.chrono) $('#chr').onclick = () => { let n = 30; const s = $('#chr span'); $('#chr').disabled = true; son(880, .2); const t = setInterval(() => { if (!s.isConnected) return clearInterval(t); n--; s.textContent = n > 0 ? n + ' secondes' : 'Stop ! Choisis ta réponse'; if (n <= 0) { clearInterval(t); son(880, .4); } }, 1000); };
  app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    const k = b.dataset.v;
    if (x.multi) {
      let l = S.quiz[x.id] || []; if (k === x.vide) l = l.includes(k) ? [] : [k]; else { l = l.filter(y => y !== x.vide); if (x.max && !l.includes(k) && l.length >= x.max) return toast('Deux zones au maximum, sinon rien n’est prioritaire'); l = l.includes(k) ? l.filter(y => y !== k) : [...l, k]; }
      S.quiz[x.id] = l; sauver(); app.querySelectorAll('[data-v]').forEach(z => z.setAttribute('aria-pressed', l.includes(z.dataset.v)));
    } else { S.quiz[x.id] = k; app.querySelectorAll('[data-v]').forEach(z => z.setAttribute('aria-pressed', z === b)); if (x.t !== 'guide') { const o = x.o.find(o => o[0] === k); if (o[2]) g.set(o[2]); setTimeout(suite, o[2] ? 900 : 260); app.querySelectorAll('[data-v]').forEach(z => z.disabled = true); } }
  });
  if ($('#ok')) $('#ok').onclick = () => { if (x.t === 'guide' && !S.quiz.guide) S.quiz.guide = 'moi'; if (x.multi && !(S.quiz[x.id] || []).length) S.quiz[x.id] = x.vide ? [x.vide] : []; suite(); };
}
/* ---------- Zones à muscler en priorité : test, accueil et Moi ---------- */
const nomCible = c => S.profil?.age === 'ado' && CIBLES[c].ado || CIBLES[c].n;
const htmlCibles = () => { const p = S.profil, C = p.cibles || []; return `<div class="puces" role="group" aria-label="Zones à muscler">${Object.keys(CIBLES).map(c => `<button data-ci="${c}" aria-pressed="${C.includes(c)}">${nomCible(c)}</button>`).join('')}</div>
  ${C.length ? C.map(c => { const a = p.cibles, v = volumeZone(S, c); p.cibles = []; const v0 = volumeZone(S, c); p.cibles = a; return `<div class="note"><p><b>${nomCible(c)}</b> ${CIBLES[c].t}</p><p class="petit">Environ ${v} séries par semaine${v > v0 ? `, au lieu de ${v0}` : ''}${p.prudent || p.age === 'ado' ? '' : ', à partir de la quatrième séance'}. Un exercice qui la travaille en partie compte pour moitié.</p>${CIBLES[c].honnete ? `<p class="petit">${CIBLES[c].honnete}</p>` : ''}${c === 'epaules' && p.zones.includes('epaules') || c === 'cuisses' && p.zones.includes('genoux') || c === 'dos' && p.zones.includes('dos') ? '<p class="petit">Tu m’as aussi demandé de ménager cette zone : je garde les versions douces.</p>' : ''}</div>`; }).join('') : '<p class="soft">Rien de coché : tout le corps travaille à parts égales.</p>'}`; };
function brancherCibles(box, re) {
  box.querySelectorAll('[data-ci]').forEach(b => b.onclick = () => { const p = S.profil, c = b.dataset.ci; let C = p.cibles || []; if (!C.includes(c) && C.length > 1) return toast('Deux zones au maximum, sinon rien n’est prioritaire');
    p.cibles = C.includes(c) ? C.filter(x => x !== c) : [...C, c]; S.quiz.cibles = p.cibles.length ? p.cibles : ['tout']; p.ciblesN = S.hist.length; S.cur = null; sauver(); re(); box.querySelector(`[data-ci=${c}]`)?.focus({ preventScroll: true }); });
}
function reglerCibles(apres) {
  S.profil.cibles ??= []; ouvrirDlg(`<h2 style="padding-right:52px">Quelles zones veux-tu muscler ?</h2><p class="soft">Une ou deux. Le reste du corps continue de travailler.</p><div id="cib" class="pile" style="gap:12px"></div><button class="btn w" id="cib-ok">C’est bon</button>`, () => {
    const f = () => { $('#cib').innerHTML = htmlCibles(); brancherCibles($('#cib'), f); }; f(); $('#cib-ok').onclick = () => { sauver(); dlg.close(); apres(); }; });
}
const MOMENT = { reveil: ['le réveil', 7, 21], midi: ['le début de la pause de midi', 12, 11], cours: ['le retour des cours ou du travail', 17, 41], soir: ['le début de soirée', 19, 11] };
function bilan() {
  const p = S.profil; zone(0); nav.hidden = true;
  const B = seance(0, S), L = [];
  L.push(['horloge', `${p.jours} séances de ${p.duree} minutes environ`, `La première dure ${duree(B, S)} minutes. Elle est facile exprès.`]);
  L.push(['cale', `Juste après ${MOMENT[p.ancre]?.[0] || 'un moment fixe'}`, 'Accrocher la séance à un moment existant aide à ne pas l’oublier.']);
  if (p.zones.length) L.push(['coeur', `Zones ménagées : ${p.zones.map(z => ({ genoux: 'genoux', dos: 'bas du dos', epaules: 'épaules', poignets: 'poignets' }[z])).join(', ')}`, 'Les mouvements concernés sont remplacés partout dans le programme.']);
  if (p.cibles.length) L.push(['eclair', `Priorité : ${p.cibles.map(nomCible).join(' et ').toLowerCase()}`, `${p.cibles.length > 1 ? 'Ces zones reviennent plus souvent' : 'Cette zone revient plus souvent'}, avec plus de séries. Le reste du corps travaille aussi.`]);
  const F = { temps: ['eclair', 'Contre le manque de temps', 'Chaque étape existe en version 5 minutes, et elle compte autant.'], ennui: ['melange', 'Contre l’ennui', 'Trois séances en alternance, de nouveaux gestes en montant, un décor qui change.'], dur: ['feuille', 'Contre le « trop dur, trop vite »', 'Un bouton « Plus facile » sur chaque mouvement, et ton ressenti règle la suite.'], resultats: ['progres', 'Pour voir tes résultats', 'Un même mini-test toutes les six étapes mesure ta progression.'], rate: ['refaire', 'Après une absence', 'Rien à perdre : tu reprends où tu en étais, en plus léger.'], douleur: ['coeur', 'Contre les douleurs', 'On garde toujours 1 à 3 répétitions en réserve.'] };
  p.freins.slice(0, 3).forEach(f => L.push(F[f]));
  L.push(['cuisine', `Des recettes pour ${p.budget} € de courses`, `${recettesOk(p).R.length} recettes correspondent à tes choix.`]);
  const garde = p.sante.length || p.age === 'ado';
  app.innerHTML = `<div class="page"><header class="tete"><p class="soft">${p.nom ? esc(p.nom) + ', ton profil' : 'Ton profil'}</p><h1>${p.archi[0]}</h1><p style="max-width:44ch">${p.archi[1]}</p></header>
  <div class="bento" style="margin-bottom:14px"><div class="tu x2 v2 podium" style="min-height:360px"><div class="piece"><div id="p" class="p3"></div></div></div>${L.map((l, i) => `<div class="tu ${['petrole', '', 'moutarde', ''][i] ?? ''} ${i > 1 || L.length === 1 ? 'x2' : ''}">${ic(l[0])}<div class="bas"><h3>${l[1]}</h3><p class="soft petit" style="margin-top:5px">${l[2]}</p></div></div>`).join('')}</div><div class="pile">
  ${p.sante.length ? `<div class="ado"><h3>Avant de commencer</h3><p>Avec ce que tu as signalé, demande l’avis d’un médecin avant la première séance.${p.sante.includes('malaise') ? ' Une douleur dans la poitrine, là, maintenant ? Appelle le 15 ou le 112.' : ''}${p.sante.includes('enceinte') ? ' Certains gestes, sur le dos ou au sol, peuvent ne pas convenir pendant une grossesse.' : ''}</p><label class="coche"><input type="checkbox" id="med"> Un professionnel de santé m’a donné son accord</label></div>` : ''}
  ${p.age === 'ado' ? '<div class="note"><p>Tu as moins de 18 ans : on travaille la technique, avec des charges légères. Parles-en à un parent ou à ton prof de sport.</p></div>' : ''}
  <div data-sauve></div><button class="btn w" id="go">Commencer</button>${p.sante.length ? '<p class="petit soft">Tu peux déjà explorer l’appli, les recettes et les habitudes. Les séances s’ouvrent une fois la case cochée.</p>' : ''}</div></div>`;
  chambre($('#p'), 'victoire', { marge: { h: 30, b: 16 } }); majSauve(); if ($('#med')) { $('#med').checked = !!S.accord; $('#med').onchange = e => { S.accord = e.target.checked; sauver(); }; }
  $('#go').onclick = () => { vue = 'auj'; sauver(); ouvrir(); };
}

/* ---------- La montagne ---------- */
const W = 390, PAS = 112, HAUT = NB * PAS + 420;
const px = i => 195 + Math.sin(i * .95 + .4) * 104, py = i => HAUT - 330 - i * PAS;
const al = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
function relief(y, a, seed, coul, pointu) {        // silhouette pleine, plus large que l'écran
  let d = `M-900 ${y + 1500}`; const p = pointu ? 70 : 130; let x = -900, k = 0;
  d += `L-900 ${y}`; while (x < 1300) { const h = y - a * al(seed + k), n = x + p * (.7 + al(seed + k + 50) * .7); d += pointu ? `L${n.toFixed()} ${h.toFixed()}` : `Q${((x + n) / 2).toFixed()} ${(h - a * .5).toFixed()} ${n.toFixed()} ${(y - a * .3 * al(seed + k + 9)).toFixed()}`; x = n; k++; }
  return `<path d="${d}L1300 ${y + 1500}Z" fill="${coul}"/>`;
}
const sapin = (x, y, s, c, c2) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0h6v10h-6z" fill="#8A6650"/><path d="M0-52L16-22H9L21 2H-21L-9-22H-16Z" fill="${c}"/><path d="M0-52L16-22H9L21 2H0Z" fill="${c2}"/></g>`;
const roc = (x, y, s, c, c2) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 0L-20-18L-4-28L16-22L26 0Z" fill="${c}"/><path d="M-4-28L16-22L26 0H4Z" fill="${c2}"/></g>`;
const hutte = (x, y, ok) => `<g transform="translate(${x} ${y})"><path d="M-24 0V-26L0-46L24-26V0Z" fill="#B08A6E"/><path d="M0-46L24-26V0H0Z" fill="#94705A"/><path d="M-32-22L0-52L32-22L27-17L0-42L-27-17Z" fill="#A0614D"/><path d="M-7 0V-17H7V0Z" fill="${ok ? '#E9C79F' : '#5A4336'}"/><path d="M20-44V-74" stroke="#fff" stroke-width="3"/><path d="M20-74L40-67L20-60Z" fill="${ok ? '#E9C79F' : '#fff'}"/></g>`;
let paysageCache;
function paysage() {
  if (paysageCache) return paysageCache;
  let s = `<rect x="-900" y="0" width="2200" height="${HAUT}" fill="#6E5850"/>`;
  for (let i = 0; i < 90; i++) s += `<circle cx="${(-700 + al(i) * 1800).toFixed()}" cy="${(al(i + 200) * 560).toFixed()}" r="${(1 + al(i + 300) * 1.8).toFixed(1)}" fill="#fff" opacity="${(.4 + al(i + 7) * .6).toFixed(2)}"/>`;
  s += `<circle cx="318" cy="96" r="34" fill="#FBEBD3"/><circle cx="332" cy="87" r="30" fill="#6E5850"/>`;
  for (let z = 5; z >= 0; z--) {
    const c = CAMPS[z], b = HAUT - 330 - z * 6 * PAS + 60, h = b - 6 * PAS, pt = z > 2;
    if (z < 5) s += relief(h - 30, 90, z * 31 + 5, c.c2, pt);
    if (z === 5) s += `<path d="M-40 420L70 250L128 200L195 128L262 214L330 262L430 420Z" fill="#fff"/><path d="M195 128L262 214L330 262L430 420H240L214 300L226 230Z" fill="#EADFD2"/>`;
    s += relief(z === 5 ? 330 : h + 20, z === 5 ? 150 : 70, z * 17 + 3, c.c, pt);
    for (let i = 0; i < 13; i++) {
      const bord = i % 2 ? 1 : 0, x = i < 7 ? (bord ? 318 + al(z * 40 + i) * 90 : -30 + al(z * 40 + i) * 90) : (bord ? 440 + al(z + i) * 420 : -480 + al(z + i) * 420), y = h + 90 + i % 7 * 88 + al(z * 9 + i) * 40, e = .8 + al(z * 3 + i) * .7;
      if (z === 0) s += sapin(x, y, e * 1.25, '#7D8B66', '#6C7957');
      else if (z === 1) s += i % 3 ? `<g transform="translate(${x} ${y})">${[[0, 0], [17, 9], [31, -5], [12, 24]].map(([q, w], k) => `<circle cx="${q}" cy="${w}" r="4.500" fill="${['#fff', '#E9C79F', '#D6A595', '#fff'][k]}"/>`).join('')}</g>` : sapin(x, y, e * .8, '#97A074', '#848D63');
      else if (z === 2) s += i % 3 ? `<path d="M${x} ${y}q14-9 28 0t28 0t28 0" stroke="#EAF2F2" stroke-width="4" fill="none" stroke-linecap="round"/>` : roc(x, y, e, '#A9B4B0', '#929F9C');
      else if (z === 3) s += roc(x, y, e * 1.4, '#BE9079', '#A97B66');
      else if (z === 4) s += `<path d="M${x} ${y}l${20 * e} ${-50 * e}l${20 * e} ${50 * e}z" fill="#fff"/><path d="M${x + 20 * e} ${y - 50 * e}l${20 * e} ${50 * e}h${-16 * e}z" fill="#D9CDC1"/>`;
      else if (i < 7) s += roc(x, y, e * 1.1, '#A08474', '#8C7162');
    }
  }
  return paysageCache = s;
}
function trace(pos) {
  const pts = []; for (let t = -1.2; t <= NB - 1 + .01; t += .1) pts.push([px(t), py(t), t]);
  const tr = lim => 'M' + pts.filter(p => p[2] <= lim + .01).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  return `<path d="${tr(99)}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" opacity=".55" stroke-dasharray="1 26"/><path d="${tr(pos)}" fill="none" stroke="#E9C79F" stroke-width="11" stroke-linecap="round"/>`;
}
const mot = (n, cs, obj) => { const B = S.cur, j = S.hist.length ? Math.floor((Date.now() - dernierEffort(S)) / 864e5) : 0, vid = joursExt().has(jourCle()); return B ? `Séance en cours, bloc ${B.i + 1} sur ${B.blocs.length}` : vid ? 'Séance vidéo faite aujourd’hui. Celle-ci peut attendre demain.' : j > 9 ? 'Te revoilà ! La séance a été allégée.' : n && jourCle(new Date(S.hist.at(-1).t)) === jourCle() ? 'Étape du jour posée. Repos bien mérité.' : cs >= obj ? 'Objectif de la semaine atteint. Le reste est du bonus.' : `${cs} sur ${obj} cette semaine`; };
function montagne() {
  const n = etape(), m = exped(n), pos = n % NB; zone(n); reprise(S);
  let s = paysage() + trace(pos);
  for (let z = 0; z < 6; z++) { const y = py(z * 6) + 74, d = px(z * 6) > 195; s += `<g transform="translate(${d ? 24 : 366} ${y - 92})"><text text-anchor="${d ? 'start' : 'end'}" font-size="27" font-weight="900" fill="#3A2C24">${CAMPS[z].n}</text><text y="20" text-anchor="${d ? 'start' : 'end'}" font-size="15" font-weight="600" fill="#3A2C24">${CAMPS[z].but}</text></g>`; }
  for (let i = 0; i < NB; i++) {
    const x = px(i), y = py(i), f = i < pos, c = i === pos, r = i % 6 === 5;
    s += `<g class="pas" data-n="${i}" tabindex="0" role="button" aria-label="Étape ${m * NB + i + 1}, ${CAMPS[campDe(i)].e[i % 6]}${f ? ', terminée' : c ? ', la prochaine' : ''}">${r ? hutte(x + (x > 195 ? -66 : 66), y + 12, f) : ''}
    <ellipse cx="${x}" cy="${y + 7}" rx="29" ry="25" fill="#5A4030" opacity=".25"/><ellipse class="rd" cx="${x}" cy="${y}" rx="28" ry="24" fill="${f ? '#E9C79F' : c ? '#A0614D' : '#fff'}" ${c ? 'stroke="#fff" stroke-width="5"' : ''}/>
    ${f ? `<path d="M${x - 9} ${y}l7 7l12-13" fill="none" stroke="#3A2C24" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${c ? '#fff' : '#3A2C24'}">${m * NB + i + 1}</text>`}</g>`;
  }
  const B = S.cur || null, bloc = seance(n, S), t = duree(bloc, S), cs = cetteSemaine(), obj = S.profil.jours;
  app.innerHTML = `<div class="alt"><span>${altitude(n).toLocaleString('fr-FR')} m</span>${m ? `<span>Expédition ${m + 1}</span>` : ''}</div>
  <div class="mont"><svg class="carte" viewBox="0 0 ${W} ${HAUT}">${s}</svg><div class="ici" id="ici"></div></div>
  <section class="panneau"><div class="ligne"><div class="g"><h2>${nomEtape(n)}</h2><p class="soft petit">${mot(n, cs, obj)}</p></div><div class="semaine" role="img" aria-label="${cs} séances sur ${obj} cette semaine">${Array.from({ length: obj }, (_, i) => `<i class="${i < cs ? 'f' : ''}"></i>`).join('')}</div></div>
  <button class="btn w" id="go">${ic('play')}${B ? 'Reprendre la séance' : `Étape ${n + 1}, ${t} min`}</button></section>`;
  app.querySelectorAll('.pas').forEach(g => { const f = () => detail(m * NB + +g.dataset.n); g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
  $('#go').onclick = () => B ? jouer() : detail(n);
  const place = () => { const v = $('.carte'); if (!v) return; const r = v.clientWidth / W, o = v.getBoundingClientRect().left - v.parentNode.getBoundingClientRect().left; const i = $('#ici'); i.style.left = o + px(pos) * r - 75 + 'px'; i.style.top = py(pos) * r - 143 + 4 + 'px'; return py(pos) * r; };
  const y = place(); G($('#ici'), 'repos'); window.onresize = place;
  scrollTo(0, y - innerHeight * .46); setTimeout(() => scrollTo(0, place() - innerHeight * .46), 60);
}
function detail(n) {
  const cur = etape(), c = CAMPS[campDe(n)], fait = n < cur, B = fait ? null : seance(n, S), libre = !S.profil.sante.length || S.accord;
  const h = fait && S.hist[n];
  ouvrirDlg(`<div style="padding-right:52px"><p class="soft">Étape ${n + 1}, ${c.n}</p><h1>${nomEtape(n)}</h1></div>
  ${fait ? `<p>Posée le ${new Date(h.t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${h.c ? ', en version 5 minutes' : ''}. Ressenti : ${{ facile: 'facile', bien: 'juste bien', dur: 'trop dur' }[h.r]}.</p>`
    : `<p>${n % 6 === 5 ? `Arrivée au refuge : un mini-test de 30 secondes, puis tu gagnes « ${c.gain} ».` : TIPS[n % TIPS.length]}</p>
    ${n === cur ? (libre ? `<button class="btn w" id="go">${ic('play')}Commencer, ${duree(B, S)} min</button><button class="btn b2 w" id="mini">${ic('eclair')}Pas le temps ? Version 5 minutes</button>` : `<div class="ado"><p>Tu as signalé un point de santé. Coche la case quand un professionnel t’a donné son accord.</p><label class="coche"><input type="checkbox" id="med"> J’ai son accord</label></div>`) : `<p class="note">${n - cur === 1 ? 'C’est la prochaine, juste après celle-ci.' : `Encore ${n - cur} étapes avant d’y arriver.`} Le contenu s’ajustera à tes ressentis.</p>`}
    ${B.some(b => b.aj) ? `<div class="note"><p class="petit">Ta séance vidéo a déjà fait travailler ces muscles : j’ai allégé ce qui les concerne.</p><button class="btn b2" id="prevu">Garder la séance prévue</button></div>` : ''}${n === cur && etatPas(S) ? `<p class="note petit">${etatPas(S) === 'charge' ? 'Tu as beaucoup marché : une série de jambes en moins aujourd’hui.' : 'Journée assise hier : l’échauffement est un peu plus long.'}</p>` : ''}${n === cur ? noteJeune() : ''}<ul class="blocs">${B.map((b, i) => `${!i || B[i - 1].g !== b.g ? `<li style="padding-top:8px"><h3>${b.g}</h3></li>` : ''}<li><button data-e="${b.id}"><span class="vign"></span><span class="g"><b>${b.test ? 'Mini-test : assis-debout' : EXOS[b.id].n}</b><br><span class="soft petit">${dose(b)}${b.z ? ', ta priorité' : ''}${b.aj ? (b.aj === 'autre' ? ', à la place d’un muscle fatigué' : ', allégé') : ''}${b.neuf ? ', appris en vidéo' : ''}</span></span></button></li>`).join('')}</ul>`}`, () => {
    dlg.querySelectorAll('[data-e]').forEach(b => { G(b.firstChild, b.dataset.e, { fixe: 1 }); b.onclick = () => fiche(b.dataset.e, () => detail(n)); });
    if ($('#go')) { $('#go').onclick = () => demarrer(n, false); $('#mini').onclick = () => demarrer(n, true); }
    if ($('#prevu')) $('#prevu').onclick = () => { S.prevu = n; sauver(); detail(n); };
    if ($('#med')) $('#med').onchange = () => { S.accord = true; sauver(); detail(n); };
  });
}
function fiche(id, retour) {
  const x = EXOS[id];
  ouvrirDlg(`<div style="padding-right:52px"><h2>${x.n}</h2><p class="soft">${x.m}. Matériel : ${x.kit}.</p></div><div class="demo piece"><div class="p3" id="d"></div></div><ul class="conseils">${x.q.map(q => `<li>${ic('ok')}${q}</li>`).join('')}</ul>${COACH[id] ? `<p><b>${COACH[id].m}</b> ${COACH[id].e}</p>` : ''}<p class="note">${x.x}</p>${x.vid && S.appris?.[id] ? '<button class="btn b2" id="oubli">Ne plus me le proposer</button>' : ''}${retour ? `<button class="btn b2" id="rt">${ic('retour')}Retour à la séance</button>` : ''}`, () => { chambre($('#d'), id, { auto: 1, marge: { h: 14, b: 14 } }); if (retour) $('#rt').onclick = retour; if ($('#oubli')) $('#oubli').onclick = () => { oublier(id); dlg.close(); toast('Retiré de tes séances'); }; });
}

/* ---------- Aujourd'hui : tout ce qui compte, en une grille ---------- */
const tuilePas = () => { const k = jourCle(), b = butPas(S, k), lu = !S.pasMaj || dernierImport(S) === k, t = lu ? S.pas[k] : null, m = moyPas(joursPas(S, k, 8)); return `<section class="tu petrole"><button id="t-pas" style="display:grid;gap:8px;text-align:left;width:100%" aria-label="Voir l’historique de mes pas"><span class="titre">${t != null ? 'Pas aujourd’hui' : 'Pas par jour'}</span><span class="num" style="font-size:34px">${t != null ? fr(t) : m.m != null ? fr(m.m) : '–'}</span>${miniPas(b?.v)}<span class="petit">${b ? `Objectif ${fr(b.v)}` : 'Voir l’historique'}</span></button><button class="btn b2 bas" id="t-marche" style="background:#fff;color:#3A2C24">Mettre à jour</button></section>`; };
function aujourdhui() {
  const n = etape(), pos = n % NB, p = S.profil, z = campDe(n); zone(n); reprise(S);
  const B = S.cur || null, t = duree(seance(n, S), S), cs = cetteSemaine(), obj = p.jours, k = jourCle(), h = S.hab[k] || {}, l = lundi();
  const c = S.courses, ok = recettesOk(p); c.repas ??= 10; c.pdj ??= true; c.graine ??= 1; c.placard ??= {}; c.pris ??= {}; menuAJour(p, c, ok.R);
  const M = c.menu.filter(m => ok.R.some(r => r.id === m.id)), rec = platDuSoir(M, ok.R);
  let sem = 0; const jx = joursExt(), J = Array.from({ length: 7 }, (_, i) => { const d = new Date(l); d.setDate(d.getDate() + i); const q = jourCle(d); sem += S.hab[q]?.marche || 0; return [q === k, S.hist.some(x => jourCle(new Date(x.t)) === q) || jx.has(q)]; });
  const om = [60, 80, 100, 120, 140, 150][exped(n) ? 5 : z], pm = Math.min(1, sem / om), H = HABITS.slice(1, Math.min(6, (exped(n) ? 5 : z) + 2)), ado = p.age === 'ado', R = ado ? [] : releves().filter(r => r.kg), der = R[R.length - 1], v = R.map(r => r.kg), mi = Math.min(...v), ma = Math.max(...v);
  app.innerHTML = `<div class="page"><header class="tete"><p class="soft">${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 /, ' 1er ').replace(/^./, x => x.toUpperCase())}</p><h1>${new Date().getHours() < 18 && new Date().getHours() > 4 ? 'Bonjour' : 'Bonsoir'}${p.nom ? ' ' + esc(p.nom) : ''}</h1></header><div data-sauve style="margin-bottom:11px"></div><div class="bento">
  <section class="tu x2 v2 hero"><div class="piece"><div id="p" class="p3"></div></div><div class="carte"><div><h2>${nomEtape(n)}</h2><p class="soft petit" style="margin-top:3px">${mot(n, cs, obj)}</p></div><button class="btn w" id="go">${ic('play')}${B ? 'Reprendre la séance' : `Étape ${n + 1}, ${t} min`}</button></div></section>
  ${p.cibles ? '' : `<section class="tu x4 petrole" id="t-cib"><p class="titre">Nouveau</p><h2>Quelles zones veux-tu muscler ?</h2><p>Fessiers, abdos, taille, bras… Tes prochaines séances s’adaptent.</p><div class="ligne" style="flex-wrap:wrap"><button class="btn g" id="cib-oui">Choisir mes zones</button><button class="btn b2" id="cib-non" style="background:var(--card)">Garder l’équilibre</button></div></section>`}
  ${carteConseil()}
  <section class="tu"><p class="titre">Ta semaine</p><p class="num"><span data-cpt="${cs}">${cs}</span><small>sur ${obj}</small></p><div class="jours bas" role="img" aria-label="${cs} séances sur ${obj} cette semaine">${J.map((d, i) => `<span class="${d[0] ? 'auj' : ''} ${d[1] ? 'f' : ''}"><i></i>${'LMMJVSD'[i]}</span>`).join('')}</div></section>
  <button class="tu v2 apercu" id="t-mont" aria-label="Voir le parcours, ${CAMPS[z].n}, ${altitude(n)} mètres"><svg viewBox="${px(pos) - 118} ${py(pos) - 210} 236 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${paysage()}${trace(pos)}${Array.from({ length: NB }, (_, i) => i > pos ? `<ellipse cx="${px(i)}" cy="${py(i)}" rx="17" ry="14" fill="#fff"/>` : '').join('')}<ellipse cx="${px(pos)}" cy="${py(pos)}" rx="26" ry="22" fill="#A0614D" stroke="#fff" stroke-width="6"/></svg><span class="etiq"><b style="font-size:21px;letter-spacing:-.03em">${altitude(n).toLocaleString('fr-FR')} m</b><br><span class="soft petit">${CAMPS[z].n}</span></span></button>
  <a class="tu encre" id="t-mus" href="${PLAYLIST}" target="_blank" rel="noopener"><span class="titre">Ta musique</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><b class="bas">Run &amp; muscu, sur Apple Music</b></a>
  <button class="tu x2 corail" id="t-ext"><span class="ligne">${ic('video')}<b class="g" style="font-size:20px;line-height:1.15;letter-spacing:-.02em">J’ai suivi une vidéo</b>${ic('suite')}</span><span class="petit">YouTube ou réel Instagram : note-la, la suite s’adapte.</span></button>
  ${tuileJeune()}${rec ? `<button class="tu x2 diner moutarde" id="t-rec">${image(rec)}<span><span class="titre">Au menu ce soir</span><b style="display:block;font-size:20px;line-height:1.15;letter-spacing:-.02em;margin:4px 0 5px">${rec.n}</b><span class="soft petit">${infos(rec)}</span></span></button>` : ''}
  ${Object.keys(S.pas).length ? tuilePas() : `<section class="tu petrole"><p class="titre">Marche, 7 jours</p><svg class="anneau" viewBox="0 0 100 100" role="img" aria-label="${sem} minutes sur ${om}"><circle cx="50" cy="50" r="43" stroke="var(--piste)"/>${pm ? `<circle cx="50" cy="50" r="43" stroke="var(--jauge)" pathLength="100" stroke-dasharray="${pm * 100} 200" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="50">${sem}</text><text x="50" y="67" style="font-size:14px;font-weight:500;letter-spacing:0">sur ${om}</text></svg><button class="btn b2 bas" id="t-marche" style="background:#fff;color:#3A2C24">+10 min</button></section>`}
  ${ado ? `<button class="tu" id="t-bib"><span class="titre">Mouvements</span><b class="num">${visibles(S).length}</b><span class="bas">à découvrir avant de les faire</span></button>`
    : `<button class="tu" id="t-corps"><span class="titre">Ton corps</span>${der ? `<span class="num"><span data-cpt="${der.kg}" data-dec="${der.kg % 1 ? 1 : 0}">${nb(der.kg)}</span><small>kg</small></span>${v.length > 1 ? `<svg class="bas" viewBox="-4 -4 128 52" aria-hidden="true" style="overflow:visible"><path d="M${v.map((y, i) => `${(i / (v.length - 1) * 120).toFixed(1)} ${(40 - (ma > mi ? (y - mi) / (ma - mi) : .5) * 36).toFixed(1)}`).join('L')}" fill="none" stroke="light-dark(#8A5A44,#D9A98A)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '<span class="soft petit bas">Ajoute un relevé pour voir la courbe.</span>'}` : `${ic('plus')}<b class="bas">Entre une première mesure, ton avatar s’ajuste</b>`}</button>`}
  <section class="tu x4"><div class="ligne"><h2 class="g">Habitudes</h2><button class="btn b2" id="t-hab">Tout voir</button></div><div class="coches">${H.map(x => `<button data-h="${x.id}" aria-pressed="${!!h[x.id]}"><span class="rd">${ic('ok')}</span>${x.n}</button>`).join('')}</div></section></div></div>`;
  chambre($('#p'), 'repos', { auto: 1, angles: [0, 1, 2], marge: () => ({ h: 26, b: (document.querySelector('.hero .carte')?.offsetHeight || 150) + 14 }) });
  const va = x => () => { vue = x; ouvrir(); }, re = () => { sauver(); const y = scrollY; aujourdhui(); scrollTo(0, y); };
  $('#go').onclick = () => B ? jouer() : detail(n); $('#t-mont').onclick = va('mont'); $('#t-ext').onclick = va('ext'); if ($('#t-jeune')) $('#t-jeune').onclick = versJeune('auj'); $('#t-hab').onclick = va('hab'); if (rec) $('#t-rec').onclick = () => recette(rec.id);
  if ($('#t-corps')) $('#t-corps').onclick = () => { va('moi')(); if (!der) $('#mesurer')?.click(); }; if ($('#t-bib')) $('#t-bib').onclick = () => { va('moi')(); $('#biblio').click(); };
  if (!p.cibles) { $('#cib-oui').onclick = () => reglerCibles(re); $('#cib-non').onclick = () => { p.cibles = []; re(); toast('Tu peux changer d’avis dans Moi'); }; }
  if ($('#t-pas')) $('#t-pas').onclick = va('pas'); brancherConseil(re);
  $('#t-marche').onclick = () => { if (Object.keys(S.pas).length) return importerPas(re); const o = S.hab[k] || {}; S.hab[k] = { ...o, marche: (o.marche || 0) + 10 }; re(); toast('10 minutes ajoutées'); };
  app.querySelectorAll('.coches [data-h]').forEach(b => b.onclick = () => { const o = S.hab[k] || {}, on = !o[b.dataset.h]; S.hab[k] = { ...o, [b.dataset.h]: on ? 1 : 0 }; b.setAttribute('aria-pressed', on); if (on) son(700, .08); sauver(); });
}

/* ---------- Séance ---------- */
let eveil = null;
const garderEcran = async on => { try { if (on) eveil = await navigator.wakeLock?.request('screen'); else { await eveil?.release(); eveil = null; } } catch {} };
document.addEventListener('visibilitychange', () => { if (!jeu) return; if (document.hidden) pauser('auto'); else { garderEcran(true); if (jeu.pause === 'auto' && !dlg.open) reprendre(); } });
/* Mains libres : tout s'enchaîne seul, sauf réglage contraire */
const RYTHMES = { lent: 1.35, normal: 1.12, vif: .95 };
const auto = () => S.regl.auto !== false, place = () => S.regl.place || 15, rythme = () => RYTHMES[S.regl.rythme] || RYTHMES.normal;
function pauser(q) { if (!jeu?.fin || jeu.pause) return; jeu.reste = jeu.fin - Date.now(); jeu.pause = q; if (jeu.g) jeu.g.pause = true; taire(); jeu.maj?.(); }
function reprendre() { if (!jeu?.pause) return; jeu.fin = Date.now() + jeu.reste; jeu.pause = false; if (jeu.g) jeu.g.pause = false; jeu.maj?.(); }
const plusTemps = () => { if (!jeu?.fin) return; if (jeu.pause) jeu.reste += 15000; else jeu.fin += 15000; jeu.tot += 15; };

/* Commandes vocales : le téléphone transcrit, on ne garde que quelques mots simples */
const ORDRES = [['repete', /\b(repete|conseils?|explique)\b/], ['attends', /\b(attends?|encore|plus de temps)\b/], ['reprends', /\b(reprends?|reprendre|continue|c est parti|demarre)\b/], ['pause', /\b(pause|stop)\b/], ['suivant', /\b(fini|finie|finit|termine|suivant|suivante|c est bon)\b/]];
const ordreDe = t => { const m = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(-4).join(' '); return (ORDRES.find(o => o[1].test(m)) || [])[0]; };
const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
const oreille = { on: false, dernier: 0,
  lance(suite, rate) {
    this.stop(); if (!Reco) return rate?.('absent'); this.on = true; this.suite = suite; this.rate = rate; mixer();
    const x = this.r = new Reco(); x.lang = 'fr-FR'; x.continuous = true; x.interimResults = true;
    x.onstart = () => { this.pret = true; majMic(); };
    x.onresult = e => { if (x !== this.r || parle() || Date.now() - this.dernier < 1500) return; const t = e.results[e.results.length - 1][0].transcript, o = ordreDe(t), n = t.match(/\d+/); if (!o && !n) return; if (this.suite(o, n && +n[0]) === false) return; this.dernier = Date.now(); try { x.abort(); } catch {} };
    x.onerror = e => { if (x === this.r && ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) { const f = this.rate; this.stop(); f?.(e.error); } };
    x.onend = () => { if (x === this.r && this.on) setTimeout(() => { if (x === this.r && this.on && !document.hidden) try { x.start(); } catch {} }, 250); };
    try { x.start(); } catch { this.stop(); rate?.('refus'); }
  },
  stop() { const x = this.r; this.on = this.pret = false; this.r = null; try { x?.abort(); } catch {} } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && oreille.on) try { oreille.r.start(); } catch {} });
const majMic = () => { const e = $('#mic'); if (e) e.hidden = !(oreille.on && oreille.pret); };
const ecouter = () => { if (S.regl.micro) oreille.lance(ordre, () => { S.regl.micro = false; mixer(); sauver(); majMic(); toast('Micro indisponible, la séance s’enchaîne toute seule'); }); };
function ordre(o, n) {
  if (!jeu || dlg.open) return false;
  if (jeu.ph === 'res') { if (n != null && n <= 60) { jeu.note(n); return; } if (o === 'suivant') { $('#act').click(); return; } return false; }
  if (!o || jeu.ph === 'fin') return false;
  if (o === 'pause') pauser('main'); else if (o === 'attends') { if (jeu.ph === 'go') return false; plusTemps(); } else if (o === 'repete') jeu.redire?.();
  else if (o === 'reprends') { if (jeu.pause) reprendre(); else if (jeu.ph !== 'go' || !jeu.fin) jeu.suite?.(); else return false; }
  else if (jeu.pause) return false; else jeu.suite?.();
  toast({ pause: 'En pause', attends: '15 secondes de plus', repete: 'Je répète', reprends: 'On y va', suivant: 'Compris' }[o]);
}
function demarrer(n, court) { const blocs = seance(n, S, court); S.cur = { n, court, blocs, i: 0, k: 0, cote: 0, min: duree(blocs, S) }; sauver(); jouer(); }
function jouer() { if (dlg.open) dlg.close(); nav.hidden = true; son(1, .01); jeu = { ph: 'go', fin: 0, reste: 0, pause: false }; garderEcran(true); scrollTo(0, 0); ecouter(); bloc(); boucle(); }
function quitter() { jeu = null; oreille.stop(); mixer(); garderEcran(false); taire(); vue = 'auj'; ouvrir(); }
let tic;
function boucle() { clearInterval(tic); tic = setInterval(() => { if (!jeu) return clearInterval(tic); if (jeu.pause || !jeu.fin) return; const r = (jeu.fin - Date.now()) / 1000, a = Math.ceil(r); if (a !== jeu.aff) { jeu.aff = a; if (a <= 3 && a > 0) { son(620, .09); if (!calme) document.querySelector('#tps')?.animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); } const e = $('#tps'); if (e) e.textContent = Math.max(0, a); } const j = $('#jg'); if (j) j.style.transform = `scaleX(${Math.max(0, r / jeu.tot)})`; jeu.tic?.(jeu.tot - r); if (r <= 0) { jeu.fin = 0; const f = jeu.apres; son(920, .25); try { navigator.vibrate?.(180); } catch {} f(); eclat(); } }, 100); }
const minuteur = (s, apres) => { jeu.tot = s; jeu.fin = Date.now() + s * 1000; jeu.apres = apres; jeu.aff = null; jeu.pause = false; jeu.tic = null; };
function cadre(b, scene, corps) {
  const C = S.cur; zone(C.n);
  app.innerHTML = `<section class="jeu"><div class="piece"><div id="p" class="p3"></div></div><div class="qhaut"><button class="rond" id="q" aria-label="Quitter, la séance reste en mémoire">${ic('croix')}</button><div class="barres" role="img" aria-label="Bloc ${C.i + 1} sur ${C.blocs.length}">${C.blocs.map((_, i) => `<i class="${i < C.i ? 'f' : i === C.i ? 'c' : ''}"></i>`).join('')}</div><button class="rond" id="mus" aria-label="Réglages de séance">${ic('musique')}</button></div>
  <p class="geste" id="geste">${scene}</p><div class="jbas">${corps}<p class="soft petit" id="mic" hidden>Je t’écoute : « fini », « pause », « reprends », « attends », « répète ».</p></div></section>`;
  const f = $('.jeu'), k = $('.jbas'), m = () => f.style.setProperty('--b', k.offsetHeight + 10 + 'px'); m(); if (window.ResizeObserver) new ResizeObserver(m).observe(k); f.style.setProperty('--h', '116px');
  $('#q').onclick = () => { toast('Séance gardée en mémoire'); sauver(); quitter(); }; $('#mus').onclick = () => { pauser('auto'); sons(); }; majMic();
}
/* Où en est l’effort : le visage du guide s’en sert */
const effort = () => { if (!jeu || jeu.ph === 'place') return {}; if (jeu.ph === 'repos') return { repos: 1, depuis: jeu.fin ? jeu.tot - (jeu.fin - Date.now()) / 1000 : 9 }; const b = S.cur?.blocs[S.cur.i]; return { fatigue: !b ? 0 : b.s ? (jeu.fin ? 1 - (jeu.fin - Date.now()) / 1000 / jeu.tot : 0) : (jeu.g?.reps || 0) / (b.r || 10) }; };
const scene3 = (id, o = {}) => chambre($('#p'), id, { auto: 1, humeur: effort, marge: () => { const k = document.querySelector('.jbas'), l = innerWidth >= 900 && innerHeight >= 600; return l ? { h: 118, b: 24, d: 430 } : { h: 116, b: (k?.offsetHeight || 300) + 14 }; }, ...o });
const inter = (id, on, t, d) => `<label class="lien"><span class="g">${t}<br><span class="soft petit" style="font-weight:400">${d}</span></span><input class="inter" type="checkbox" role="switch" id="${id}" ${on ? 'checked' : ''}></label>`;
const choix = (k, t, L, v) => `<p class="petit"><b>${t}</b></p><div class="seg" role="group" aria-label="${t}">${L.map(([a, b]) => `<button data-rg="${k}" data-v="${a}" aria-pressed="${a === v}">${b}</button>`).join('')}</div>`;
/* Essai du micro : on ne garde les commandes vocales que si elles marchent sur cet appareil */
function essaiMicro() {
  const E = $('#mic-e'), sw = $('#sw-mic'); let delai;
  const non = (h, t) => { clearTimeout(delai); oreille.stop(); S.regl.micro = false; mixer(); sauver(); if (!E.isConnected) return; sw.checked = false; E.innerHTML = `<h3>${h}</h3><p class="petit">${t}</p>`; };
  E.hidden = false; taire(); S.regl.micro = true; E.innerHTML = '<h3>Autorise le micro, puis dis « fini »</h3><p class="petit">C’est ton téléphone qui transcrit, via Apple ou Google selon l’appareil. Cairn n’enregistre rien.</p>';
  delai = setTimeout(() => non('Je n’entends rien', 'Souvent, l’iPhone n’autorise pas la reconnaissance vocale dans une appli ajoutée à l’écran d’accueil. L’enchaînement automatique, lui, marche sans micro.'), 20000);
  oreille.lance(o => { if (!E.isConnected) { clearTimeout(delai); oreille.stop(); return false; } if (o !== 'suivant') return false; clearTimeout(delai);
    E.innerHTML = '<h3>C’est entendu. Ta musique joue toujours ?</h3><div class="ligne"><button class="btn b2 g" id="mo">Oui, ou pas de musique</button><button class="btn b2 g" id="mn">Non, elle s’est arrêtée</button></div>';
    $('#mo').onclick = () => { oreille.stop(); S.regl.micro = true; sauver(); E.innerHTML = '<h3>Commandes vocales prêtes</h3><p class="petit">Le micro ne s’ouvre que pendant la séance.</p>'; if (jeu) ecouter(); };
    $('#mn').onclick = () => non('Commandes vocales coupées', 'Sur ton téléphone, le micro arrête la musique. J’ai gardé la musique : la séance s’enchaîne toute seule.'); },
    e => non(e === 'absent' ? 'Pas de reconnaissance vocale ici' : 'Micro refusé', 'Dans l’appli ajoutée à l’écran d’accueil, l’iPhone peut bloquer cette fonction. L’enchaînement automatique marche sans micro.'));
  dlg.addEventListener('close', () => { clearTimeout(delai); if (E.querySelector('h3')?.textContent !== 'Commandes vocales prêtes') { S.regl.micro = false; mixer(); sauver(); oreille.stop(); } }, { once: true });
}
function sons() {
  ouvrirDlg(`<div style="padding-right:52px"><h2>Réglages de séance</h2><p class="soft" style="margin-top:6px">Lance ta playlist, puis reviens ici. Cairn ne met rien en pause de son côté.</p></div>
  <a class="btn" href="${PLAYLIST}" target="_blank" rel="noopener">${ic('musique')}Ouvrir ma playlist Run &amp; muscu</a>
  ${inter('sw-auto', auto(), 'Enchaînement automatique', 'Compte à rebours, départ, reps et repos se suivent sans toucher le téléphone.')}
  <div id="r-auto" ${auto() ? '' : 'hidden'} style="display:grid;gap:8px">${choix('place', 'Temps pour changer de position', [[10, '10 s'], [15, '15 s'], [25, '25 s']], place())}${choix('rythme', 'Rythme des répétitions', [['lent', 'Tranquille'], ['normal', 'Normal'], ['vif', 'Vif']], S.regl.rythme || 'normal')}</div>
  <div style="border-top:1px solid var(--line)">${inter('sw-vx', S.regl.voix, 'Voix du coach', 'Placement, geste et muscle qui travaille. Ta musique peut baisser pendant qu’elle parle.')}</div>
  <div id="r-voix" ${S.regl.voix ? '' : 'hidden'}>${choix('cons', 'Conseils parlés', [['prog', 'De moins en moins'], ['tous', 'Toujours'], ['non', 'Aucun']], S.regl.cons || 'prog')}</div>
  <div style="border-top:1px solid var(--line)">${inter('sw-mic', S.regl.micro, 'Commandes vocales', 'Dis « fini », « pause », « reprends », « attends » ou « répète ».')}</div><div class="note" id="mic-e" hidden></div>
  <div style="border-top:1px solid var(--line)">${inter('sw-son', S.regl.son, 'Bips du minuteur', 'Coupés, ils sont remplacés par un éclair sur les bords de l’écran.')}</div>
  <div class="note" id="essai"></div>`, () => {
    $('#sw-son').onchange = e => { S.regl.son = e.target.checked; sauver(); son(); etat(); }; $('#sw-vx').onchange = e => { S.regl.voix = e.target.checked; $('#r-voix').hidden = !S.regl.voix; sauver(); if (S.regl.voix) dire('La voix est activée'); else taire(); };
    $('#sw-auto').onchange = e => { S.regl.auto = e.target.checked; $('#r-auto').hidden = !S.regl.auto; sauver(); };
    $('#sw-mic').onchange = e => { if (e.target.checked) essaiMicro(); else { S.regl.micro = false; oreille.stop(); mixer(); sauver(); $('#mic-e').hidden = true; } };
    dlg.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => { const k = b.dataset.rg; S.regl[k] = k === 'place' ? +b.dataset.v : b.dataset.v; sauver(); dlg.querySelectorAll(`[data-rg=${k}]`).forEach(z => z.setAttribute('aria-pressed', z === b)); });
    const E = $('#essai'), trois = () => { [0, .5, 1].forEach(q => son(620, .09, q)); son(920, .25, 1.5); };
    const jouerTest = () => { try { actx?.close(); } catch {} actx = null; S.regl.son = true; $('#sw-son').checked = true; mixer(); trois();
      E.innerHTML = `<h3>Essai ${(S.regl.mix || 0) + 1} sur ${MIX.length} : ta musique joue toujours ?</h3><div class="ligne"><button class="btn b2 g" id="oui3">Oui, et j’entends les bips</button><button class="btn b2 g" id="non3">Non, elle s’arrête</button></div><button class="btn b2" id="muet3">Je n’entends aucun bip</button>`;
      $('#oui3').onclick = () => { S.regl.mixOk = 1; sauver(); etat(); }; $('#muet3').onclick = () => { E.innerHTML = `<h3>Sors ton iPhone du mode silencieux</h3><p class="petit">Dans ce mode, il coupe les sons des pages web mais pas ta musique. Change-le avec le bouton sur le côté ou dans le centre de contrôle, puis réessaie.</p><button class="btn b2" id="tst">Réessayer</button>`; $('#tst').onclick = jouerTest; };
      $('#non3').onclick = () => { const m = (S.regl.mix || 0) + 1; if (m < MIX.length) { S.regl.mix = m; E.innerHTML = `<h3>Relance ta musique, on essaie autrement</h3><p class="petit">Reviens ici quand elle joue.</p><button class="btn b2" id="tst">Essai suivant</button>`; $('#tst').onclick = jouerTest; } else { S.regl.mix = 0; S.regl.son = false; S.regl.mixOk = 0; $('#sw-son').checked = false; E.innerHTML = `<h3>Ton iPhone refuse le mélange</h3><p class="petit">J’ai coupé les bips pour protéger ta musique. L’éclair visuel les remplace pendant la séance.</p>`; } sauver(); }; };
    const etat = () => { E.innerHTML = S.regl.mixOk && S.regl.son ? `<h3>Bips réglés</h3><p class="petit">Les bips passent par-dessus ta musique. Garde le mode silencieux désactivé pour les entendre.</p><button class="btn b2" id="tst">Refaire l’essai</button>` : `<h3>Tester avec ta musique</h3><p class="petit">Mets un morceau, puis lance quatre bips. Si la musique s’arrête, Cairn essaie une autre façon de les jouer et garde la bonne.</p><button class="btn b2" id="tst">${ic('son')}Lancer les bips</button>`; $('#tst').onclick = () => { if (!S.regl.mixOk) S.regl.mix = S.regl.mix || 0; jouerTest(); }; }; etat();
  });
}
const eclat = () => { const j = $('.jeu'); if (!j || S.regl.son) return; j.classList.remove('eclat'); void j.offsetWidth; j.classList.add('eclat'); };
function bloc(direct) {                            // un mouvement à faire ; direct = on est déjà en place
  const C = S.cur, b = C.blocs[C.i]; if (!b) return bravo();
  const x = EXOS[b.id], ech = b.p && !ECHELLES[b.p].tourne ? echelle(b.p, S.profil) : null, pos = ech ? ech.indexOf(b.id) : -1, c = COACH[b.id];
  const attente = auto() && direct !== 1, dit = direct === 1 ? '' : C.cote ? 'Change de côté.' : annonce(b, C.k), d = !attente ? 0 : Math.max(C.cote ? Math.max(6, Math.round(place() * .6)) : place(), dureeVoix(dit));
  jeu.fin = 0; jeu.pause = false; jeu.ph = attente ? 'place' : 'go';
  const info = b.test ? 'Compte tes levers, bras croisés' : [b.n > 1 ? `Série ${C.k + 1} sur ${b.n}` : b.g, x.uni ? (C.cote ? 'deuxième côté' : 'premier côté') : ''].filter(Boolean).join(', ');
  const but = b.s ? `<span id="tps">${b.s}</span><span style="font-size:22px"> s</span>` : `${b.r}<span style="font-size:22px"> reps</span>`;
  cadre(b, attente ? 'Mets-toi en place' : '', `<div class="ligne" style="align-items:flex-end"><div class="g"><p class="soft">${info}</p><h2>${b.test ? 'Mini-test du refuge' : x.n}</h2>${attente ? `<p class="soft" id="but">${b.s ? b.s + ' secondes' : b.r + ' reps'}, ça démarre tout seul</p>` : ''}</div><p class="gros" id="gros">${attente ? `<span id="tps">${d}</span><span style="font-size:22px"> s</span>` : but}</p></div>
    ${b.s || auto() ? '<div class="jauge"><i id="jg"></i></div>' : ''}
    <div class="ligne"><button class="btn g" id="act"></button>${auto() ? `<button class="rond d" id="pau" aria-label="Pause">${ic('pause')}</button>` : ''}<button class="rond d" id="ps" aria-label="Passer ce mouvement">${ic('passer')}</button></div>
    ${b.neuf ? `<div class="ligne"><button class="btn b2 g" id="habituel">${ic('refaire')}Mon mouvement habituel</button></div>` : ech && ech.length > 1 ? `<div class="ligne">${pos > 0 ? `<button class="btn b2 g" data-d="-1">${ic('moins')}Plus facile</button>` : ''}${pos < ech.length - 1 ? `<button class="btn b2 g" data-d="1">${ic('plus')}Plus dur</button>` : ''}</div>` : ''}
    ${conseils(b)}<p class="soft petit">${C.n < 3 && C.i === 0 ? 'Douleur dans la poitrine, vertige ou douleur vive : arrête-toi. ' : ''}${x.x}</p>`);
  jeu.g = scene3(b.id, { onPhase: l => { const g = $('#geste'); if (g && l && jeu?.ph !== 'place') g.textContent = l; }, onRep: r => { if (b.r && r && r <= b.r && jeu?.ph === 'go' && !jeu.fin) { son(430, .05); } } }); jeu.g.mirror(C.cote);
  if (calme) { $('#p').onclick = () => jeu.g.pause = !jeu.g.pause; }
  const act = $('#act'), pau = $('#pau'), lib = (i, t) => act.innerHTML = ic(i) + t;
  const passe = () => { noterVu(S, b.id); jeu.fin = 0; son(780, .15); fait(); };
  const lance = () => {
    jeu.ph = 'go'; noterVu(S, b.id); const g = jeu.g, r = $('#geste'), vieux = $('#but'), rappel = !C.k && !C.cote && c && niveauConseil(S, b.id) === 0 && !b.test ? c.e : ''; vieux?.remove(); if (r) r.textContent = ''; $('#gros').innerHTML = but;
    g.pause = false; g.zero(); let ditE = 0;
    const milieu = e => { if (rappel && !ditE && e > Math.max(4, jeu.tot * .4) && !parle()) { ditE = 1; dire(rappel); } };
    if (b.s) { minuteur(b.s, fait); jeu.tic = milieu; }
    else {
      const cyc = g.total / (!x.cyc && g.k.length > 2 ? 2 : 1) * rythme(); let n = 0; g.vit = 1 / rythme();
      $('#gros').innerHTML = `<span id="cpt">0</span><span style="font-size:22px"> / ${b.r}</span>`;
      minuteur(b.r * cyc + 4, fait);
      jeu.tic = e => { milieu(e); const m = Math.min(b.r, Math.floor(e / cyc)); if (m === n) return; n = m; const q = $('#cpt'); if (q) q.textContent = m; if (m === b.r) { const w = $('#geste'); if (w) w.textContent = 'Termine tranquillement'; g.pause = true; if (!parle()) dire('Termine tranquillement.'); } else { son(430, .05); if (m === b.r - 1 && !parle()) dire('Encore une.'); } };
    }
    jeu.maj();
  };
  jeu.suite = () => { if (jeu.ph === 'place' || (b.s && !jeu.fin)) { jeu.fin = 0; taire(); son(880, .2); lance(); } else passe(); };
  jeu.redire = () => { const t = c && !b.test ? `${c.p} ${c.f} ${c.m} ${c.e}` : ''; dire(t); if (jeu.ph === 'place' && jeu.fin) { const m = dureeVoix(t) * 1000 - (jeu.pause ? jeu.reste : jeu.fin - Date.now()); if (m > 0) { if (jeu.pause) jeu.reste += m; else jeu.fin += m; jeu.tot += m / 1000; } } };
  jeu.maj = () => {
    const p = jeu.pause; if (pau) { pau.innerHTML = ic(p ? 'play' : 'pause'); pau.setAttribute('aria-label', p ? 'Reprendre' : 'Pause'); }
    if (jeu.ph === 'place') lib('play', b.test ? 'Lancer 30 secondes' : 'C’est parti'); else if (!b.s) lib('ok', 'Série finie'); else if (!jeu.fin) lib('play', b.test ? 'Lancer 30 secondes' : 'Démarrer'); else if (pau) lib('ok', 'J’ai fini'); else lib(p ? 'play' : 'pause', p ? 'Reprendre' : 'Pause');
  };
  act.onclick = () => { if (b.s && !pau && jeu.ph === 'go' && jeu.fin) return jeu.pause ? reprendre() : pauser('main'); if (b.test && jeu.ph === 'go' && jeu.fin) return; jeu.suite(); };
  if (pau) pau.onclick = () => jeu.pause ? reprendre() : pauser('main');
  if ($('#ree')) $('#ree').onclick = () => { if (!S.regl.voix) { S.regl.voix = true; sauver(); } jeu.redire(); };
  $('#ps').onclick = () => { jeu.fin = 0; C.i++; C.k = 0; C.cote = 0; sauver(); bloc(); };
  if ($('#habituel')) $('#habituel').onclick = () => { const a = S.appris; S.appris = {}; const nv = choisir(b.p, S, C.n); S.appris = a; C.blocs[C.i] = { ...nv, g: b.g, n: b.n }; C.cote = 0; sauver(); bloc(); };
  app.querySelectorAll('[data-d]').forEach(z => z.onclick = () => { S.niv[b.p] = Math.max(0, pos + +z.dataset.d + (z.dataset.d < 0 ? .5 : 0)); const nv = choisir(b.p, { ...S, appris: {} }, C.n); C.blocs[C.i] = { ...nv, g: b.g, n: b.n }; C.cote = 0; sauver(); bloc(); toast(+z.dataset.d < 0 ? 'Version plus douce, retenue pour la suite' : 'Un cran au-dessus'); });
  jeu.maj(); if (dit) dire(dit);
  if (attente) minuteur(d, lance); else if (auto()) lance(); else if (b.s && C.cote) { act.innerHTML = 'Change de côté'; setTimeout(() => { if (jeu && act.isConnected && !jeu.fin) lance(); }, 4000); }
}
/* Ce que la voix annonce avant une série, et les mêmes repères à lire */
const annonce = (b, k, suite) => { const x = EXOS[b.id]; if (b.test) return 'Mini-test. Lève-toi et rassieds-toi autant de fois que possible en trente secondes, bras croisés. Compte tes levers.'; return `${k ? `Série ${k + 1}.` : `${suite ? 'Ensuite, ' : ''}${x.n}. ${b.s ? b.s + ' secondes' : b.r + ' répétitions'}${x.uni ? ' par côté' : ''}.`} ${consignes(S, b, k)}`.trim(); };
const conseils = b => { const c = COACH[b.id], x = EXOS[b.id]; return c && !b.test ? `<div class="ligne"><b class="g">Comment faire</b><button class="btn b2" id="ree" style="min-height:44px;padding-inline:16px">${ic('son')}Écouter</button></div><ul class="conseils">${[c.p, c.f].map(q => `<li>${ic('ok')}<span>${q}</span></li>`).join('')}<li>${ic('coeur')}<span><b>${c.m}</b></span></li></ul>` : `<ul class="conseils">${x.q.map(q => `<li>${ic('ok')}${q}</li>`).join('')}</ul>`; };
function fait() {
  const C = S.cur, b = C.blocs[C.i], x = EXOS[b.id];
  if (b.test) return resultat();
  if (x.uni && !C.cote) { C.cote = 1; sauver(); return bloc(); }
  C.cote = 0; C.k++; const change = C.k >= b.n; if (change) { C.i++; C.k = 0; } sauver();
  const s = C.blocs[C.i]; if (!s) return bravo();
  if (b.g === 'La montée') repos(s, !change); else pret(s);
}
function pret(s) { repos(s, false, auto() ? place() : 8); }
function repos(s, meme, d0 = REPOS(S)) {
  const C = S.cur, x = EXOS[s.id], long = d0 >= REPOS(S), texte = annonce(s, C.k, 1), dit = (long ? 'Repos. ' : '') + texte, d = Math.max(d0, dureeVoix(dit)); jeu.ph = 'repos'; jeu.fin = 0; jeu.pause = false;
  cadre(s, long ? 'Récupère' : 'On enchaîne', `<div class="ligne" style="align-items:flex-end"><div class="g"><p class="soft">${meme ? 'Série suivante' : 'Ensuite'}</p><h2>${s.test ? 'Mini-test du refuge' : x.n}</h2><p class="soft">${dose(s)}. Matériel : ${x.kit}.</p></div><p class="gros"><span id="tps">${d}</span><span style="font-size:22px"> s</span></p></div><div class="jauge"><i id="jg"></i></div>
  <div class="ligne"><button class="btn g" id="act">C’est parti</button>${auto() ? `<button class="rond d" id="pau" aria-label="Pause">${ic('pause')}</button>` : ''}<button class="btn b2" id="p15">+15 s</button></div>${meme ? `<p>${TIPS[(C.n * 3 + C.i + C.k) % TIPS.length]}</p>` : conseils(s)}`);
  jeu.g = scene3(s.id); minuteur(d, () => bloc(1)); dire(dit);
  let prevenu = d < 25; if (long && auto()) jeu.tic = e => { if (!prevenu && jeu.tot - e <= 10) { prevenu = true; son(520, .1); son(520, .1, .18); const g = $('#geste'); if (g) g.textContent = 'Mets-toi en place'; if (!parle()) dire('Mets-toi en place.'); } };
  jeu.suite = () => { jeu.fin = 0; taire(); bloc(1); }; jeu.redire = () => { const c = COACH[s.id], t = c && !s.test ? `${c.p} ${c.f} ${c.m} ${c.e}` : ''; dire(t); const m = dureeVoix(t) * 1000 - (jeu.pause ? jeu.reste : jeu.fin - Date.now()); if (m > 0) { if (jeu.pause) jeu.reste += m; else jeu.fin += m; jeu.tot += m / 1000; } };
  jeu.maj = () => { const e = $('#pau'); if (e) { e.innerHTML = ic(jeu.pause ? 'play' : 'pause'); e.setAttribute('aria-label', jeu.pause ? 'Reprendre' : 'Pause'); } };
  $('#act').onclick = jeu.suite; $('#p15').onclick = plusTemps; if ($('#pau')) $('#pau').onclick = () => jeu.pause ? reprendre() : pauser('main');
  if ($('#ree')) $('#ree').onclick = () => { if (!S.regl.voix) { S.regl.voix = true; sauver(); } jeu.redire(); };
}
function resultat() {
  const C = S.cur; let v = S.tests.at(-1)?.v || 14; jeu.ph = 'res'; jeu.fin = 0; jeu.maj = jeu.suite = jeu.redire = null; dire('Combien de levers as-tu faits ?');
  cadre({}, 'Bien joué', `<h2>Combien de levers ?</h2><div class="ligne" style="justify-content:center;gap:26px"><button class="rond d" id="m" aria-label="Moins">${ic('moins')}</button><p class="gros" id="v">${v}</p><button class="rond d" id="pl" aria-label="Plus">${ic('plus')}</button></div><button class="btn w" id="act">Noter mon résultat</button>`);
  scene3('repos'); const maj = d => { v = Math.max(0, Math.min(60, v + d)); $('#v').textContent = v; }; $('#m').onclick = () => maj(-1); $('#pl').onclick = () => maj(1); jeu.note = n => { maj(n - v); setTimeout(() => $('#act')?.click(), 900); };
  $('#act').onclick = () => { const a = S.tests.at(-1); S.tests.push({ n: C.n, v, t: Date.now() }); C.i++; sauver(); if (a) toast(v > a.v ? `+${v - a.v} par rapport au dernier refuge` : 'Noté. Le corps a ses jours.'); C.blocs[C.i] ? pret(C.blocs[C.i]) : bravo(); };
}
function cairn(k, z, H = [], tombe) {
  const c = CAMPS[z], l = [112, 94, 80, 64, 48, 32], h = [25, 23, 21, 20, 18, 17]; let y = 170, s = `<ellipse cx="75" cy="171" rx="66" ry="6" fill="#5A4030" opacity=".18"/>`;
  for (let i = 0; i < 6; i++) { const w = l[i], q = h[i], x = 75 + (al(z * 7 + i) - .5) * 10; y -= q - 1; if (i >= k) { s += `<ellipse cx="${x}" cy="${y + q / 2}" rx="${w / 2}" ry="${q / 2}" fill="none" stroke="currentColor" opacity=".22" stroke-width="2" stroke-dasharray="4 5"/>`; continue; }
    const f = H[i]?.re ? ['#E9C79F', '#CFA878'] : i % 2 ? [c.c, c.c2] : [c.c2, c.c], d = `M${x - w / 2} ${y + q * .6}Q${x - w / 2} ${y} ${x - w * .2} ${y}L${x + w * .25} ${y + 1}Q${x + w / 2} ${y + 2} ${x + w / 2} ${y + q * .62}Q${x + w * .45} ${y + q} ${x + w * .2} ${y + q}H${x - w * .25}Q${x - w / 2} ${y + q} ${x - w / 2} ${y + q * .6}Z`;
    s += `<g class="${tombe && i === k - 1 ? 'tombe' : ''}"><path d="${d}" fill="${f[0]}"/><path d="M${x - w * .32} ${y + 5}Q${x - w * .1} ${y + 2} ${x + w * .12} ${y + 4}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45" fill="none"/></g>`; }
  return `<svg viewBox="0 0 150 180" role="img" aria-label="Cairn de ${k} pierres sur 6">${s}</svg>`;
}
function bravo() {
  const C = S.cur; jeu.fin = 0; jeu.ph = 'fin'; oreille.stop(); clearInterval(tic); garderEcran(false); zone(C.n);
  [523, 659, 784, 1047].forEach((f, i) => son(f, .22, i * .11)); dire('Bravo, étape terminée');
  app.innerHTML = `<section class="fin"><div class="piece"><div id="p" class="p3"></div></div><div class="qbas">${cairn(C.n % 6 + 1, campDe(C.n), S.hist.slice(C.n - C.n % 6), true)}<h1>${C.n % 6 === 5 ? CAMPS[campDe(C.n)].e[5] + ' !' : 'Une pierre de plus.'}</h1><p>Étape ${C.n + 1} terminée, tu es à ${altitude(C.n + 1).toLocaleString('fr-FR')} m.</p><h3>C’était comment ?</h3>
  <div class="ress"><button data-r="facile">Facile</button><button data-r="bien">Juste bien</button><button data-r="dur">Trop dur</button></div><p class="petit">Ta réponse règle la prochaine séance.</p></div></section>`;
  chambre($('#p'), calme ? 'salut' : 'victoire', { auto: 1, angles: [0, 1, 2], marge: { h: 40, b: 50 } }); scrollTo(0, 0);
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    finir(S, b.dataset.r, C); const c = CAMPS[campDe(C.n)], ref = C.n % 6 === 5, re = S.hist.at(-1).re;
    if (ref) { S.regl.tenue = c.ten; if (c.acc) S.regl.acc = c.acc; }
    sauver(); jeu = null; if (ref || re) recompense(C.n, ref, re); else { toast({ facile: 'On monte d’un cran la prochaine fois', bien: 'Parfait, on continue comme ça', dur: 'Compris, la prochaine sera plus douce' }[b.dataset.r]); vue = 'mont'; ouvrir(); }
  });
}
function recompense(n, ref, re) {
  const c = CAMPS[campDe(n)], t = S.tests;
  app.innerHTML = `<section class="fin"><div class="piece"><div id="p" class="p3"></div></div><div class="qbas"><h1>${n % NB === NB - 1 ? 'Tu es au sommet.' : ref ? `${c.gain} est à toi.` : 'Te revoilà.'}</h1><p style="max-width:40ch">${n % NB === NB - 1 ? 'Trente-six séances. Tu fais maintenant partie des gens qui font du sport. Une nouvelle expédition commence, en gardant ton niveau.' : ref ? `Prochain camp : ${CAMPS[campDe(n + 1)].n}. ${CAMPS[campDe(n + 1)].d}` : 'Revenir après une pause, c’est la partie la plus difficile. Ta pierre est dorée pour t’en souvenir.'}</p>${ref && t.length > 1 ? `<p><b>Mini-test : ${t[0].v} levers au premier refuge, ${t.at(-1).v} aujourd’hui.</b></p>` : ''}<button class="btn" id="go">Continuer</button></div></section>`;
  chambre($('#p'), 'victoire', { auto: 1, angles: [0, 1, 2], marge: { h: 40, b: 50 } }); $('#go').onclick = () => { vue = 'mont'; ouvrir(); };
}

/* ---------- Cuisine ---------- */
function plat(r) {                                 // assiette dessinée à partir des ingrédients
  const C = { corail: '#F08A3C', verte: '#6B7A3A', riz: '#FFF8E6', pates: '#E9B95A', semoule: '#F2D37A', nouilles: '#F0C869', tortilla: '#EFCB8F', pois: '#E3B25C', rouge: '#9C2F2B', mais: '#FFD23F', tomate: '#E2452B', thon: '#D9A08F', sardine: '#8FA5B3', oeuf: '#FFFFFF', tofu: '#F7EBD3', poulet: '#E0A868', blanc: '#FFFFFF', carotte: '#F57B20', pdt: '#F1CF75', epinard: '#2F7D45', brocoli: '#3F9A4C', petits: '#6CBF4B', wok: '#5DA848' };
  const k = Object.keys(r.i).filter(x => C[x]), g = al(r.n.length * 3.3); let s = `<circle cx="33" cy="33" r="32" fill="light-dark(#EADFD2,#1C1613)"/><circle cx="33" cy="33" r="30" fill="#fff"/><circle cx="33" cy="33" r="24" fill="${C[k[0]]}"/>`;
  if (k[1]) s += `<path d="M33 33L33 9A24 24 0 0 1 ${33 + 24 * Math.sin(2.6)} ${33 - 24 * Math.cos(2.6)}Z" fill="${C[k[1]]}"/>`;
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + g * 6, d = 5 + i * 1.9, c = C[k[2 + i % Math.max(1, k.length - 2)]] || C[k[0]]; s += `<circle cx="${33 + d * Math.cos(a)}" cy="${33 + d * Math.sin(a)}" r="3.600" fill="${c}"/>`; }
  if (r.i.oeuf) s += `<ellipse cx="27" cy="38" rx="10" ry="8.500" fill="#fff"/><circle cx="27" cy="38" r="4.500" fill="#FFB52E"/>`;
  return `<svg class="plat" viewBox="0 0 66 66" aria-hidden="true">${s}</svg>`;
}
const image = r => PHOTOS[r.id] ? `<img class="plat" src="img/plats/${r.id}.jpg" alt="" loading="lazy" decoding="async">` : plat(r);
const infos = r => `${r.t} min, ${r.prot} g de protéines<br>${euro(prixPortion(r))} la portion`;
const lienCarrefour = a => 'https://www.carrefour.fr/s?q=' + encodeURIComponent((a.s || a.n).replace(/’/g, ' ').toLowerCase());
const qte = (x, u) => (x >= 10 ? Math.round(x / 5) * 5 : Math.round(x * 4) / 4).toLocaleString('fr-FR') + (u ? ' ' + u : '');
const platDuSoir = (menu, R) => { const P = menu.flatMap(m => Array(m.n).fill(m.id)); return RECETTES.find(r => r.id === P[(new Date().getDay() + 6) % 7 % Math.max(1, P.length)]) || R[0]; };
/* Un menu gardé d’une ancienne version peut citer des recettes qui ne sont plus proposées : on en compose un neuf */
const menuAJour = (p, c, R) => { if (c.menu?.length && c.menu.every(m => R.some(r => r.id === m.id))) return false; if (c.menu) c.pris = {}; c.menu = composer(p, c.repas, c.pdj, c.graine, c.placard); return true; };
function cuisine() {
  const p = S.profil, c = S.courses; zone(etape()); c.repas ??= 10; c.pdj ??= true; c.graine ??= 1; c.placard ??= {}; c.pris ??= {};
  const { R, P } = recettesOk(p), pdj = c.pdj ? P[0] : null;
  if (menuAJour(p, c, R)) sauver();
  const { L, total } = liste(c.menu, pdj, c.placard), ray = ['Fruits et légumes', 'Frais', 'Surgelés', 'Épicerie'], reste = L.filter(x => !x.placard && !c.pris[x.k]);
  const prot = p.kg && p.age !== 'ado' && !p.sante.length;
  const pc = Math.min(1, total / p.budget), soir = platDuSoir(c.menu, R);
  app.innerHTML = `<div class="page"><header class="tete"><h1>Cuisine</h1></header><div class="bento">
  <section class="tu x4 hero"><div class="piece"><div id="p" class="p3"></div></div>${soir ? `<div class="carte"><div><p class="soft petit">Au menu ce soir</p><h2>${soir.n}</h2><p class="soft petit" style="margin-top:3px">${soir.t} min, ${soir.prot} g de protéines, ${euro(prixPortion(soir))}</p></div><button class="btn w" id="ce-soir">${ic('cuisine')}Voir la recette</button></div>` : ''}</section>
  <section class="tu x2 petrole"><p class="titre">Courses de la semaine, estimation</p><p class="num" style="font-size:56px"><span data-cpt="${total.toFixed(2)}" data-dec="2">${total.toFixed(2).replace('.', ',')}</span><small>€</small></p><div class="jauge" style="background:var(--piste)"><i style="width:${pc * 100}%;background:var(--jauge)"></i></div><p>${total > p.budget ? `C’est ${euro(total - p.budget)} au-dessus de ton budget. Essaie moins de repas, ou coche ce que tu as déjà.` : `Sous ton budget de ${p.budget} €. ${c.menu.reduce((a, m) => a + m.n, 0)} repas${pdj ? ' et 7 petits-déjeuners' : ''}, une personne.`}</p></section>
  <section class="tu x2 moutarde"><p class="titre">Protéines par jour</p>${prot ? `<p class="num">${Math.round(p.kg * 1.2 / 5) * 5} à ${Math.round(p.kg * 1.6 / 5) * 5}<small>g</small></p><p class="petit">À répartir sur tes repas. Le haut de la fourchette sert surtout à prendre du muscle.</p>` : `<p><b>${p.sante.length ? 'Pour les quantités, suis les conseils de ton médecin.' : 'Une source à chaque repas : œufs, légumineuses, poisson, tofu ou laitages.'}</b></p>`}<p class="petit">Dans l’assiette : une moitié de légumes, un quart de féculents, un quart de protéines. Mange à ta faim, aucune calorie à compter ici.</p></section>
  ${carteJeune()}
  <section class="tu x4"><div class="ligne"><h2 class="g">Au menu</h2><button class="btn b2" id="mel">${ic('melange')}Changer</button></div>
  <div class="seg" role="group" aria-label="Nombre de repas">${[6, 10, 14].map(n => `<button data-rep="${n}" aria-pressed="${c.repas === n}">${n} repas</button>`).join('')}</div>
  <div class="colonnes" style="gap:0 32px">${c.menu.map(m => { const r = RECETTES.find(r => r.id === m.id); return `<button class="rec" data-rec="${r.id}">${image(r)}<span><b>${r.n}</b><br><span class="soft petit">${infos(r)}</span></span><b>× ${m.n}</b></button>`; }).join('')}
  ${P[0] ? `<label class="rec" style="grid-template-columns:66px 1fr auto;cursor:pointer">${plat({ n: P[0].n, i: { semoule: 1, blanc: 1, mais: 1 } })}<span><b>${P[0].n}</b><br><span class="soft petit">Petit-déjeuner, 7 jours</span></span><input type="checkbox" id="pdj" ${c.pdj ? 'checked' : ''} style="width:26px;height:26px;accent-color:#6B7A55"></label>` : ''}</div>
  <p class="soft petit">Cuisine une fois, mange deux ou trois fois. Trois jours au frigo maximum, au-delà congèle la portion.</p></section>
  <section class="tu x4"><h2>Liste de courses</h2><button class="btn w" id="mode" ${reste.length ? '' : 'disabled'}>${ic('caddie')}Courses sur Carrefour</button>
  <div class="colonnes">${ray.map(r => { const l = L.filter(x => x.a.r === r); return l.length ? `<div><h3 style="margin-bottom:4px">${r}</h3>${l.map(x => `<div class="art ${x.placard || c.pris[x.k] ? 'off' : ''}"><input type="checkbox" id="a-${x.k}" data-p="${x.k}" ${c.pris[x.k] || x.placard ? 'checked' : ''} aria-label="${x.a.n}"><label for="a-${x.k}" class="nom"><b>${x.n > 1 ? x.n + ' × ' : ''}${x.a.n}</b><br><span class="soft petit">${x.placard ? 'Déjà chez toi' : `${qte(x.a.q, x.a.u)}${x.a.u ? '' : ' par paquet'}`}</span></label><span class="prix">${x.placard ? '0 €' : euro(x.prix)}</span><button class="mini" data-pl="${x.k}" aria-pressed="${x.placard}" aria-label="${x.a.n} : ${x.placard ? 'à acheter' : 'j’en ai déjà'}">${ic(x.placard ? 'plus' : 'moins')}</button></div>`).join('')}</div>` : ''; }).join('')}</div>
  <p class="soft petit">Coche ce qui est dans le panier. Le bouton moins retire ce que tu as déjà. À prévoir une fois : huile, un peu de beurre, sel, poivre, sucre, farine ou maïzena, bouillon cube, moutarde, vinaigre, origan, basilic, thym, cumin, paprika fumé, piment, ail en poudre.</p>
  <button class="btn b2" id="cop">${ic('copie')}Copier la liste</button></section>
  <section class="tu x4"><h3>Ce que Carrefour permet</h3><p>Carrefour France n’offre pas d’accès public au panier : aucune appli ne peut le remplir officiellement à ta place. Le mode courses ouvre donc chaque article sur carrefour.fr. Tu ajoutes, tu reviens, tu choisis ton créneau de livraison à la fin.</p><p class="petit soft">Prix estimés à partir de relevés publics de 2026 et arrondis. Le site affiche le vrai prix de ton magasin, et la livraison est en plus.</p></section>
  <section class="tu x4"><div><h2>Toutes tes recettes</h2><p class="soft petit" style="margin-top:4px">De la moins chère à la plus chère. Prix de la portion estimé, hors huile et épices.</p></div><div class="plats">${[...R].sort((a, b) => prixPortion(a) - prixPortion(b)).map(r => `<button data-rec="${r.id}">${image(r)}<span><b>${r.n}</b><br><span class="soft petit">${infos(r)}</span></span></button>`).join('')}</div></section></div></div>`;
  const g = chambre($('#p'), 'cuisine', { auto: 1, angles: [0, 1, 2], vb: '-60 -186 120 145', marge: () => ({ h: 20, b: (document.querySelector('.hero .carte')?.offsetHeight || 150) + 6 }) }), avant = cuisine.t; if (avant) { g.t = avant; g.vt = avant; } cuisine.t = 0;
  if (soir) $('#ce-soir').onclick = () => recette(soir.id);
  const re = () => { cuisine.t = g.t || 0; sauver(); const y = scrollY; cuisine(); scrollTo(0, y); };
  $('#mel').onclick = () => { c.graine++; c.menu = null; c.pris = {}; re(); };
  app.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { c.repas = +b.dataset.rep; c.menu = null; c.pris = {}; re(); });
  if ($('#pdj')) $('#pdj').onchange = e => { c.pdj = e.target.checked; re(); };
  app.querySelectorAll('[data-p]').forEach(b => b.onchange = () => { const k = b.dataset.p; if (c.placard[k]) delete c.placard[k]; else c.pris[k] = b.checked; re(); });
  app.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { const k = b.dataset.pl; if (c.placard[k]) delete c.placard[k]; else c.placard[k] = 1; re(); });
  app.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => recette(b.dataset.rec));
  $('#cop').onclick = async () => { const t = reste.map(x => `${x.n} × ${x.a.n} (${qte(x.a.q, x.a.u)})`).join('\n'); try { await navigator.clipboard.writeText(t); toast('Liste copiée'); } catch { ouvrirDlg(`<h2>Ta liste</h2><textarea rows="12" readonly>${esc(t)}</textarea>`); } };
  $('#mode').onclick = () => modeCourses(); if ($('#c-jeune')) $('#c-jeune').onclick = versJeune('cuisine');
}
function modeCourses() {
  const c = S.courses, p = S.profil, { L } = liste(c.menu, c.pdj ? recettesOk(p).P[0] : null, c.placard), A = L.filter(x => !x.placard), i = A.findIndex(x => !c.pris[x.k]);
  if (i < 0) return ouvrirDlg(`<h1 style="padding-right:52px">Tout y est.</h1><p>Ouvre ton panier, choisis la livraison à domicile et ton créneau.</p><a class="btn" href="https://www.carrefour.fr/" target="_blank" rel="noopener">${ic('lien')}Aller sur carrefour.fr</a><p class="soft petit">Le minimum de commande et les frais dépendent de ton adresse : vérifie-les avant de valider.</p>`, () => dlg.addEventListener('close', cuisine, { once: true }));
  const x = A[i];
  ouvrirDlg(`<p class="soft" style="padding-right:52px">Article ${A.filter(y => c.pris[y.k]).length + 1} sur ${A.length}</p><div class="jauge"><i style="width:${A.filter(y => c.pris[y.k]).length / A.length * 100}%"></i></div><div><h1>${x.n > 1 ? x.n + ' × ' : ''}${x.a.n}</h1><p class="soft">Vers ${qte(x.a.q, x.a.u)}${x.a.u ? '' : ' par paquet'}, environ ${euro(x.prix)}. Trie par prix au kilo et regarde les marques du magasin.</p></div>
  <a class="btn" href="${lienCarrefour(x.a)}" target="_blank" rel="noopener">${ic('lien')}Chercher sur Carrefour</a><button class="btn b2" id="pris">${ic('ok')}C’est dans le panier</button><button class="btn b2" id="deja">J’en ai déjà</button>`, () => {
    $('#pris').onclick = () => { c.pris[x.k] = true; sauver(); modeCourses(); }; $('#deja').onclick = () => { c.placard[x.k] = 1; sauver(); modeCourses(); };
    dlg.addEventListener('close', () => { if (vue === 'cuisine') { const y = scrollY; cuisine(); scrollTo(0, y); } }, { once: true });
  });
}
function recette(id) {
  const r = RECETTES.find(x => x.id === id), m = S.courses.menu?.find(x => x.id === id); let n = m?.n || 2;
  const f = PHOTOS[id], h = () => ouvrirDlg(`<div style="padding-right:52px"><h2>${r.n}</h2><p class="soft">${r.t} min, environ ${r.prot} g de protéines et ${euro(prixPortion(r))} par portion</p></div>
  ${f ? `<figure class="photo"><img src="img/plats/${id}.jpg" alt="${r.n}"><figcaption>Photo d’un plat du même genre : <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.f)}" target="_blank" rel="noopener">${esc(f.a)}</a>, <a href="https://creativecommons.org/${f.l.startsWith('CC0') ? 'publicdomain/zero/1.0' : 'licenses/' + f.l.slice(3).toLowerCase().replace(' ', '/')}/" target="_blank" rel="noopener">${f.l}</a>, recadrée</figcaption></figure>` : ''}
  ${r.u ? `<div class="source"><p><b>${r.note[0].toLocaleString('fr-FR')} sur 5</b>, ${r.note[1]} avis sur Budget Bytes${r.note[1] < 50 ? ' (peu d’avis)' : ''}</p><a class="btn b2" href="https://www.budgetbytes.com/${r.u}/" target="_blank" rel="noopener">${ic('livre')}Recette et photo d’origine</a></div>` : ''}<div class="ligne"><b class="g">${n} portion${n > 1 ? 's' : ''}</b><button class="rond d" id="m" aria-label="Une portion de moins">${ic('moins')}</button><button class="rond d" id="pl" aria-label="Une portion de plus">${ic('plus')}</button></div>
  <div>${Object.entries(r.i).map(([k, q]) => `<div class="ligne" style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="g">${ALIMENTS[k].n}</span><b>${qte(q * n, ALIMENTS[k].u.replace(' égouttés', ''))}</b></div>`).join('')}</div>
  <ol style="margin:0;padding-left:22px;display:grid;gap:8px">${r.e.map(e => `<li>${e}</li>`).join('')}</ol>${r.u ? `<p class="soft petit">D’après Budget Bytes, quantités et prix adaptés.${r.i.creme ? ' Crème d’avoine à la place de la crème de vache.' : ''}${r.ad ? ' ' + r.ad : ''}</p>` : ''}${m ? '' : `<button class="btn" id="aj">Mettre au menu, 2 portions</button>`}`, () => {
    $('#m').onclick = () => { n = Math.max(1, n - 1); h(); }; $('#pl').onclick = () => { n = Math.min(8, n + 1); h(); };
    if ($('#aj')) $('#aj').onclick = () => { S.courses.menu.push({ id, n: 2 }); sauver(); dlg.close(); if (vue === 'cuisine') cuisine(); toast('Ajouté au menu et à la liste'); };
  }); h();
}

/* ---------- Pas de l’iPhone, via Raccourcis ---------- */
/* Le raccourci copie « pas », un total par ligne, puis « date 29 déc. 2026 à 21:00 » (celle du dernier). Rend { n, d, J } ou { err }. */
const MOIS = [/^(jan)/, /^(f[ée]v|feb)/, /^mar/, /^(avr|apr)/, /^(mai|may)/, /^(juin|jun)/, /^(juil|jul)/, /^(ao[uû]|aug)/, /^sep/, /^oct/, /^nov/, /^d[ée]c/];
function lirePas(txt) {
  const t = String(txt).normalize('NFC').toLowerCase().replace(/[\u00a0\u202f\u2009]/g, ' ').trim(), x = t.match(/^pas\b\s*:?([\s\S]*?)\bdate\b\s*:?([\s\S]*)$/);
  if (!x) return { err: 'Je ne trouve pas tes pas dans ce qui est copié. Lance ton raccourci « Mes pas », puis réessaie.' };
  const B = x[1].split('\n').map(l => l.trim()).filter(l => /\d/.test(l));
  if (!B.length) return { err: 'Santé n’a renvoyé aucun pas. Vérifie que Raccourcis a le droit de lire tes pas, avec l’iPhone déverrouillé.' };
  let N = B.map(l => Math.round(parseFloat(l.match(/\d[\d ]*(?:[.,]\d+)*/)[0].replace(/ /g, '').replace(/^(\d{1,3})((?:[.,]\d{3})+)(?!\d)/, (_, a, b) => a + b.replace(/[.,]/g, '')).replace(',', '.'))));
  if (N.some(n => !(n >= 0 && n <= 100000))) return { err: 'Un de ces nombres de pas semble impossible. Vérifie ton raccourci.' };
  /* « 7 derniers jours » donne 8 totaux, le dernier pour aujourd'hui (15 pour 14 jours). Un autre compte = un jour absent : on ne devine pas les dates. */
  if ((N.length === 9 || N.length === 16) && !N.at(-1)) N.pop();
  if (N.length !== 8 && N.length !== 15) { const P = N.filter(n => n); if (P.length > 1) return { err: `J’ai reçu ${N.length} totaux au lieu de 8, je ne peux pas savoir à quels jours ils correspondent. Dans le raccourci, règle le filtre sur les 7 derniers jours et « Regrouper par » sur Jour.` }; N = [P[0] || 0]; }
  let m, a, o, j; const q = x[2];
  if (m = q.match(/(\d{4})-(\d{1,2})-(\d{1,2})/)) [, a, o, j] = m; else if (m = q.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4}|\d{2})/)) [, j, o, a] = m;
  else { let nom; if (m = q.match(/(\d{1,2})(?:er)?\s+([a-zéû]+)\.?,?\s+(\d{4})/)) [, j, nom, a] = m; else if (m = q.match(/([a-zéû]+)\.?\s+(\d{1,2}),?\s+(\d{4})/)) [, nom, j, a] = m; o = m ? MOIS.findIndex(e => e.test(nom)) + 1 : 0; }
  a = +a < 100 ? +a + 2000 : +a; const d = new Date(a, o - 1, +j), jours = Math.round((new Date().setHours(0, 0, 0, 0) - d) / 864e5);
  if (!m || !+o || d.getMonth() !== o - 1) return { err: 'Il manque la date. Dans l’action Texte du raccourci, ajoute « Date actuelle » après le mot date.' };
  if (jours < 0 || jours > 31) return { err: 'Cette copie date d’un autre moment. Relance ton raccourci, puis réessaie.' };
  return { n: N.at(-1), d: jourCle(d), J: N.map((n, i) => [jourCle(new Date(a, o - 1, +j - (N.length - 1 - i))), n]) };
}
const minPas = n => Math.round(n / 100);           // repère courant : environ 100 pas par minute de marche
/* Un ou plusieurs jours, datés un par un ou par la date du dernier. Le total d'un jour ne fait que monter : on garde le plus grand,
   ainsi réimporter ne compte rien deux fois et un premier jour coupé n'écrase pas un jour complet. */
function poserPas(txt) {
  const R = String(txt).trim().split(/\n(?=\s*pas\b)/i).map(lirePas), J = {}, C = {}; R.forEach(x => { x.J?.forEach(([d, n], i) => { J[d] = Math.max(J[d] || 0, n); if (x.J.length > 7) C[d] = !i && S.pas[d] == null; }); });
  const K = Object.keys(J), D = K.filter(d => J[d]); if (!K.length) return R[0];
  (D.length ? D : [jourCle()].filter(d => d in J)).forEach(d => { const o = S.hab[d] || {}, n = Math.max(S.pas[d] || 0, J[d]); S.pas = { ...S.pas, [d]: n }; S.hab[d] = { ...o, marche: Math.max(o.marche || 0, minPas(n)) }; }); sauver();
  S.coupe = { ...S.coupe }; Object.keys(C).forEach(d => { if (C[d]) S.coupe[d] = 1; else if (d !== Object.keys(C).sort()[0]) delete S.coupe[d]; }); if (jourCle() in J) S.pasMaj = Date.now(); else if (K.sort().at(-1) > dernierImport(S)) S.pasMaj = +new Date(K.at(-1) + 'T23:00'); sauver();
  const d = D[0], hier = new Date(); hier.setDate(hier.getDate() - 1);
  toast(D.length > 1 ? `${D.length} jours de marche à jour` : !d ? 'Aucun pas à ajouter' : `${J[d].toLocaleString('fr-FR')} pas ${d === jourCle() ? 'aujourd’hui' : d === jourCle(hier) ? 'hier' : `le ${new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`}`); return { jours: D.length };
}
async function importerPas(apres) {
  let t = null; try { t = await navigator.clipboard.readText(); } catch {}
  const x = t ? poserPas(t) : { err: 'Lance d’abord ton raccourci « Mes pas », puis colle ici ce qu’il a copié.' }; if (!x.err) return apres();
  ouvrirDlg(`<h2 style="padding-right:52px">Importer mes pas</h2><p id="perr" role="status">${x.err}</p><textarea id="pt" rows="3" aria-label="Texte copié par le raccourci" placeholder="Colle ici"></textarea><button class="btn" id="pok">Ajouter mes pas</button><button class="btn b2" id="paide">Créer le raccourci sur mon iPhone</button>`, () => {
    $('#paide').onclick = () => guidePas(apres); $('#pok').onclick = () => { const y = poserPas($('#pt').value); if (y.err) $('#perr').textContent = y.err; else { dlg.close(); apres(); } }; });
}
function guidePas(apres) {
  const L = a => `<ol style="padding-left:20px;display:grid;gap:9px;margin:8px 0 0">${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
  ouvrirDlg(`<h2 style="padding-right:52px">Relier les pas de mon iPhone</h2><p>L’appli Raccourcis lit tes pas dans Santé et les copie. Cairn les colle. Rien ne passe par un autre service. Selon ta version d’iOS, les noms peuvent changer un peu.</p>
  <div class="note"><h3>1. Le raccourci, une seule fois</h3>${L(['Ouvre <b>Raccourcis</b>, touche <b>+</b> et nomme-le <b>Mes pas</b>.', 'Ajoute <b>Rechercher des échantillons de santé</b> (Find Health Samples).', 'Type : <b>Pas</b> (Steps). Filtre : <b>Date de début</b> (Start Date) dans les <b>7 derniers jours</b>. Regrouper par (Group by) : <b>Jour</b>.', 'Ajoute <b>Texte</b> : écris <b>pas</b>, insère <b>Échantillons de santé</b> (Health Samples), écris <b>date</b>, insère <b>Date actuelle</b> (Current Date).', 'Ajoute <b>Copier dans le presse-papiers</b> (Copy to Clipboard), lance le raccourci et autorise la lecture des pas.'])}<p class="soft petit">Le résultat doit donner « pas », 8 nombres (un par jour, aujourd’hui en dernier), puis « date » et la date du jour.</p></div>
  <div class="note"><h3>2. Quand tu veux, dans Cairn</h3><p>Lance <b>Mes pas</b>, puis touche <b>Importer mes pas</b> et <b>Coller</b>. Tous les jours reçus se mettent à jour, même ceux déjà importés, sans rien compter deux fois. Une fois par semaine suffit.</p></div>
  <div class="note"><h3>3. Un rappel, si tu veux</h3><p>Dans Raccourcis, onglet <b>Automatisation</b> : <b>Heure de la journée</b>, un jour par semaine, <b>Exécuter immédiatement</b>, raccourci <b>Mes pas</b>. Ajoute <b>Afficher la notification</b> à la fin du raccourci. L’iPhone doit être déverrouillé à ce moment, sinon Santé reste fermé.</p></div>
  <p class="soft petit">Le temps de marche est estimé à 100 pas par minute. Il compte aussi les petits pas à la maison.</p><button class="btn" id="pgo">Importer mes pas</button>`, () => $('#pgo').onclick = () => importerPas(() => { if (dlg.open) dlg.close(); apres(); }));
}

/* ---------- Habitudes ---------- */
function habitudes() {
  const k = jourCle(), h = S.hab[k] || {}, z = exped(etape()) ? 5 : campDe(etape()), obj = [60, 80, 100, 120, 140, 150][z], ouv = Math.min(6, z + 2); zone(etape());
  let sem = 0; const l = lundi(); for (let i = 0; i < 7; i++) { const d = new Date(l); d.setDate(d.getDate() + i); sem += S.hab[jourCle(d)]?.marche || 0; }
  const re = () => { const y = scrollY; habitudes(); scrollTo(0, y); }, set = (id, v) => { S.hab[k] = { ...h, [id]: v }; if (id === 'marche' && !v) delete S.pas[k]; sauver(); re(); }, np = S.pas[k];
  const p = Math.min(1, sem / obj), bp = butPas(S, k), mp = moyPas(joursPas(S, k, 8));
  app.innerHTML = `<div class="page"><header class="tete"><div class="ligne"><button class="rond" id="rt" aria-label="Retour à aujourd’hui" style="background:var(--card);color:var(--ink)">${ic('retour')}</button><h1>Habitudes</h1></div></header><div class="bento">
  <section class="tu x2 petrole">${bp ? `<p class="titre">Tes pas, 7 derniers jours</p><p class="num" style="font-size:56px"><span>${fr(mp.m ?? np ?? 0)}</span><small>par jour</small></p><p>Objectif de la semaine : ${fr(bp.v)} pas par jour.</p>${miniPas(bp.v)}` : `<p class="titre">Marche de la semaine</p><p class="num" style="font-size:56px"><span data-cpt="${sem}">${sem}</span><small>min</small></p><p>Objectif du camp : ${obj} minutes. On monte par paliers vers 150.</p><div class="jauge" style="background:var(--piste)" role="img" aria-label="${Math.round(p * 100)} % de l’objectif"><i style="width:${p * 100}%;background:var(--jauge)"></i></div>`}
  <div class="ligne" style="flex-wrap:wrap;gap:8px">${[5, 10, 20].map(n => `<button class="btn b2" data-m="${n}" style="background:#fff;color:#3A2C24">+${n} min</button>`).join('')}${h.marche ? `<button class="btn b2" data-m="${-h.marche}" style="background:none;color:inherit">Effacer aujourd’hui</button>` : ''}</div>
  ${np != null ? `<p><b>${np.toLocaleString('fr-FR')} pas</b> aujourd’hui, environ ${minPas(np)} min de marche (estimé).</p>` : ''}<button class="btn b2" id="imp" style="background:#fff;color:#3A2C24">${ic('pas')}Importer mes pas</button><button class="btn b2" id="voirpas" style="background:#fff;color:#3A2C24">Voir mon historique</button><button class="lien petit" id="rel">Relier les pas de mon iPhone</button></section>
  <section class="tu x2 v2"><h2>Aujourd’hui</h2>${HABITS.slice(1).map((x, i) => i + 1 < ouv ? `<button class="hab" data-h="${x.id}" aria-pressed="${!!h[x.id]}"><svg class="ic t" viewBox="0 0 24 24" aria-hidden="true">${ICONES[x.ic]}</svg><span class="g" style="flex:1"><b>${x.n}</b><br><span class="soft petit">${x.d}</span></span>${h[x.id] ? ic('ok') : ''}</button>` : `<div class="hab v">${ic('verrou')}<span><b>${x.n}</b><br><span class="soft petit">Arrive au camp ${CAMPS[i].n}</span></span></div>`).join('')}
  <p class="soft petit">Une seule habitude nouvelle par camp. Tout changer d’un coup, c’est le meilleur moyen de tout lâcher.</p></section>
  <section class="tu x2"><h2>Tes sept derniers jours</h2><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">${Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const j = S.hab[jourCle(d)] || {}, n = Object.values(j).filter(Boolean).length, sp = S.hist.some(x => jourCle(new Date(x.t)) === jourCle(d)); return `<div><div style="height:74px;border-radius:12px;background:var(--fill);display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden"><i style="display:block;height:${Math.min(100, n / ouv * 100)}%;background:${sp ? 'var(--act)' : 'var(--sun)'}"></i></div><span class="petit">${d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span></div>`; }).join('')}</div><p class="soft petit">Hauteur : habitudes tenues. En brun foncé : les jours avec séance.</p></section></div></div>`;
  $('#rt').onclick = () => { vue = 'auj'; ouvrir(); };
  $('#voirpas').onclick = () => { vue = 'pas'; ouvrir(); }; $('#imp').onclick = () => importerPas(re); $('#rel').onclick = () => guidePas(re);
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => set('marche', Math.max(0, (h.marche || 0) + +b.dataset.m)));
  app.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { son(700, .08); set(b.dataset.h, h[b.dataset.h] ? 0 : 1); });
}

/* ---------- Progrès ---------- */
function progres() {
  const n = etape(), m = exped(n), z = campDe(n); zone(n); const T = S.tests, mx = Math.max(20, ...T.map(t => t.v)), H = S.hist.slice(m * NB);
  const re = S.hist.filter(h => h.re).length, mins = S.hist.reduce((a, h) => a + (h.m || 0), 0) + (S.ext || []).reduce((a, e) => a + Math.round(e.min * e.fini), 0), E = S.ext || [];
  app.innerHTML = `<div class="page"><header class="tete"><h1>${n ? `${n} pierre${n > 1 ? 's' : ''} posée${n > 1 ? 's' : ''}` : 'Ta première pierre t’attend'}</h1><p class="soft">${n ? 'Chaque séance en ajoute une. Aucune ne s’enlève jamais.' : 'Une séance, une pierre. Elle ne s’enlève jamais, même après une pause.'}</p></header><div class="bento">
  <section class="tu v2 petrole" style="align-items:center;text-align:center"><p class="titre">${CAMPS[z].n}</p><div style="width:min(100%,170px);margin:auto">${cairn(H.length - z * 6, z, H.slice(z * 6))}</div><p><b>${H.length - z * 6} sur 6</b></p></section>
  <section class="tu"><p class="titre">Altitude</p><p class="num bas"><span data-cpt="${altitude(n)}">${altitude(n).toLocaleString('fr-FR')}</span><small>m</small></p></section>
  <section class="tu moutarde"><p class="titre">Temps bougé</p><p class="num bas"><span data-cpt="${mins}">${mins.toLocaleString('fr-FR')}</span><small>min</small></p></section>
  ${Object.keys(S.pas).length ? `<button class="tu x2" id="pr-pas" style="text-align:left"><span class="titre">Tes pas, 7 derniers jours</span><span class="num">${fr(moyPas(joursPas(S, jourCle(), 8)).m ?? S.pas[jourCle()] ?? 0)}<small>par jour</small></span>${miniPas(butPas(S)?.v)}<span class="soft petit">Voir l’historique</span></button>` : ''}
  <button class="tu x2" id="pr-ext" style="text-align:left"><span class="titre">Séances vidéo</span><span class="num">${E.length}${E.length ? `<small>soit ${E.reduce((a, e) => a + e.min, 0)} min</small>` : ''}</span><span class="soft petit">${E.length ? 'Voir la liste ou en ajouter une' : 'Tu suis une vidéo de temps en temps ? Note-la ici.'}</span></button>
  <section class="tu x2"><p class="titre">Retours après une pause</p><div class="ligne"><p class="num">${re}</p><p class="soft petit g">${re ? 'La partie la plus difficile, et tu l’as faite.' : 'Une pause arrivera. Revenir compte autant que venir.'}</p></div></section>
  <section class="tu x4"><h2>Tes cairns</h2><div class="cairns">${CAMPS.map((c, i) => `<div>${cairn(Math.max(0, Math.min(6, H.length - i * 6)), i, H.slice(i * 6))}<b>${c.n}</b><p class="soft petit">${H.length >= i * 6 + 6 ? c.gain : `${Math.max(0, Math.min(6, H.length - i * 6))} sur 6`}</p></div>`).join('')}</div></section>
  <section class="tu x2"><h2>Mini-test des refuges</h2>${T.length ? `<div class="pile" style="gap:8px">${T.slice(-8).map(t => `<div class="bar"><span>Étape ${t.n + 1}</span><i style="width:${t.v / mx * 100}%"></i><b>${t.v}</b></div>`).join('')}</div><p class="soft petit">Levers de chaise en 30 secondes.</p>` : `<p class="soft">Le premier arrive à l’étape 6 : combien de levers de chaise en 30 secondes ? Il revient toutes les six étapes pour mesurer le chemin.</p>`}</section>
  <section class="tu x2"><h2>Tes niveaux</h2>${Object.keys(ECHELLES).filter(p => !ECHELLES[p].tourne && (!ECHELLES[p].cible || S.profil.cibles?.includes(ECHELLES[p].cible))).map(p => { const l = echelle(p, S.profil), v = Math.min(l.length, S.niv[p] || 0); return `<div><div class="ligne"><b class="g">${ECHELLES[p].nom}</b><span class="soft petit">${EXOS[l[Math.min(l.length - 1, Math.floor(v))]].n}</span></div><div style="display:flex;gap:4px;margin-top:5px">${l.map((_, i) => `<span class="jauge" style="flex:1"><i style="width:${Math.max(i ? 0 : 6, Math.min(1, v - i) * 100)}%;background:var(--jauge)"></i></span>`).join('')}</div></div>`; }).join('')}</section>
  ${n ? `<section class="tu x4"><h2>Dernières séances</h2><div>${S.hist.slice(-8).reverse().map(h => `<div class="ligne" style="padding:10px 0;border-bottom:1px solid var(--line)"><b class="g">${h.n + 1}. ${nomEtape(h.n)}</b><span class="soft petit">${new Date(h.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}, ${{ facile: 'facile', bien: 'juste bien', dur: 'dur' }[h.r]}</span></div>`).join('')}</div></section>` : ''}</div></div>`;
  $('#pr-ext').onclick = () => { vue = 'ext'; ouvrir(); };
  if ($('#pr-pas')) $('#pr-pas').onclick = () => { vue = 'pas'; ouvrir(); };
}

/* ---------- Moi ---------- */
function moi() {
  const p = S.profil, n = etape(), gagne = i => n >= i * 6 + 6; zone(n);
  const I = [['installer', 'tel', 'Mettre Cairn sur mon écran d’accueil'], ['sons', 'musique', 'Voix, musique et rythme'], ['agenda', 'cale', 'Des rappels dans mon agenda'], ['relier', 'pas', 'Relier les pas de mon iPhone'], ...(p.age === 'ado' ? [] : [['m-jeune', 'horloge', 'Jeûne intermittent']]), ['biblio', 'livre', 'Tous les mouvements'], ['science', 'coeur', 'Ce que dit la science'], ['refaire', 'refaire', 'Refaire le test'], ['sauve', 'copie', 'Sauvegarder ou transférer'], ['raz', 'alerte', 'Tout effacer']];
  app.innerHTML = `<div class="page"><header class="tete"><h1>${esc(p.nom) || 'Mon profil'}</h1><p class="soft">${p.archi[0]}. ${p.jours} séances de ${p.duree} min par semaine.</p></header><div class="bento">
  ${htmlCorps()}
  <section class="tu x2"><h2>Rythme</h2><p class="soft petit">Durée d’une séance, puis nombre par semaine.</p><div class="seg" role="group" aria-label="Durée">${[10, 20, 30].map(d => `<button data-du="${d}" aria-pressed="${p.duree === d}">${d} min</button>`).join('')}</div><div class="seg" role="group" aria-label="Séances par semaine">${[2, 3, 4].map(d => `<button data-jo="${d}" aria-pressed="${p.jours === d}">${d} fois</button>`).join('')}</div></section>
  <section class="tu x2" id="zones"><h2>Zones à muscler</h2><p class="soft petit">Une ou deux. Les prochaines séances suivent.</p><div id="cib" class="pile" style="gap:12px">${htmlCibles()}</div></section>
  <section class="tu x4"><h2>Ton guide</h2><div class="seg">${Object.keys(LOOKS).map(k => `<button data-g="${k}" aria-pressed="${p.guide === k}">${LOOKS[k].nom}</button>`).join('')}</div>
  ${p.guide === 'moi' ? '' : '<div id="p" style="height:180px"></div>'}<div class="choix deux">${[['t:nuit', 'Brassière et short noirs', 1], ['t:corail', 'Brassière et short rose poudré', 1], ...CAMPS.map((c, i) => ['t:' + c.ten, c.gain, gagne(i), c.n]), ['a:', 'Sans accessoire', 1], ...CAMPS.flatMap((c, i) => c.acc ? [['a:' + c.acc, c.gacc, gagne(i), c.n]] : [])].map(([k, t, ok, ou]) => ok ? `<button data-eq="${k}" aria-pressed="${k[0] === 't' ? S.regl.tenue === k.slice(2) : S.regl.acc === k.slice(2)}">${teinte(k)}<span style="flex:1">${t}</span>${ic('ok')}</button>` : `<button disabled style="color:var(--soft);cursor:default">${teinte(k)}<span style="flex:1">${t}<br><span class="petit">Au bout du camp « ${ou} »</span></span></button>`).join('')}</div></section>
  <section class="tu x4 menu">${I.map(i => `<button id="${i[0]}">${ic(i[1])}${i[2]}${ic('suite')}</button>`).join('')}</section>
  </div><p class="soft petit" style="padding:18px 6px 0">Cairn donne des conseils généraux et ne remplace pas un médecin. Douleur dans la poitrine, malaise : arrête-toi et appelle le 15 ou le 112. Icônes : Lucide. Corps 3D : MakeHuman, adapté. Noms d’exercices : <a href="https://movekit.com" target="_blank" rel="noopener">MoveKit</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, sélection adaptée. <span data-ou></span></p></div>`;
  if ($('#p')) G($('#p'), 'repos'); const re = () => { sauver(); const y = scrollY, o = app.querySelector('details')?.open; moi(); const e = app.querySelector('details'); if (o && e) e.open = true; scrollTo(0, y); }; brancherCorps(re);
  app.querySelectorAll('[data-du]').forEach(b => b.onclick = () => { p.duree = +b.dataset.du; S.cur = null; re(); });
  app.querySelectorAll('[data-jo]').forEach(b => b.onclick = () => { p.jours = +b.dataset.jo; re(); });
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { p.guide = S.quiz.guide = b.dataset.g; re(); });
  app.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { const k = b.dataset.eq; S.regl[k[0] === 't' ? 'tenue' : 'acc'] = k.slice(2); re(); });
  brancherCibles($('#cib'), re);
  $('#biblio').onclick = () => { ouvrirDlg(`<h2 style="padding:10px 52px 0 0">Tous les mouvements</h2><div class="tuiles">${visibles(S).map(k => `<button data-e="${k}"><div class="t"></div>${EXOS[k].n}</button>`).join('')}</div>`, () => dlg.querySelectorAll('[data-e]').forEach(b => { const g = G(b.firstChild, b.dataset.e, { fixe: 1 }); g.t = g.k[0].w + g.k[1].d * .9; g.draw(); b.onclick = () => fiche(b.dataset.e); })); };
  $('#science').onclick = () => ouvrirDlg(`<h2 style="padding:10px 52px 0 0">Ce que dit la science, et ce que Cairn en fait</h2>${SCIENCE.filter(s => p.age !== 'ado' || !s.t.includes('jeûne')).map(s => `<article class="sci"><h3>${s.t}</h3><p>${s.d}</p><p class="a"><b>Dans l’appli.</b> ${s.a}</p><a class="petit" href="${s.u}" target="_blank" rel="noopener">${s.s}</a></article>`).join('')}<p class="soft petit">Les études portent sur des moyennes. Ton ressenti reste le meilleur réglage.</p>`);
  $('#refaire').onclick = () => ouvrirDlg(`<h2 style="padding-right:52px">Refaire le test ?</h2><p>Tes pierres et ton altitude restent. Seuls le niveau et les réglages sont recalculés.</p><button class="btn" id="oui">Refaire le test</button>`, () => $('#oui').onclick = () => { dlg.close(); S.qi = 0; S.accord = false; if (S.jeune) S.jeune = { ...S.jeune, av: 0, m: Date.now() }; sauver(); question(); });
  $('#raz').onclick = () => ouvrirDlg(`<h2 style="padding-right:52px">Tout effacer ?</h2><p>Tes ${n} étapes, ton profil et tes habitudes seront supprimés. C’est définitif.</p><button class="btn" id="oui">Effacer et recommencer</button><button class="btn b2" id="non">Garder ma progression</button>`, () => { $('#non').onclick = () => dlg.close(); $('#oui').onclick = () => { dlg.close(); S = etatNeuf(); S.v3 = 1; S.raz = Date.now(); majCorps(); sauver(); accueil(); }; });
  $('#sauve').onclick = () => ouvrirDlg(`<h2 style="padding-right:52px">Sauvegarder ou transférer</h2><p>Copie ce code et colle-le dans Cairn sur un autre appareil. Il contient ton profil : garde-le pour toi.</p><textarea id="code" rows="4" readonly>${code()}</textarea><button class="btn" id="cc">${ic('copie')}Copier le code</button><button class="btn b2" id="ii">Coller un code</button>`, () => { $('#cc').onclick = async () => { try { await navigator.clipboard.writeText($('#code').value); toast('Code copié'); } catch { $('#code').select(); toast('Sélectionné : copie-le à la main'); } }; $('#ii').onclick = importer; });
  $('#sons').onclick = sons; $('#installer').onclick = installer; $('#agenda').onclick = agenda; $('#relier').onclick = () => guidePas(re); if ($('#m-jeune')) $('#m-jeune').onclick = versJeune('moi');
}
function importer() {
  ouvrirDlg(`<h2 style="padding-right:52px">Coller ton code</h2><textarea id="ci" rows="5" aria-label="Code de sauvegarde"></textarea><p id="err" class="soft">Il remplace ce qui est enregistré ici.</p><button class="btn" id="cok">Restaurer</button>`, () => $('#cok').onclick = () => { try { const x = JSON.parse(decodeURIComponent(escape(atob($('#ci').value.trim())))); if (!x.v || !Array.isArray(x.hist)) throw 0; S = propreExt({ ...etatNeuf(), ...x }); S.raz = Date.now() - 1; sauver(); dlg.close(); vue = 'auj'; ouvrir(); toast('Progression restaurée'); } catch { $('#err').textContent = 'Ce code est incomplet. Recopie-le en entier depuis l’autre appareil.'; } });
}
let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
function installer() {
  ouvrirDlg(`<h2 style="padding-right:52px">Cairn sur ton écran d’accueil</h2>${invite ? `<button class="btn" id="inst">${ic('tel')}Installer maintenant</button>` : ''}<div class="note"><h3>iPhone</h3><p>Ouvre cette page dans Safari, touche Partager, puis « Sur l’écran d’accueil ».</p></div><div class="note"><h3>Android</h3><p>Ouvre cette page dans Chrome, touche les trois points, puis « Ajouter à l’écran d’accueil ».</p></div><p class="soft petit">${window.claude ? 'Dans Claude, garde ta session ouverte dans ce navigateur : l’icône rouvrira Cairn là où tu en étais.' : 'L’appli fonctionne ensuite en plein écran, même sans réseau.'}</p>`, () => { if ($('#inst')) $('#inst').onclick = () => { invite.prompt(); invite = null; dlg.close(); }; });
}
function agenda() {
  const p = S.profil, [, h, m] = MOMENT[p.ancre] || MOMENT.cours, J = { 2: ['MO', 'TH'], 3: ['MO', 'WE', 'FR'], 4: ['MO', 'TU', 'TH', 'SA'] }[p.jours], nj = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  const d = new Date(); do d.setDate(d.getDate() + 1); while (!J.some(j => nj[j] === d.getDay())); d.setHours(h, m, 0);
  const f = x => jourCle(x).replace(/-/g, '') + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00', e = new Date(+d + p.duree * 6e4);
  const u = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Cairn : ma séance')}&details=${encodeURIComponent('Pas le temps ? La version 5 minutes compte aussi.')}&dates=${f(d)}/${f(e)}&ctz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}&recur=${encodeURIComponent('RRULE:FREQ=WEEKLY;BYDAY=' + J.join(','))}`;
  const nom = { MO: 'lundi', TU: 'mardi', WE: 'mercredi', TH: 'jeudi', FR: 'vendredi', SA: 'samedi' };
  ouvrirDlg(`<h2 style="padding-right:52px">Tes rendez-vous</h2><p>${J.map(j => nom[j]).join(', ')}, à ${h} h ${String(m).padStart(2, '0')}. Tu peux tout modifier avant d’enregistrer.</p><a class="btn" href="${u}" target="_blank" rel="noopener">${ic('cale')}Ajouter à Google Agenda</a><p class="soft petit">Autre agenda ? Crée un rendez-vous répété aux mêmes jours, avec une alerte 10 minutes avant.</p>`);
}

/* Espaces insécables avant ? ! : ; et dans les guillemets */
new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t = n.nodeType === 3 ? n : w.nextNode(); while (t) { if (/ [?!:;»]|« | €| min\b/.test(t.data) && t.parentNode?.tagName !== 'TEXTAREA') t.data = t.data.replace(/ ([?!:;»€]|min\b)/g, '\u00a0$1').replace(/« /g, '«\u00a0'); t = w.nextNode(); } } }).observe(document.body, { childList: true, subtree: true });

/* ---------- Navigation ---------- */
const VUES = { auj: ['maison', 'Accueil', aujourdhui], mont: ['trajet', 'Parcours', montagne], cuisine: ['cuisine', 'Cuisine', cuisine], prog: ['progres', 'Progrès', progres], moi: ['moi', 'Moi', moi], hab: ['habitudes', 'Habitudes', habitudes], pas: ['pas', 'Marche', marche], ext: ['video', 'Séance vidéo', dehors], jeune: ['horloge', 'Jeûne', jeune] }, ONGLETS = Object.keys(VUES).slice(0, 5);
function ouvrir() {
  if (!S.v3) { if (S.profil) { S.profil.guide = S.quiz.guide = 'moi'; if (S.regl.tenue === 'corail') S.regl.tenue = 'nuit'; if (S.profil.kg && !S.mes?.length) S.mes = [{ d: jourCle(), kg: S.profil.kg }]; } S.v3 = 1; }
  if (!S.regl.coach) { S.regl.coach = 1; S.regl.voix = true; }
  if (!S.pasMaj && !S.coupe && Object.keys(S.pas ||= {}).length > 7) S.coupe = { [Object.keys(S.pas).sort()[0]]: 1 };   /* le premier jour d'un ancien import est coupé */
  /* la voix explique désormais les mouvements : allumée une fois, puis au choix */
  if (!S.q2) { if (S.profil && S.qi === 20) S.qi = QUIZ.length; S.q2 = 1; }   /* le test avait 20 questions : un test fini reste fini */
  majCorps(); window.onresize = null;
  if (S.qi >= 0 && S.qi < QUIZ.length && (S.profil || S.quiz.nom != null)) return question();
  if (!S.profil) return accueil();
  if (!nav.children.length) { nav.innerHTML = ONGLETS.map(k => `<button data-n="${k}">${ic(VUES[k][0])}${VUES[k][1]}</button>`).join(''); nav.querySelectorAll('button').forEach(b => b.onclick = () => { vue = b.dataset.n; ouvrir(); }); }
  nav.hidden = false; const o = vue === 'hab' || vue === 'pas' || vue === 'ext' ? 'auj' : vue === 'jeune' ? jDe : vue; nav.style.setProperty('--i', ONGLETS.indexOf(o)); nav.querySelectorAll('button').forEach(b => b.dataset.n === o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0); VUES[vue][2](); app.classList.add('entre'); clearTimeout(ouvrir.t); ouvrir.t = setTimeout(() => app.classList.remove('entre'), 1100); compter(); majSauve();
}
ouvrir();
/* Version hébergée : hors ligne grâce au service worker, et rechargement au retour dans l'appli si une nouvelle version est en ligne (jamais pendant une séance ou le test) */
if ('serviceWorker' in navigator && !window.claude && (location.protocol === 'https:' || location.hostname === 'localhost' && location.pathname !== '/')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  const marque = async () => (await Promise.all(['index.html', 'css/app.css', 'js/app.js', 'sw.js'].map(f => fetch(f, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok ? r.headers.get('etag') || '' : Promise.reject())))).join('|');
  let connue = null; marque().then(m => connue = m).catch(() => {});
  document.addEventListener('visibilitychange', async () => { if (document.hidden || jeu || dlg.open || !S.profil || S.qi < QUIZ.length) return; try { const m = await marque(); if (connue && m !== connue && !jeu && !dlg.open) location.reload(); connue ??= m; } catch {} });
}
