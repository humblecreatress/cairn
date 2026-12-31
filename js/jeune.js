/* Jeûne intermittent : une option, jamais un devoir. Ni série, ni badge, ni record, ni bilan chiffré, et la même phrase quelle que soit l'heure du repas.
   S.jeune = { ok: 1 | 'avis' | 0, av: accord médical, h: repère en heures, t: fin du dernier repas ou null, L: [{ t, f, r }], m: dernière modification }
   ok = 0 : pas adapté en ce moment. La raison donnée n'est jamais enregistrée. */
const J_MAX = 16, J_H = 36e5;
const J_ETAPES = [
  { id: 'repas', a: 0, f: 1.5, t: 'Ton repas arrive', q: 'de 0 à 1 h 30 environ',
    d: 'L’estomac laisse passer le repas petit à petit. Le sucre arrive dans le sang, souvent au plus haut une demi-heure à une heure après le début du repas. L’insuline monte aussi : elle aide les cellules à le prendre.',
    s: 'Tu te sens rassasié·e, parfois un peu au ralenti.', sur: 'Oui, c’est bien connu. Valable pour une personne sans diabète.',
    o: { sang: 'insuline haute', cerveau: 'reçoit du sucre', foie: 'commence à stocker', muscles: 'prennent du sucre', estomac: 'se vide', intestin: 'absorbe', graisses: 'mettent de côté' }, x: { repas: 3, muscle: 2, stock: 1.5, vide: 2.5 } },
  { id: 'range', a: 1.5, f: 4, t: 'Ton corps met de côté', q: 'de 1 h 30 à 4 h environ',
    d: 'Le sucre du sang redescend, en général en 2 à 3 heures. Le foie et les muscles en gardent une partie : c’est le glycogène, leur réserve de sucre.',
    s: 'Souvent rien de particulier. Un repas copieux ou gras prend plus de temps.', sur: 'Oui, c’est bien connu. La durée dépend du repas.',
    o: { sang: 'insuline en baisse', cerveau: 'reçoit du sucre', foie: 'fait des réserves', muscles: 'font des réserves', estomac: 'presque vide', intestin: 'absorbe', graisses: 'mettent de côté' }, x: { repas: 1.5, stock: 3, muscle: 1.5, vide: 1 } },
  { id: 'bascule', a: 4, f: 6, t: 'La digestion se termine', q: 'de 4 à 6 h environ',
    d: 'Le foie a fait le plein, souvent vers 5 heures. L’insuline continue de baisser : c’est le signal pour commencer à puiser dans les réserves. Le passage se fait en douceur, sans déclic.',
    s: 'Une première petite faim peut passer, surtout si c’est l’heure habituelle d’un repas.', sur: 'Oui dans l’ensemble. L’heure varie selon les personnes et le repas.',
    o: { sang: 'insuline basse', cerveau: 'reçoit du sucre', foie: 'réserve pleine', muscles: 'un peu de gras', estomac: 'vide', intestin: 'finit d’absorber', graisses: 'un peu utilisées' }, x: { stock: 1, foie: 1.5, gras: 1 } },
  { id: 'foie', a: 6, f: 12, t: 'Ton foie prend le relais', q: 'de 6 à 12 h environ',
    d: 'Ton foie envoie du sucre dans le sang pour nourrir le cerveau. Une partie vient de sa réserve, l’autre est fabriquée à neuf, à peu près moitié-moitié. C’est ce qui se passe presque toutes les nuits.',
    s: 'Des gargouillis toutes les une à deux heures : l’intestin vide se contracte par vagues. La faim aussi va et vient.', sur: 'Oui dans l’ensemble, d’après de petits groupes d’adultes en bonne santé.',
    o: { sang: 'insuline basse', cerveau: 'nourri par le foie', foie: 'libère du sucre', muscles: 'utilisent du gras', estomac: 'vide', intestin: 'gargouille parfois', graisses: 'plus utilisées' }, x: { foie: 3, gras: 1.8 } },
  { id: 'graisses', a: 12, f: 16, t: 'Les graisses participent davantage', q: 'de 12 à 16 h environ',
    d: 'Le foie garde encore environ 70 % de sa réserve à 12 heures. La part des graisses augmente peu à peu. Le foie en transforme un peu en corps cétoniques, un carburant d’appoint, le plus souvent encore à un niveau bas.',
    s: 'Selon les personnes : rien, une faim par vagues, un mal de tête ou de la fatigue. Si c’est désagréable, mange, sans attendre que ça passe.', sur: 'La tendance est bien connue. L’heure et l’ampleur varient beaucoup.',
    n: 'Utiliser plus de graisses pendant quelques heures ne veut pas dire en perdre plus sur la semaine.',
    o: { sang: 'insuline basse', cerveau: 'nourri par le foie', foie: 'réserve en baisse', muscles: 'plus de gras', estomac: 'vide', intestin: 'gargouille parfois', graisses: 'bien utilisées' }, x: { foie: 2.2, gras: 3, ceto: 1.6 } }
];
const jEtape = h => J_ETAPES.findLast(e => h >= e.a) || J_ETAPES[0];
/* Niveaux dessinés, tirés de mesures publiées : estomac 69, 24 et 1 % à 1, 2 et 4 h ; réserve du foie au plus haut vers 5 h, puis -29 % à 12 h et -57 % à 24 h */
const jEntre = (P, h) => { const i = P.findIndex(p => p[0] >= h); if (i < 0) return P.at(-1)[1]; if (!i) return P[0][1]; const [a, x] = P[i - 1], [b, y] = P[i]; return x + (y - x) * (h - a) / (b - a); };
const jEstomac = h => jEntre([[0, 1], [1, .69], [2, .24], [4, .01]], h), jFoie = h => jEntre([[0, .65], [5, 1], [12, .71], [24, .43]], h);

/* ---------- Pour qui ---------- */
/* '' : possible. ado, enceinte, bas, vite, non : pas de minuteur. avis : un professionnel d'abord. neuf : jamais ouvert */
function jSituation() {
  const p = S.profil, s = p.sante || [], j = S.jeune || {}, w = poidsAlerte();
  if (p.age === 'ado') return 'ado'; if (s.includes('enceinte')) return 'enceinte'; if (w) return w; if (j.ok === 0) return 'non'; if (j.ok == null) return 'neuf';
  return (j.ok === 'avis' || p.age === 'c' || s.length) && !j.av ? 'avis' : '';
}
const jDurees = () => S.profil.age === 'c' ? [12] : [12, 14, 16];
const jRepere = () => jDurees().includes(S.jeune?.h) ? S.jeune.h : 12;
const jPose = o => { S.jeune = { h: 12, t: null, L: [], ...S.jeune, ...o, m: Math.max(Date.now(), (S.jeune?.m || 0) + 1) }; sauver(); };
const jDuree = ms => { const m = Math.max(0, Math.floor(ms / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`; };
const jQuand = t => { const d = new Date(t), k = jourCle(d), a = jourCle(); return `${k === a ? 'aujourd’hui' : k === decale(a, -1) ? 'hier' : k === decale(a, 1) ? 'demain' : 'le ' + dateFr(k)} à ${heure(d).replace(/ /g, '\u00a0')}`; };
let jExplore = null, jTic = 0, jDe = 'cuisine', jChoix = [];
/* Heures écoulées, ou null. Au-delà de 24 h, un repas a sûrement été oublié : on repart de zéro */
function jHeures() {
  const t = S.jeune?.t; if (!t) return null; const h = (Date.now() - t) / J_H;
  return h >= 24 || h < -.1 ? null : Math.max(0, h);   // lecture seule : ouvrir l'appli ne doit jamais écrire dans la sauvegarde
}

/* ---------- Le schéma ---------- */
const J_COUL = { sucre: 'light-dark(#A0614D,#E8A98C)', gras: 'light-dark(#5F6E49,#B9C6A0)', ceto: 'var(--ink)' };
function jSchema(h) {
  const e = jEtape(h), X = e.x, n = e.t.toLowerCase(), es = jEstomac(h), fo = jFoie(h);
  const flux = (k, c, d) => X[k] ? [].concat(d).map(p => `<path d="${p}" fill="none" stroke="${J_COUL[c]}" stroke-width="1.5" opacity=".55" marker-end="url(#jf-${c})"/><path class="jflux" d="${p}" fill="none" stroke="${J_COUL[c]}" stroke-width="${c === 'ceto' ? 3 : 2.5 + X[k]}" stroke-linecap="round" stroke-dasharray="${{ sucre: '0 14', gras: '6 14', ceto: '0 8' }[c]}"/>`).join('') : '';
  const mi = p => p.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${360 - x} ${y}`);
  const M = ['M180 122C168 110 134 110 114 134'], GR = ['M126 240C122 216 116 196 110 180'];
  const nom = (o, x, y, t, l) => { const g = x < 180; return `<path d="${l}" fill="none" stroke="var(--soft)" stroke-width="1"/><text x="${x}" y="${y}" text-anchor="${g ? 'start' : 'end'}"><tspan class="jn">${t}</tspan>${jCoupe(e.o[o]).map(s => `<tspan x="${x}" dy="16">${s}</tspan>`).join('')}</text>`; };
  const F = 'M172 168C150 160 130 166 129 184C128 200 142 206 156 200C166 196 172 188 172 168Z', E = 'M190 160C188 176 190 186 196 194C206 206 230 202 230 182C230 168 216 164 208 172C202 178 200 170 200 160Z', G = 'M124 244C119 268 116 296 117 326L131 326C130 296 131 270 136 246Z';
  return `<svg class="jcorps" viewBox="0 0 360 344" role="img" aria-label="Schéma du corps, ${e.q} après le repas : ${n}. ${Object.entries(e.o).map(([k, v]) => `${k} : ${v}`).join(', ')}.">
  <defs>${Object.entries(J_COUL).map(([k, c]) => `<marker id="jf-${k}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${c}"/></marker>`).join('')}<clipPath id="jc-f"><path d="${F}"/></clipPath><clipPath id="jc-e"><path d="${E}"/></clipPath></defs>
  <g fill="var(--fill)"><ellipse cx="180" cy="44" rx="30" ry="36"/><path d="M166 70V92C150 98 122 98 112 114C102 130 98 170 92 214C90 228 104 232 108 218L122 160C126 190 128 210 124 240C118 270 114 300 116 336H244C246 300 242 270 236 240C232 210 234 190 238 160L252 218C256 232 270 228 268 214C262 170 258 130 248 114C238 98 210 98 194 92V70Z"/></g>
  <path d="M180 58V326" stroke="light-dark(#DDB29B,#7A5546)" stroke-width="9" stroke-linecap="round"/>
  <ellipse cx="180" cy="36" rx="20" ry="16" fill="light-dark(#E6C9B4,#80604F)" stroke="var(--ink)" stroke-width="1.5"/><path d="M180 21V51M168 30q6 4 0 10M192 30q-6 4 0 10" fill="none" stroke="var(--ink)" stroke-width="1.2"/>
  ${[10, -10].map((r, i) => `<ellipse cx="${i ? 253 : 107}" cy="152" rx="8" ry="25" transform="rotate(${r} ${i ? 253 : 107} 152)" fill="light-dark(#D9A98A,#8F6450)" stroke="var(--ink)" stroke-width="1.5"/>`).join('')}
  ${[G, mi(G)].map(d => `<path d="${d}" fill="light-dark(#E3D08F,#7D7042)" stroke="var(--ink)" stroke-width="1.5" opacity="${X.gras ? 1 : .75}"/>`).join('')}
  <path d="M154 240H204a9 9 0 0 1 0 18H156a9 9 0 0 0 0 18H204" fill="none" stroke="var(--ink)" stroke-width="13" stroke-linecap="round"/><path d="M154 240H204a9 9 0 0 1 0 18H156a9 9 0 0 0 0 18H204" fill="none" stroke="${h < 6 ? 'light-dark(#E6B98F,#A07452)' : 'light-dark(#F5EADC,#4A3A30)'}" stroke-width="10" stroke-linecap="round"/>
  ${[[F, 'f', fo, 163, 41], [E, 'e', es, 160, 42]].map(([d, k, v, y, H]) => `<path d="${d}" fill="var(--card)"/><rect clip-path="url(#jc-${k})" x="120" width="120" y="${(y + H * (1 - v)).toFixed(1)}" height="${(H * v).toFixed(1)}" fill="${J_COUL.sucre}" opacity=".8"/><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`).join('')}
  ${flux('vide', 'sucre', 'M214 203C217 216 216 226 211 233')}${flux('repas', 'sucre', 'M180 230V62')}${flux('stock', 'sucre', 'M180 222C170 222 158 218 152 206')}${flux('muscle', 'sucre', [M[0], mi(M[0])])}${flux('foie', 'sucre', 'M164 166C170 154 180 148 180 130V62')}${flux('gras', 'gras', [GR[0], mi(GR[0])])}${flux('ceto', 'ceto', 'M146 163C144 130 158 100 168 58')}
  ${nom('sang', 2, 60, 'Sang', 'M48 56H112L176 84')}${nom('foie', 2, 176, 'Foie', 'M46 172H80L128 184')}${nom('graisses', 2, 276, 'Graisses', 'M76 272H88L117 288')}
  ${nom('cerveau', 358, 30, 'Cerveau', 'M280 26H226L201 34')}${nom('muscles', 358, 118, 'Muscles', 'M282 114H274L260 136')}${nom('estomac', 358, 196, 'Estomac', 'M278 192H268L230 186')}${nom('intestin', 358, 272, 'Intestin', 'M290 268H268L214 266')}</svg>`;
}
const jCoupe = t => { const m = t.split(' '); if (t.length < 13) return [t]; let i = 1; while (i < m.length - 1 && m.slice(0, i + 1).join(' ').length < 13) i++; return [m.slice(0, i).join(' '), m.slice(i).join(' ')]; };
/* Frise : zones nettes au centre, bords pâles là où le passage varie d'une personne à l'autre */
function jFrise(h, maint) {
  const max = J_MAX, W = 340, X = v => 10 + v / max * (W - 20), t0 = S.jeune?.t, e = jEtape(h), pale = { 1.5: .5, 4: .75, 6: 1, 12: 1.5 };
  const L = J_ETAPES, r = jRepere();
  return `<svg viewBox="0 0 ${W} 54" class="jfrise" aria-hidden="true"><defs><pattern id="jp" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="var(--ink)" stroke-width="2" opacity=".4"/></pattern></defs><clipPath id="jc-r"><rect x="10" y="8" width="${W - 20}" height="22" rx="11"/></clipPath><g clip-path="url(#jc-r)">${L.map((x, i) => `<rect x="${X(x.a)}" y="8" width="${X(Math.min(max, x.f)) - X(x.a)}" height="22" fill="${x === e ? 'var(--act)' : i % 2 ? 'light-dark(#D2AF8E,#7A5F4C)' : 'light-dark(#E3C9AC,#5E493B)'}"/>`).join('')}${L.slice(1).map(x => { const a = X(x.a - pale[x.a]), b = X(Math.min(max, x.a + pale[x.a])); return `<rect x="${a}" y="8" width="${b - a}" height="22" fill="url(#jp)"/>`; }).join('')}</g>
  <path d="M${X(r)} 31l-4 6h8Z" fill="var(--ink)"/>
  ${maint != null && maint <= max ? `<path d="M${X(maint)} 3V35" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>` : ''}
  ${[0, 4, 8, 12, 16].map(v => `<text x="${X(v)}" y="49" text-anchor="${!v ? 'start' : v === max ? 'end' : 'middle'}">${t0 && maint != null ? `${new Date(t0 + v * J_H + 18e5).getHours()} h` : v ? v + ' h' : 'repas'}</text>`).join('')}</svg>`;
}

/* ---------- Tuiles ailleurs dans l'appli ---------- */
const tuileJeune = () => { if (!S.jeune || jSituation()) return ''; const h = jHeures(); return `<button class="tu x2 moutarde" id="t-jeune"><span class="ligne">${ic('horloge')}<b class="g" style="font-size:20px;line-height:1.15;letter-spacing:-.02em">${h == null ? 'Pause alimentaire' : h >= J_MAX ? 'Un repas quand tu veux' : jEtape(h).t}</b>${ic('suite')}</span><span class="petit">${h == null ? 'Note la fin d’un repas pour suivre ce qui se passe dans ton corps.' : `Dernier repas ${jQuand(S.jeune.t)}.`}</span></button>`; };
const carteJeune = () => S.profil.age === 'ado' ? '' : `<button class="tu x4 petrole" id="c-jeune"><span class="ligne">${ic('horloge')}<b class="g" style="font-size:20px;line-height:1.15;letter-spacing:-.02em">Jeûne intermittent</b>${ic('suite')}</span><span class="petit">Une option parmi d’autres, à ton rythme. Un schéma montre ce qui se passe dans ton corps, moment par moment.</span></button>`;
const noteJeune = () => { if (!S.jeune?.t || jSituation()) return ''; const h = jHeures(); return h >= 10 ? `<p class="note petit" id="n-jeune">Ton dernier repas remonte à ${jDuree(h * J_H)}. Si tu te sens bien, tu peux y aller. Sinon, mange un peu avant ou choisis la version courte. Si la tête te tourne, arrête-toi et mange.</p>` : ''; };
const versJeune = de => () => { jDe = de; vue = 'jeune'; jExplore = null; ouvrir(); };

/* ---------- Dialogues ---------- */
const J_AIDE = `<p>Si la nourriture prend beaucoup de place dans tes pensées, si tu as parfois l’impression de perdre le contrôle en mangeant, ou si l’idée de manger te fait peur, en parler peut aider. Tu n’as rien fait de mal.</p><a class="btn" href="tel:0969325900">Appeler le 09 69 325 900</a><p class="soft petit">Anorexie Boulimie Info Écoute, appel non surtaxé, en fin d’après-midi plusieurs jours par semaine. Horaires à jour sur <a href="https://www.ffab.fr" target="_blank" rel="noopener">ffab.fr</a>. Ton médecin peut aussi t’orienter.</p>`;
const jAide = () => ouvrirDlg(`<h2 style="padding-right:52px">Ton rapport à l’alimentation</h2>${J_AIDE}`);
function jMal() {
  ouvrirDlg(`<h2 style="padding-right:52px">Tu ne te sens pas bien</h2><p><b>Tremblements, sueurs, vertiges, grande faiblesse :</b> assieds-toi et prends quelque chose de sucré, 4 morceaux de sucre ou un verre de jus. Puis un vrai repas. Si ça ne va pas mieux au bout de 15 minutes, reprends du sucre et appelle le 15 ou le 112. Ne reste pas sans personne à côté, et ne conduis pas.</p>
  <button class="btn w" id="jm-ok">Je mange maintenant</button>
  <div class="ado"><p><b>Douleur dans la poitrine, difficulté à respirer, perte de connaissance, visage ou bras qui faiblit, parole difficile, confusion :</b> appelle les secours tout de suite. On ne donne rien à avaler à une personne inconsciente.</p><div class="ligne" style="flex-wrap:wrap"><a class="btn b2" href="tel:15" style="background:#fff;color:#3A2C24">Appeler le 15</a><a class="btn b2" href="tel:112" style="background:#fff;color:#3A2C24">Appeler le 112</a></div><p class="petit">Par SMS si tu n’entends pas ou ne peux pas parler : 114.</p></div><p class="soft petit">Si un médecin t’a donné une consigne pour ces situations, suis la sienne.</p>`, () => $('#jm-ok').onclick = () => { dlg.close(); jMange('mal'); });
}
function jMange(r) {
  const j = S.jeune, f = Date.now(), t = j?.t; jExplore = null;
  jPose({ t: null, L: t && f - t < 24 * J_H ? [...(j.L || []), { t, f, ...(r ? { r } : {}) }].slice(-14) : j?.L || [] });
  toast(r === 'mal' ? 'C’est noté. Mange tranquillement et repose-toi.' : 'C’est noté. Bon appétit.'); if (vue === 'jeune') jeune();
}
const jDebut = t => { jExplore = null; jPose({ t }); jeune(); };
/* Heure saisie : la plus récente qui soit passée, donc hier si elle n'est pas encore arrivée aujourd'hui */
const jLire = v => { const m = /^(\d\d):(\d\d)/.exec(v); if (!m) return null; const x = new Date(); x.setHours(+m[1], +m[2], 0, 0); if (x > Date.now()) x.setDate(x.getDate() - 1); return +x; };
const jHM = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
function jHeure() {
  const ec = jHeures() != null, d = new Date(ec ? S.jeune.t : Date.now());
  ouvrirDlg(`<h2 style="padding-right:52px">Fin de ton dernier repas</h2><p>À peu près, ça suffit.</p><label class="champs" style="display:block"><span class="soft petit">Heure</span><input type="time" id="jh" value="${jHM(d)}"></label><p id="jh-dit" role="status" class="soft petit"></p><button class="btn w" id="jh-ok">Enregistrer</button>${ec ? '<button class="btn b2 w" id="jh-non">Annuler cette pause</button>' : ''}`, () => {
    const lire = () => jLire($('#jh').value), dit = () => { const t = lire(); $('#jh-dit').textContent = t ? `C’était ${jQuand(t)}.` : 'Choisis une heure.'; };
    $('#jh').oninput = dit; dit(); $('#jh-ok').onclick = () => { const t = lire(); if (t) { dlg.close(); jDebut(t); } }; if ($('#jh-non')) $('#jh-non').onclick = () => { dlg.close(); jDebut(null); };
  });
}

/* ---------- La page ---------- */
const J_CAS = [['a', 'Grossesse ou allaitement', 0], ['b', 'Trouble alimentaire, maintenant ou dans le passé', 0], ['c', 'La nourriture occupe beaucoup mes pensées', 0], ['d', 'Poids bas, ou amaigrissement sans le vouloir', 0], ['e', 'Diabète, ou un traitement contre le diabète', 0], ['f', 'Autre traitement pris tous les jours', 'avis'], ['g', 'Cœur, tension, reins, goutte ou calculs biliaires', 'avis'], ['h', 'Autre maladie suivie par un médecin', 'avis'], ['z', 'Rien de tout ça', 1]];
const J_NON = {
  enceinte: 'Tu as indiqué une grossesse ou un accouchement récent. Pendant cette période et l’allaitement, le jeûne est déconseillé : le corps a besoin d’apports réguliers. Si ta situation a changé, refais le test dans Moi.',
  bas: 'D’après tes mesures, ton poids est plutôt bas pour ta taille. Des repas réguliers te serviront mieux qu’une pause plus longue. Tu peux en parler à un médecin.',
  vite: 'D’après tes mesures, ton poids descend vite en ce moment. Des repas réguliers te serviront mieux qu’une pause plus longue. Tu peux en parler à un médecin.',
  non: 'D’après tes réponses, le jeûne n’est pas adapté pour toi en ce moment. Des repas réguliers te conviendront mieux. Si tu as un diabète, parles-en d’abord au médecin qui te suit : le sucre dans le sang peut descendre trop bas.'
};
const J_SOURCES = [['Jeûne et poids, revue Cochrane, 2026', 'https://pubmed.ncbi.nlm.nih.gov/41692034/'], ['Stratégies de jeûne, 99 essais, BMJ, 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12175170/'], ['Horaire des repas, 41 essais, BMJ Medicine, 2026', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12829361/'], ['À calories égales, Johns Hopkins, 2024', 'https://hub.jhu.edu/2024/04/22/study-challenges-intermittent-fasting'], ['12 ou 14 heures, petit essai, 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7809455/'], ['16:8 et muscle, essai TREAT, 2020', 'https://pubmed.ncbi.nlm.nih.gov/32986097/'], ['Fenêtre courte et cœur, 2025', 'https://pubmed.ncbi.nlm.nih.gov/40849219/'], ['Réserve du foie après un repas', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC507070/'], ['Réserve du foie à 12 et 24 h', 'https://pubmed.ncbi.nlm.nih.gov/20138692/'], ['Corps cétoniques, avec et sans sport, 2021', 'https://pubmed.ncbi.nlm.nih.gov/33731648/'], ['Autophagie dans le muscle humain, 2018', 'https://pubmed.ncbi.nlm.nih.gov/30161009/'], ['Musculation à jeun ou non, 2025', 'https://pubmed.ncbi.nlm.nih.gov/41316673/'], ['Anses, répartition des repas, 2024', 'https://www.anses.fr/fr/system/files/NUT2019SA0001Ra.pdf'], ['Jeûne et troubles alimentaires, 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10589984/']];
function jeune() {
  clearInterval(jTic); zone(etape()); const sit = jSituation(), re = () => { const y = scrollY, a = document.activeElement, q = a?.id ? '#' + a.id : a?.dataset?.jh ? `[data-jh="${a.dataset.jh}"]` : ''; jeune(); if (q) app.querySelector(q)?.focus({ preventScroll: true }); scrollTo(0, y); };
  const tete = `<header class="tete"><div class="ligne"><button class="rond" id="rt" aria-label="Retour" style="background:var(--card);color:var(--ink)">${ic('retour')}</button><h1>Jeûne intermittent</h1></div></header>`;
  const pose = h => { app.innerHTML = `<div class="page">${tete}<div class="bento">${h}</div></div>`; $('#rt').onclick = () => { vue = jDe; ouvrir(); }; if ($('#j-aide')) $('#j-aide').onclick = jAide; };
  if (sit === 'ado') { pose(`<section class="tu x4"><h2>Cette section est réservée aux adultes</h2><p>Avant 18 ans, le corps grandit encore : mange à ta faim, avec des repas réguliers. Si tu te poses des questions sur ton poids ou ton alimentation, parles-en à un médecin ou à l’infirmerie de ton établissement.</p><button class="btn b2" id="j-aide">Parler de mon rapport à l’alimentation</button></section>`); return; }
  if (sit === 'neuf') {
    pose(`<section class="tu x4 petrole"><h2>Une option, pas une obligation</h2><p>Le jeûne intermittent, c’est allonger un peu la pause de la nuit entre deux repas. Pour le poids, il donne à peu près les mêmes résultats que des conseils alimentaires classiques. L’effet est modeste et les preuves encore fragiles. Ne pas jeûner convient aussi très bien.</p></section>
    <section class="tu x4"><h2>Est-ce adapté pour toi en ce moment ?</h2><p class="soft petit">Coche ce qui te concerne. Tes réponses ne sont pas enregistrées, seul le résultat l’est.</p><div class="choix deux" id="j-cas">${J_CAS.map(c => `<button data-c="${c[0]}" aria-pressed="${jChoix.includes(c[0])}"><span style="flex:1">${c[1]}</span>${ic('ok')}</button>`).join('')}</div><button class="btn w" id="j-ok" ${jChoix.length ? '' : 'disabled'}>Continuer</button></section>`);
    app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = b.dataset.c; jChoix = jChoix.includes(c) ? jChoix.filter(x => x !== c) : c === 'z' ? ['z'] : [...jChoix.filter(x => x !== 'z'), c]; app.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', jChoix.includes(x.dataset.c))); $('#j-ok').disabled = !jChoix.length; });
    $('#j-ok').onclick = () => { const R = J_CAS.filter(c => jChoix.includes(c[0])).map(c => c[2]); jChoix = []; jPose({ ok: R.includes(0) ? 0 : R.includes('avis') ? 'avis' : 1, av: 0, t: null }); scrollTo(0, 0); jeune(); }; return;
  }
  if (sit && sit !== 'avis') {
    pose(`<section class="tu x4"><h2>Pas en ce moment, et c’est très bien ainsi</h2><p>${J_NON[sit]}</p><p>Le reste de Cairn est fait pour toi : les séances, la marche, les recettes. C’est là que se joue l’essentiel.</p><div class="ligne" style="flex-wrap:wrap"><button class="btn" id="j-cui">Voir les recettes</button><button class="btn b2" id="j-aide">Parler de mon rapport à l’alimentation</button></div>${sit === 'non' ? '<button class="lien petit" id="j-chg">Ma situation a changé</button>' : ''}</section>`);
    $('#j-cui').onclick = () => { vue = 'cuisine'; ouvrir(); }; if ($('#j-chg')) $('#j-chg').onclick = () => { jPose({ ok: null, av: 0 }); jeune(); }; return;
  }
  if (sit === 'avis') {
    pose(`<section class="tu x4"><h2>Un avis médical d’abord</h2><p>${S.profil.age === 'c' ? 'Après 65 ans, garder ses muscles compte beaucoup : des repas réguliers, assez de protéines et du renforcement passent avant tout. ' : ''}Avec un traitement ou une maladie suivie, sauter un repas peut demander des précautions. Montre la liste de tes médicaments : certains se prennent en mangeant, et les gliflozines (dapagliflozine, empagliflozine), données pour le cœur, les reins ou le diabète, peuvent être dangereuses quand on jeûne. Ne change pas ton traitement de toi-même.</p><div class="ado"><label class="coche"><input type="checkbox" id="j-av"> Un médecin ou un pharmacien m’a dit que c’était possible pour moi</label></div><button class="btn b2" id="j-aide">Parler de mon rapport à l’alimentation</button><button class="lien petit" id="j-chg">Revoir mes réponses</button></section>`);
    $('#j-av').onchange = () => { jPose({ av: 1 }); jeune(); }; $('#j-chg').onclick = () => { jPose({ ok: null, av: 0 }); jeune(); }; return;
  }
  const j = S.jeune, h = jHeures(), rep = jRepere(), oubli = h == null && j.t && Date.now() - j.t >= 24 * J_H, der = (j.L || []).at(-1), frais = h == null && der && Date.now() - der.f < 4 * J_H ? der : null, mal = der?.r === 'mal' ? j.L.at(-2)?.r === 'mal' ? 2 : 1 : 0;
  pose(`<section class="tu x4 petrole" id="j-etat">${h == null ? (frais ? `<p class="titre">Repas noté à ${heure(new Date(frais.f))}</p><h2>Tu remanges, ton corps refait ses réserves</h2><p>Ton foie cesse vite de libérer du sucre et se recharge en quelques heures. C’est la suite normale du cycle, rien n’est annulé. Un repas habituel convient, à ta faim, avec une source de protéines.</p>${frais.r ? '' : `<p><b>Comment tu t’es senti·e pendant cette pause ?</b></p><div class="seg" role="group" aria-label="Ressenti">${[['bien', 'Bien'], ['moyen', 'Moyen'], ['mal', 'Pas bien']].map(x => `<button data-r="${x[0]}" aria-pressed="false">${x[1]}</button>`).join('')}</div>`}` : `<h2>${oubli ? 'On repart d’un nouveau repas' : 'Quand tu finis de manger, touche le bouton'}</h2><p>${oubli ? 'Le dernier repas noté date de plus de 24 heures. Tu as sûrement mangé depuis, touche le bouton quand tu finis le prochain.' : 'Le schéma suivra ce qui se passe dans ton corps. Les jours où tu n’en as pas envie, tu ne notes rien : il n’y a rien à rattraper.'}</p>`)
    + `<button class="btn w" id="j-go">J’ai fini de manger</button><div class="jtot"><label for="j-a"><b>Ou : j’ai arrêté de manger à</b></label><div class="ligne"><input type="time" id="j-a" value="${jHM(new Date())}"><button class="btn b2" id="j-a-ok" style="background:var(--card)">Valider</button></div><p class="petit" id="j-a-dit" role="status"></p></div>`
    : `<p class="titre" id="j-dep"></p><p class="num" style="font-size:56px" id="j-num"></p><p id="j-rep"></p><button class="btn w" id="j-mange">Je mange maintenant</button><div class="ligne" style="flex-wrap:wrap;gap:8px"><button class="btn b2" id="j-tot" style="background:var(--card)">Corriger l’heure</button><button class="btn b2" id="j-mal" style="background:var(--card)">Je ne me sens pas bien</button></div>`}</section>
  ${mal ? `<section class="tu x4"><h3>${mal > 1 ? 'Les deux dernières pauses' : 'Ta dernière pause'}, tu ne te sentais pas bien</h3><p>${rep > 12 ? 'Une pause plus courte est un bon réglage. Laisser le jeûne de côté aussi.' : 'Laisser le jeûne de côté est une bonne décision, pour quelques semaines ou pour de bon. Si ça revient même en mangeant, parles-en à un médecin.'}</p>${rep > 12 ? '<button class="btn b2" id="j-douze">Passer à 12 heures</button>' : ''}</section>` : ''}
  <section class="tu x2"><div class="ligne"><h2 class="g">Dans ton corps</h2><button class="btn b2" id="j-main" hidden>Revenir à maintenant</button></div>
    <figure class="jfig"><div id="j-sch"></div><figcaption class="soft petit legende"><span><i class="jl s"></i>sucre</span><span><i class="jl g"></i>graisses</span><span><i class="jl c"></i>corps cétoniques</span><span>Le remplissage montre ce qui reste du repas dans l’estomac, et la réserve de sucre dans le foie.</span></figcaption></figure>
    <div><div id="j-fri"></div><input type="range" id="j-cur" min="0" max="${J_MAX}" step="0.25" aria-label="Moment après le repas"><p class="soft petit">Glisse pour voir les autres moments. Les zones hachurées changent d’une personne à l’autre, la petite flèche marque ton repère.</p></div></section>
  <section class="tu x2" id="j-txt" aria-live="off"></section>
  <section class="tu x2"><h2>Ton repère</h2>${jDurees().length > 1 ? `<div class="seg" role="group" aria-label="Durée repère">${jDurees().map(d => `<button data-jh="${d}" aria-pressed="${rep === d}">${d} heures</button>`).join('')}</div>` : ''}<p>${{ 12: 'De 20 h à 8 h, par exemple. C’est souvent la nuit, à peu de chose près. Un bon point de départ, et on peut en rester là.', 14: 'De 19 h à 9 h, par exemple. Utile seulement si cet horaire t’arrange mieux. Pour le poids, un petit essai de 8 semaines donne une faible différence avec 12 heures.', 16: 'De 19 h à 11 h, par exemple. C’est le maximum proposé ici, pas un but. On connaît mal ses effets à long terme sur le cœur, et rien ne montre qu’il vaille mieux que 12 ou 14 heures.' }[rep]}</p><p class="petit soft">Aucun nombre de jours à tenir : rien ne montre qu’il faille jeûner tous les jours. Si tu veux bouger un repas, avancer le dîner semble un peu plus favorable que sauter le petit-déjeuner.</p></section>
  <section class="tu x2"><h2>Pendant la pause</h2><ul class="conseils">${['Bois de l’eau quand tu veux, jamais de jeûne sans boire.', 'Café et thé sans sucre sont possibles, avec un nuage de lait si tu aimes. Reste sous 3 à 4 tasses de café par jour, et garde-le pour le repas s’il te gêne le ventre vide.', 'Une marche ou une séance douce passe bien si tu te sens bien. Pour une séance intense, mange avant ou juste après, à ton goût.', 'Alcool : plutôt avec un repas, il monte plus vite à jeun.', 'Si la faim t’empêche de dormir, mange un peu.'].map(x => `<li>${ic('ok')}<span>${x}</span></li>`).join('')}</ul><p class="petit soft">Si tu as un cycle et qu’il change nettement, reviens à tes repas habituels et parles-en à un professionnel de santé.</p></section>
  <section class="tu x4"><h2>Ce que la recherche dit, des deux côtés</h2><div class="colonnes"><div class="pile"><h3>Plutôt pour</h3><p>Sur 21 essais, le jeûne intermittent fait perdre à peu près autant de poids que des conseils alimentaires classiques. La certitude de ces études est faible. Certaines personnes trouvent plus simple de regarder l’heure que de compter.</p><p>Il se combine bien avec le renforcement, sans perte nette de muscle quand on s’entraîne.</p></div>
  <div class="pile"><h3>Plutôt contre</h3><p>À calories égales, l’horaire seul ne fait pas perdre plus. Dans un essai sans musculation, le groupe à 16 heures a perdu un peu plus de muscle. L’Anses, l’agence publique de sécurité sanitaire, conseille d’alléger le soir et de garder un petit-déjeuner.</p><p>Des enquêtes trouvent plus de décès d’origine cardiaque chez les personnes qui mangent sur moins de 8 heures par jour. Elles ne prouvent pas que c’est la cause.</p><p>Chez les jeunes adultes, jeûner va plus souvent avec un rapport difficile à la nourriture, sans qu’on sache ce qui entraîne l’autre.</p></div>
  <div class="pile"><h3>On ne sait pas encore</h3><p><b>Autophagie.</b> C’est le recyclage naturel des cellules, il tourne en permanence. Chez l’humain, personne ne sait à quelle heure un jeûne l’augmenterait. Ce n’est pas une raison de tenir plus longtemps.</p><p>Les essais durent un an au plus et portent surtout sur des adultes en surpoids. Les effets sur le cycle sont mal connus.</p></div>
  <div class="pile"><h3>Ce que Cairn en fait</h3><p>Un point de départ à 12 heures, un maximum de 16 heures choisi par prudence, ni série ni badge. Et le conseil qui compte le plus : des protéines aux repas et tes séances, avec ou sans jeûne.</p></div></div>
  <details><summary>Les sources</summary><p class="petit soft">Le schéma est un dessin de principe : Cairn ne mesure rien dans ton corps. Les repères viennent de petits groupes d’adultes en bonne santé.</p><ul class="jsrc">${J_SOURCES.map(s => `<li><a class="petit" href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul></details></section>
  <section class="tu x4 menu">${(j.L || []).length ? `<button id="j-eff">${ic('refaire')}Effacer mes pauses notées${ic('suite')}</button>` : ''}<button id="j-aide">${ic('coeur')}Parler de mon rapport à l’alimentation${ic('suite')}</button><button id="j-chg">${ic('moi')}Ma situation a changé${ic('suite')}</button><button id="j-stop">${ic('croix')}Ne plus utiliser cette section${ic('suite')}</button></section>`);
  /* le schéma suit l'heure, sauf quand on explore un autre moment */
  const cur = $('#j-cur'); let vuE = '', vuT = '', vuH = -1;
  const dessine = () => {
    const n = jHeures(); if (h != null && n == null || frais && Date.now() - frais.f >= 4 * J_H) return re();
    const x = Math.min(J_MAX, jExplore ?? n ?? 0), e = jEtape(Math.min(x, 15.9)), libre = jExplore != null;
    if (n != null) { $('#j-dep').textContent = `Depuis ton dernier repas, ${jQuand(j.t)}`; $('#j-num').textContent = n >= J_MAX ? 'Plus de 16 h' : jDuree(n * J_H); $('#j-rep').textContent = n >= J_MAX ? 'C’est le maximum proposé par Cairn. Un repas habituel te fera du bien, sans rien de spécial à prévoir.' : n >= rep ? `Ton repère de ${rep} heures est passé. Mange quand tu veux.` : `Ton repère de ${rep} heures tombe ${jQuand(j.t + rep * J_H)}. Manger avant convient aussi.`; }
    if (Math.abs(x - vuH) > .04 || vuH < 0) { vuH = x; const c = document.createElement('div'); c.innerHTML = jSchema(Math.min(x, 15.9)); const v = $('#j-sch svg'); if (v && vuE === e.id) { const a = c.querySelectorAll('rect'), b = v.querySelectorAll('rect'); a.forEach((r, i) => { b[i].setAttribute('y', r.getAttribute('y')); b[i].setAttribute('height', r.getAttribute('height')); }); } else $('#j-sch').replaceChildren(c.firstElementChild); $('#j-fri').innerHTML = jFrise(Math.min(x, 15.9), n); }
    if (document.activeElement !== cur || !libre) cur.value = x; cur.setAttribute('aria-valuetext', `${jDuree(x * J_H)} après le repas : ${e.t}`); $('#j-main').hidden = !libre || n == null;
    const cle = e.id + (libre || n == null), ouv = $('#j-txt details')?.open; if (vuT !== cle) { vuT = cle; $('#j-txt').innerHTML = `<p class="titre">${libre || n == null ? e.q.replace(/^./, c => c.toUpperCase()) : 'En ce moment, probablement'}</p><h2>${e.t}</h2><p>${e.d}</p><p><b>Ce que tu peux ressentir.</b> ${e.s}</p>${e.n ? `<p class="note">${e.n}</p>` : ''}<p class="soft petit"><b>Est-ce sûr ?</b> ${e.sur}</p><details><summary>Tous les moments, en texte</summary><ol class="jlist">${J_ETAPES.map(k => `<li><b>${k.t}</b>, ${k.q}. ${k.d}</li>`).join('')}<li><b>Et au-delà ?</b> Les graisses prennent encore plus de place et les corps cétoniques continuent de monter peu à peu, très différemment selon les personnes et le dernier repas. Cairn s’arrête avant : aller plus loin n’a pas montré d’avantage clair.</li></ol></details>`; $('#j-txt details').open = !!ouv; }
    vuE = e.id;
  }, maj = dessine;
  maj(); jTic = setInterval(() => { if (vue !== 'jeune' || !$('#j-cur') && !dlg.open) return clearInterval(jTic); if (!dlg.open) maj(); }, 15000); jeune.maj = maj;
  cur.oninput = () => { jExplore = +cur.value; maj(); }; $('#j-main').onclick = () => { jExplore = null; maj(); };
  if ($('#j-go')) $('#j-go').onclick = () => jDebut(Date.now()); if ($('#j-tot')) $('#j-tot').onclick = jHeure;
  if ($('#j-a')) { const dit = () => { const t = jLire($('#j-a').value); $('#j-a-dit').textContent = t ? `C’était ${jQuand(t)}.` : 'Choisis une heure.'; }; $('#j-a').oninput = dit; dit(); $('#j-a-ok').onclick = () => { const t = jLire($('#j-a').value); if (t) jDebut(t); }; } if ($('#j-mange')) $('#j-mange').onclick = () => jMange(); if ($('#j-mal')) $('#j-mal').onclick = jMal;
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { jPose({ L: j.L.map(x => x === der ? { ...x, r: b.dataset.r } : x) }); re(); toast('Merci, c’est noté'); });
  app.querySelectorAll('[data-jh]').forEach(b => b.onclick = () => { jExplore = null; jPose({ h: +b.dataset.jh }); re(); }); if ($('#j-douze')) $('#j-douze').onclick = () => { jExplore = null; jPose({ h: 12 }); re(); };
  if ($('#j-eff')) $('#j-eff').onclick = () => { jPose({ L: [] }); re(); toast('Effacé'); }; $('#j-chg').onclick = () => { jPose({ ok: null, av: 0, t: null }); scrollTo(0, 0); jeune(); };
  $('#j-stop').onclick = () => { jPose({ ok: null, av: 0, t: null, L: [] }); vue = jDe; ouvrir(); toast('Section fermée. Elle reste dans Cuisine.'); };
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return; if (vue === 'jeune' && !dlg.open && $('#j-cur')) jeune.maj?.();
  const t = vue === 'auj' && !jeu && app.querySelector('#t-jeune'); if (t) { const d = document.createElement('div'); d.innerHTML = tuileJeune(); const b = d.firstElementChild; if (b) { b.onclick = versJeune('auj'); t.replaceWith(b); } else t.remove(); }
});
