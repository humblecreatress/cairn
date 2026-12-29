/* ---------- Test de départ ---------- */
const QUIZ = [
  { id: 'nom', t: 'texte', ex: 'salut', q: 'On se présente ?', d: 'Je serai ton guide pour toute la montée. Comment tu t’appelles ?', ph: 'Ton prénom' },
  { id: 'guide', t: 'guide', ex: 'salut', q: 'Qui t’accompagne ?', d: 'Tu pourras changer plus tard.' },
  { id: 'but', ex: 'victoire', q: 'Si une seule chose changeait d’ici trois mois ?', o: [['energie', 'Avoir plus d’énergie et de souffle'], ['muscle', 'Me muscler, me sentir plus fort·e'], ['poids', 'Affiner ma silhouette'], ['dos', 'Soulager mon dos, mieux me tenir'], ['stress', 'Évacuer le stress, mieux dormir']] },
  { id: 'passe', ex: 'marche', q: 'Toi et le sport, jusqu’ici ?', o: [['jamais', 'Jamais vraiment commencé'], ['lache', 'Commencé plusieurs fois, lâché à chaque fois'], ['longtemps', 'J’en faisais, mais ça remonte'], ['peu', 'Un peu, de temps en temps']] },
  { id: 'freins', multi: 1, ex: 'repos', q: 'Qu’est-ce qui t’a fait décrocher ?', d: 'Coche tout ce qui te parle : le programme va contourner ces pièges.', o: [['temps', 'Le manque de temps'], ['ennui', 'L’ennui, toujours pareil'], ['dur', 'Trop dur, trop vite'], ['resultats', 'Pas de résultats visibles'], ['rate', 'Une séance ratée, puis plus rien'], ['douleur', 'Des douleurs']] },
  { id: 'chaise', ex: 'chaise', q: 'Mini-test : en 30 secondes, combien de fois te lèves-tu d’une chaise ?', d: 'Bras croisés, sans t’aider des mains. Lance le chrono, ou choisis au feeling.', chrono: 30, o: [['0', 'Moins de 12'], ['1', 'De 12 à 17'], ['2', 'De 18 à 24'], ['3', '25 ou plus']] },
  { id: 'pompe', ex: 'mur', q: 'Quelle pompe peux-tu faire cinq fois proprement ?', o: [['0', 'Contre un mur', 'mur'], ['1', 'Mains sur une table', 'incline'], ['2', 'Sur les genoux', 'genoux'], ['3', 'Classique, au sol', 'pompe'], ['0b', 'Aucune idée, on verra']] },
  { id: 'souffle', ex: 'genouxH', q: 'Après trois étages à pied, tu es…', o: [['0', 'Obligé·e de m’arrêter en route'], ['1', 'Bien essoufflé·e en haut'], ['2', 'Un peu essoufflé·e'], ['3', 'Tranquille']] },
  { id: 'zones', multi: 1, ex: 'chatvache', q: 'Une zone à ménager ?', d: 'Je remplace automatiquement les mouvements concernés.', vide: 'aucune', o: [['genoux', 'Genoux'], ['dos', 'Bas du dos'], ['epaules', 'Épaules'], ['poignets', 'Poignets'], ['aucune', 'Rien à signaler']] },
  { id: 'sante', multi: 1, ex: 'respi', q: 'Côté santé, quelque chose à savoir ?', d: 'Cette réponse reste dans tes données. Elle sert à te protéger.', vide: 'rien', o: [['coeur', 'Problème cardiaque ou tension élevée'], ['malaise', 'Douleur dans la poitrine, malaises ou vertiges'], ['enceinte', 'Grossesse ou accouchement récent'], ['blessure', 'Opération ou blessure récente'], ['autre', 'Autre maladie suivie par un médecin'], ['rien', 'Rien de tout ça']] },
  { id: 'age', ex: 'bras', q: 'Ton âge ?', o: [['ado', 'Moins de 18 ans'], ['a', '18 à 39 ans'], ['b', '40 à 64 ans'], ['c', '65 ans ou plus']] },
  { id: 'duree', ex: 'marche', q: 'Combien de temps, un jour ordinaire ?', d: 'Pas un jour parfait. Un vrai mardi.', o: [['10', '10 minutes'], ['20', '20 minutes'], ['30', '30 minutes']] },
  { id: 'jours', ex: 'stepjack', q: 'Combien de séances par semaine ?', d: 'Deux suffisent pour progresser. On peut toujours augmenter.', o: [['2', '2 séances'], ['3', '3 séances'], ['4', '4 séances']] },
  { id: 'ancre', ex: 'bras', q: 'À quel moment accrocher ta séance ?', d: 'Relier le sport à un moment qui existe déjà aide à ne pas l’oublier.', o: [['reveil', 'Juste après le réveil'], ['midi', 'Sur la pause de midi'], ['cours', 'En rentrant des cours ou du travail'], ['soir', 'En début de soirée']] },
  { id: 'poids', ex: 'curl', q: 'Tes poids, c’est plutôt…', o: [['1', '1 à 2 kg'], ['2', '3 à 5 kg'], ['3', '6 à 10 kg'], ['4', 'Plus de 10 kg']] },
  { id: 'regime', ex: 'salut', q: 'Dans ton assiette ?', o: [['tout', 'Je mange de tout'], ['poisson', 'Pas de viande, mais du poisson'], ['vege', 'Végétarien'], ['vegan', 'Végétalien']] },
  { id: 'evite', multi: 1, ex: 'repos', q: 'Des aliments à éviter ?', vide: 'aucun', o: [['gluten', 'Gluten'], ['lait', 'Lait'], ['oeuf', 'Œufs'], ['poisson', 'Poisson'], ['soja', 'Soja'], ['aucun', 'Aucun']] },
  { id: 'cuisine', ex: 'salut', q: 'Tu cuisines avec quoi ?', o: [['micro', 'Micro-ondes et bouilloire'], ['plaque', 'Une plaque'], ['four', 'Plaque et four']] },
  { id: 'budget', ex: 'repos', q: 'Ton budget courses par semaine ?', o: [['25', 'Autour de 25 €'], ['35', 'Autour de 35 €'], ['45', 'Autour de 45 €']] },
  { id: 'kg', t: 'poids', ex: 'repos', q: 'Ton poids, si tu veux', d: 'Il donne sa silhouette à ton avatar et estime tes besoins en protéines. Tes mensurations s’ajoutent plus tard, dans Moi. Aucune calorie comptée.' }
];

/* ---------- La montagne ---------- */
const CAMPS = [
  { n: 'La Lisière', but: 'Poser le pied', d: 'Séances volontairement faciles. Le seul objectif : venir.', c: '#A9B48F', c2: '#939F78', cl: '#E3E8D4', gain: 'La tenue Avoine', ten: 'avoine', gacc: 'Le bandeau', acc: 'bandeau',
    e: ['Le premier pas', 'La passerelle', 'Le vieux chêne', 'La clairière', 'Le torrent', 'Refuge de la Lisière'] },
  { n: 'L’Alpage', but: 'Trouver ton rythme', d: 'Les gestes deviennent familiers, les séries s’allongent un peu.', c: '#CDD0A3', c2: '#B5B987', cl: '#EEF0DA', gain: 'La tenue Sauge', ten: 'lac',
    e: ['Les premières fleurs', 'La barrière en bois', 'Le troupeau', 'La fontaine', 'Le col aux herbes', 'Refuge de l’Alpage'] },
  { n: 'Le Lac', but: 'Prendre de la force', d: 'Des variantes plus exigeantes apparaissent, une à la fois.', c: '#B9CDD0', c2: '#9DB5B9', cl: '#E1ECEE', gain: 'La tenue Moka', ten: 'moka', gacc: 'La casquette', acc: 'casquette',
    e: ['La rive', 'Le ponton', 'Les reflets', 'La cascade', 'L’île aux pins', 'Refuge du Lac'] },
  { n: 'Les Éboulis', but: 'Tenir la distance', d: 'La moitié est derrière toi. Ici, la régularité fait tout.', c: '#DDB29B', c2: '#C79880', cl: '#F5DFD3', gain: 'La tenue Argile', ten: 'argile', gacc: 'Les lunettes', acc: 'lunettes',
    e: ['Les pierres roulantes', 'Le grand cairn', 'La vire', 'Le passage à la corde', 'Le balcon', 'Refuge des Éboulis'] },
  { n: 'Le Glacier', but: 'Monter en puissance', d: 'Mouvements complets, gestes sûrs. Regarde d’où tu viens.', c: '#E6DED6', c2: '#D2C7BC', cl: '#F6F1EB', gain: 'La tenue Lait chaud', ten: 'creme', gacc: 'Le bonnet', acc: 'bonnet',
    e: ['Les premiers crampons', 'Le pont de neige', 'Les séracs', 'La crevasse bleue', 'L’arête', 'Refuge du Glacier'] },
  { n: 'Le Sommet', but: 'Finir en beauté', d: 'Les dernières séances avant la vue.', c: '#C2A797', c2: '#AC8E7E', cl: '#EADACF', gain: 'La tenue Nuit dorée', ten: 'or',
    e: ['Départ de nuit', 'Les étoiles', 'Le dernier mur', 'L’antécime', 'Les cent derniers mètres', 'Le sommet'] }
];
const TIPS = [
  'La première séance est trop facile exprès. L’objectif du jour, c’est d’avoir commencé.',
  'Prépare ton tapis la veille. Moins il y a d’étapes entre toi et la séance, mieux c’est.',
  'Garde toujours une à trois répétitions en réserve. Aller jusqu’à l’échec n’apporte presque rien de plus.',
  'Tu dois pouvoir parler pendant l’effort. Une séance agréable donne envie de revenir.',
  'Une journée impossible ? La version 5 minutes compte comme une étape entière.',
  'Des courbatures légères sous 48 heures sont normales. Une douleur vive ne l’est pas : arrête le geste.',
  'Une séance ratée ne casse rien. La seule qui compte est la suivante.',
  'La descente du mouvement travaille autant que la montée. Prends tes deux secondes.',
  'L’élastique donne des gains de force comparables aux poids et machines.',
  'Le sommeil fait partie de l’entraînement. Vise une heure de coucher régulière.',
  'Assis longtemps ? Marche 3 à 5 minutes toutes les demi-heures quand tu peux.',
  'Une habitude met souvent deux mois à s’installer, parfois bien plus. Tu es dans les temps.',
  'Des protéines à chaque repas : lentilles, œufs, yaourt, tofu, thon. Pas besoin de poudre.',
  'Pense à ce que tu faisais à l’étape 1. C’est ça, le vrai avant-après.',
  'Le même mouvement paraît plus facile ? C’est que tu es devenu·e plus fort·e.',
  'Mets ta chanson préférée dès l’échauffement, pas en récompense.',
  'Deux séances régulières valent mieux que quatre séances rêvées.',
  'Raconte ta dernière étape à quelqu’un. Dire à voix haute rend l’engagement réel.'
];
const HABITS = [
  { id: 'marche', ic: 'pas', n: 'Marcher', d: 'Trajets, courses, appels : tout compte.', num: 1 },
  { id: 'eau', ic: 'eau', n: 'Une gourde bue', d: 'Garde-la en vue, sur le bureau.' },
  { id: 'dodo', ic: 'lune', n: 'Écran posé 30 min avant de dormir', d: 'Et la même heure de coucher, à peu près.' },
  { id: 'legumes', ic: 'feuille', n: 'Des légumes à deux repas', d: 'Surgelés et conserves comptent aussi.' },
  { id: 'assis', ic: 'chaise', n: 'Me lever toutes les demi-heures', d: '3 à 5 minutes debout ou en marchant.' },
  { id: 'prot', ic: 'oeuf', n: 'Une source de protéines par repas', d: 'Œufs, légumineuses, tofu, poisson, laitages.' }
];

/* ---------- Cuisine ----------
   p = prix estimé du paquet (€), q = contenu du paquet, u = unité, r = rayon, s = recherche */
const ALIMENTS = {
  corail: { n: 'Lentilles corail', q: 500, u: 'g', p: 2.1, r: 'Épicerie' }, verte: { n: 'Lentilles vertes', q: 500, u: 'g', p: 1.75, r: 'Épicerie' },
  riz: { n: 'Riz long', q: 1000, u: 'g', p: 2.1, r: 'Épicerie' }, pates: { n: 'Pâtes complètes', q: 500, u: 'g', p: 1, r: 'Épicerie', a: ['gluten'] },
  semoule: { n: 'Semoule', q: 500, u: 'g', p: 1.1, r: 'Épicerie', a: ['gluten'] }, nouilles: { n: 'Nouilles de blé', q: 250, u: 'g', p: 1.3, r: 'Épicerie', a: ['gluten'] },
  avoine: { n: 'Flocons d’avoine', q: 500, u: 'g', p: 1.1, r: 'Épicerie', a: ['gluten'] }, tortilla: { n: 'Tortillas de blé', q: 8, u: '', p: 1.7, r: 'Épicerie', a: ['gluten'] },
  pois: { n: 'Pois chiches en boîte', q: 265, u: 'g égouttés', p: .95, r: 'Épicerie', s: 'pois chiches' }, rouge: { n: 'Haricots rouges en boîte', q: 250, u: 'g égouttés', p: .95, r: 'Épicerie', s: 'haricots rouges' },
  mais: { n: 'Maïs en boîte', q: 285, u: 'g égouttés', p: 1.1, r: 'Épicerie', s: 'mais boite' }, tomate: { n: 'Tomates concassées', q: 400, u: 'g', p: .85, r: 'Épicerie' },
  coco: { n: 'Lait de coco', q: 400, u: 'ml', p: 1.6, r: 'Épicerie' }, thon: { n: 'Thon au naturel', q: 112, u: 'g égouttés', p: 1.5, r: 'Épicerie', a: ['poisson'] },
  sardine: { n: 'Sardines en boîte', q: 95, u: 'g égouttés', p: 1.3, r: 'Épicerie', a: ['poisson'], s: 'sardines' }, soja: { n: 'Sauce soja', q: 150, u: 'ml', p: 1.6, r: 'Épicerie', a: ['soja', 'gluten'] },
  galette: { n: 'Galettes de riz', q: 130, u: 'g', p: 1, r: 'Épicerie' }, beurre: { n: 'Beurre de cacahuète', q: 350, u: 'g', p: 2.4, r: 'Épicerie' },
  oeuf: { n: 'Œufs', q: 10, u: '', p: 2.4, r: 'Frais', a: ['oeuf'] }, tofu: { n: 'Tofu nature', q: 250, u: 'g', p: 2.2, r: 'Frais', a: ['soja'] },
  poulet: { n: 'Filet de poulet', q: 500, u: 'g', p: 5.2, r: 'Frais', viande: 1 }, blanc: { n: 'Fromage blanc', q: 1000, u: 'g', p: 2.5, r: 'Frais', a: ['lait'] },
  lait: { n: 'Lait demi-écrémé', q: 1000, u: 'ml', p: 1.05, r: 'Frais', a: ['lait'] }, bsoja: { n: 'Boisson au soja', q: 1000, u: 'ml', p: 1.3, r: 'Frais', a: ['soja'], s: 'boisson soja' },
  carotte: { n: 'Carottes', q: 1000, u: 'g', p: 1.9, r: 'Fruits et légumes' }, oignon: { n: 'Oignons jaunes', q: 1000, u: 'g', p: 2.1, r: 'Fruits et légumes' },
  pdt: { n: 'Pommes de terre', q: 2500, u: 'g', p: 3.4, r: 'Fruits et légumes' }, banane: { n: 'Bananes', q: 1000, u: 'g', p: 1.95, r: 'Fruits et légumes' },
  citron: { n: 'Citron', q: 1, u: '', p: .5, r: 'Fruits et légumes' },
  epinard: { n: 'Épinards surgelés', q: 1000, u: 'g', p: 2.4, r: 'Surgelés' }, brocoli: { n: 'Brocolis surgelés', q: 1000, u: 'g', p: 2.4, r: 'Surgelés' },
  creme: { n: 'Crème d’avoine cuisine', q: 200, u: 'ml', p: 1.4, r: 'Épicerie', a: ['gluten'], s: 'avoine cuisine' }, gnocchi: { n: 'Gnocchi', q: 500, u: 'g', p: 1.3, r: 'Frais', a: ['gluten'] },
  parm: { n: 'Parmesan râpé', q: 100, u: 'g', p: 2.3, r: 'Frais', a: ['lait'] }, emm: { n: 'Emmental râpé', q: 200, u: 'g', p: 1.9, r: 'Frais', a: ['lait'] },
  frais: { n: 'Fromage frais à tartiner', q: 200, u: 'g', p: 1.6, r: 'Frais', a: ['lait'] }, feta: { n: 'Feta', q: 200, u: 'g', p: 2.2, r: 'Frais', a: ['lait'] },
  boeuf: { n: 'Bœuf haché', q: 350, u: 'g', p: 4.8, r: 'Frais', viande: 1 }, blancs: { n: 'Haricots blancs en boîte', q: 250, u: 'g égouttés', p: .95, r: 'Épicerie', s: 'haricots blancs' },
  conc: { n: 'Concentré de tomate', q: 140, u: 'g', p: .8, r: 'Épicerie' }, srira: { n: 'Sauce sriracha', q: 200, u: 'ml', p: 2.9, r: 'Épicerie' }, sesame: { n: 'Graines de sésame', q: 100, u: 'g', p: 1.6, r: 'Épicerie' },
  ail: { n: 'Ail', q: 10, u: 'gousses', p: .8, r: 'Fruits et légumes' }, chou: { n: 'Chou blanc', q: 1000, u: 'g', p: 1.9, r: 'Fruits et légumes' }, champi: { n: 'Champignons émincés surgelés', q: 600, u: 'g', p: 2.6, r: 'Surgelés' },
  petits: { n: 'Petits pois surgelés', q: 1000, u: 'g', p: 2.2, r: 'Surgelés' }, wok: { n: 'Poêlée de légumes surgelée', q: 1000, u: 'g', p: 3.2, r: 'Surgelés', s: 'melange legumes wok surgele' }
};
/* i = quantités pour UNE portion ; prot = protéines estimées par portion */
/* Photos libres (Wikimedia Commons) : f fichier, a auteur, l licence. Le fichier local est img/plats/<id>.jpg */
const PHOTOS = {
  shakb: { f: "Shakshuka (Unsplash).jpg", a: 'Jarosław Ceborski', l: 'CC0 1.0' },
  chilimac: { f: "Chili mac.jpg", a: 'jeffreyw', l: 'CC BY 2.0' },
  chilib: { f: "Bowl of chili.jpg", a: 'Carstor', l: 'CC BY-SA 2.5' },
  champi: { f: "Spaghetti ai funghi.jpg", a: 'Camelia.boban', l: 'CC BY-SA 4.0' },
  patesthoncreme: { f: "Liat Portal for Foodie Disorder - Spaghetti with Whipping Cream and Green Peas.jpg", a: 'HaJunkiyada', l: 'CC BY-SA 4.0' },
  tomepi: { f: "Penne alla Vodka.jpg", a: 'Joy', l: 'CC BY 2.0' },
  cajun: { f: "Cajun Pasta at The Revel Patio Grill.jpg", a: 'Revelpatiogrill', l: 'CC0 1.0' },
  quesa: { f: "Cut-up quesadilla.jpg", a: 'Paul Goyette', l: 'CC BY-SA 2.0' },
  dijon: { f: "Chicken breast in a mushroom & muscovado sauce with broccoli spears and mashed potato (34439545372).jpg", a: 'CharmaineZoe’s Marvelous Melange', l: 'CC BY 2.0' },
  gnoc: { f: "Tarantella (59) (6941143316).jpg", a: 'Carlos Lopes', l: 'CC BY-SA 2.0' },
  srira: { f: "Egg Chili Garlic Noodles (15509782460).jpg", a: 'John Hoey', l: 'CC BY 2.0' },
  caca: { f: "Crustacean Beverly Hills Garlic Noodles.jpg", a: 'Crustacean Beverly Hills', l: 'CC0 1.0' },
  tofu: { f: "Tofu stir-fry.jpeg", a: 'Miscellaneous contributor', l: 'CC BY-SA 4.0' },
  sesame: { f: "Flickr preppybyday 4665999863--General Tso's Chicken (cropped).jpg", a: 'Evan Joshua Swigart', l: 'CC BY 2.0' },
  harparm: { f: "White Beans And Mushrooms (140491405).jpeg", a: 'J Doll', l: 'CC BY 3.0' }
};
/* note = [sur 5, nombre d'avis] relevés sur Budget Bytes le 29 décembre 2026 ; u = page d'origine ; étapes réécrites et quantités adaptées ;
   ad = ce qui change par rapport à l'original */
const RECETTES = [
  { id: 'harparm', n: 'Haricots blancs crémeux au parmesan', t: 20, k: 'plaque', prot: 23, note: [5.0, 19], u: 'parmesan-beans', i: { blancs: 250, ail: 1, parm: 17 }, e: ['Fais revenir l’ail haché dans l’huile, 1 minute à feu moyen.', 'Ajoute les haricots égouttés, sans les rincer, et un petit verre de bouillon.', 'Laisse mijoter 10 minutes : la sauce doit napper la cuillère.', 'Mélange avec le parmesan et beaucoup de poivre. Sers avec du pain grillé.'] },
  { id: 'patesthoncreme', n: 'Pâtes crémeuses thon, petits pois, parmesan', t: 25, k: 'plaque', prot: 32, note: [4.52, 79], u: 'creamy-tuna-pasta-with-peas-and-parmesan', i: { pates: 75, thon: 56, petits: 45, creme: 80, parm: 13, ail: 0.7 }, e: ['Cuis les pâtes et garde un peu d’eau de cuisson.', 'Pendant ce temps, fais revenir l’ail 1 minute, puis les petits pois 2 minutes.', 'Verse la crème d’avoine et laisse réduire 3 minutes en remuant.', 'Mélange avec les pâtes et le parmesan, puis ajoute le thon émietté hors du feu.'], ad: 'Moins de thon que l’original, pour le prix.' },
  { id: 'champi', n: 'Pâtes crémeuses aux champignons, tout en un', t: 30, k: 'plaque', prot: 16, note: [4.85, 65], u: 'one-pot-creamy-mushroom-pasta', i: { pates: 75, champi: 90, ail: 1.3, creme: 30, parm: 11 }, e: ['Fais dorer les champignons avec l’ail et un peu de beurre jusqu’à ce que l’eau s’évapore.', 'Ajoute les pâtes crues et 20 cl de bouillon par portion. Couvre et porte à ébullition.', 'Baisse le feu, 10 minutes à couvert, en remuant de temps en temps.', 'Verse la crème d’avoine, coupe le feu et fais fondre le parmesan.'] },
  { id: 'tomepi', n: 'Pâtes tomate, épinards et fromage frais', t: 25, k: 'plaque', prot: 18, note: [4.67, 657], u: 'creamy-tomato-spinach-pasta', i: { pates: 75, oignon: 50, ail: 0.7, tomate: 135, conc: 11, frais: 20, parm: 10, epinard: 40 }, e: ['Cuis les pâtes.', 'Fais fondre l’oignon et l’ail, 4 minutes.', 'Ajoute tomates, concentré, origan, basilic, une pincée de piment et un peu d’eau.', 'Feu doux : fais fondre le fromage frais, puis le parmesan.', 'Ajoute les épinards, 3 minutes, et mélange avec les pâtes.'] },
  { id: 'quesa', n: 'Quesadillas fondantes haricots et épinards', t: 20, k: 'plaque', prot: 38, note: [4.93, 122], u: 'creamy-white-bean-and-spinach-quesadillas', i: { tortilla: 2, blancs: 125, epinard: 40, emm: 55, blanc: 60 }, e: ['Mélange les haricots égouttés avec paprika, cumin, ail en poudre et sel.', 'Ajoute les épinards décongelés et bien essorés, l’emmental et le fromage blanc.', 'Garnis la moitié de chaque tortilla et plie.', 'Fais dorer à la poêle, 3 à 5 minutes par face, jusqu’à ce que ça file.'], ad: 'Fromage blanc à la place de la crème aigre.' },
  { id: 'dijon', n: 'Poulet crémeux à la moutarde', t: 30, k: 'plaque', prot: 43, note: [5.0, 48], u: 'creamy-dijon-chicken', i: { poulet: 150, ail: 0.5, creme: 25, parm: 4, epinard: 40, riz: 70 }, e: ['Lance le riz. Coupe le poulet en tranches fines, assaisonne d’herbes, ail en poudre, sel et poivre.', 'Dore-le 4 minutes par face, jusqu’à ce qu’il soit blanc à cœur. Réserve.', 'Dans la même poêle, fais revenir l’ail avec un peu de beurre.', 'Ajoute 6 cl de bouillon et 1 cuillère à café de moutarde par portion, gratte les sucs, puis la crème d’avoine et le parmesan. 5 minutes.', 'Fais tomber les épinards et remets le poulet dans la sauce.'] },
  { id: 'cajun', n: 'Pâtes cajun au poulet, tout en un', t: 30, k: 'plaque', prot: 42, note: [4.64, 516], u: 'one-pot-creamy-cajun-chicken-pasta', i: { poulet: 125, pates: 75, oignon: 50, tomate: 140, frais: 20 }, e: ['Coupe le poulet en dés et enrobe-le de paprika, origan, thym, ail en poudre et une pincée de piment.', 'Dore-le à feu vif, puis ajoute l’oignon, 3 minutes.', 'Ajoute pâtes crues, tomates et 16 cl de bouillon par portion. Porte à ébullition.', 'Laisse frémir 10 minutes en remuant : les pâtes doivent être tendres et le poulet cuit à cœur.', 'Fais fondre le fromage frais dans la sauce.'] },
  { id: 'gnoc', n: 'Gnocchi à la tomate, fromage filant', t: 25, k: 'plaque', prot: 23, note: [4.78, 18], u: 'cheesy-gnocchi-skillet', i: { gnocchi: 165, epinard: 75, ail: 0.7, tomate: 200, parm: 5, emm: 35 }, e: ['Fais dorer les gnocchi à la poêle avec l’huile et l’ail.', 'Ajoute tomates, épinards surgelés, basilic et origan. Laisse épaissir 8 minutes.', 'Parsème de parmesan et d’emmental.', 'Couvre 2 minutes, le temps que le fromage fonde.'], ad: 'Emmental à la place de la mozzarella.' },
  { id: 'srira', n: 'Nouilles sriracha aux œufs', t: 15, k: 'plaque', prot: 16, note: [4.87, 353], u: 'spicy-noodles', i: { nouilles: 75, oeuf: 1, srira: 15, soja: 8 }, e: ['Mélange sriracha, sauce soja et 1 cuillère à café de sucre par portion.', 'Cuis les nouilles et égoutte-les.', 'Brouille les œufs à feu moyen dans un peu d’huile, sans trop les cuire.', 'Ajoute les nouilles et la sauce, mélange 1 minute.'] },
  { id: 'caca', n: 'Nouilles sauce cacahuète pimentée', t: 10, k: 'plaque', prot: 19, note: [4.88, 113], u: 'spicy-peanut-butter-ramen', i: { nouilles: 85, beurre: 32, srira: 15, soja: 15 }, e: ['Mélange beurre de cacahuète, sriracha, sauce soja et 1 cuillère à café de sucre.', 'Cuis les nouilles et garde un peu d’eau chaude.', 'Détends la sauce avec 4 cuillères à soupe de cette eau.', 'Mélange hors du feu et mange tout de suite.'] },
  { id: 'tofu', n: 'Tofu émietté, sauce soja et ail', t: 20, k: 'plaque', prot: 24, note: [4.97, 33], u: 'quick-tofu-stir-fry', i: { tofu: 125, chou: 75, carotte: 25, soja: 15, ail: 0.7, riz: 70 }, e: ['Lance le riz. Mélange sauce soja, 1 cuillère à soupe de sucre pour deux, un peu d’eau et l’ail.', 'Émiette le tofu et saisis-le 5 minutes à feu vif, jusqu’à ce qu’il n’y ait plus d’eau.', 'Verse la sauce, 2 minutes.', 'Ajoute le chou émincé et la carotte râpée, 2 minutes : ils doivent rester croquants.'], ad: 'Des cacahuètes concassées par-dessus, si tu en as.' },
  { id: 'sesame', n: 'Poulet au sésame, sauce sucrée-salée', t: 30, k: 'plaque', prot: 38, note: [4.53, 487], u: 'easy-sesame-chicken', i: { poulet: 125, oeuf: 0.25, soja: 15, ail: 0.5, sesame: 5, riz: 70 }, e: ['Lance le riz. Mélange sauce soja, sucre, vinaigre, ail, sésame et une pointe de maïzena.', 'Coupe le poulet en morceaux et enrobe-le d’œuf battu et de maïzena.', 'Dore-le à feu vif sans trop remuer, 8 minutes, jusqu’à ce qu’il soit cuit à cœur.', 'Verse la sauce : elle épaissit en une minute et enrobe tout.'] },
  { id: 'shakb', n: 'Shakshuka fumée, haricots et feta', t: 30, k: 'plaque', prot: 30, note: [4.81, 73], u: 'smoky-white-bean-shakshuka', i: { oeuf: 2, tomate: 300, blancs: 120, oignon: 60, ail: 1, feta: 28 }, e: ['Fais fondre oignon et ail, 5 minutes.', 'Ajoute tomates, paprika fumé, cumin et origan. Laisse épaissir 7 minutes.', 'Ajoute les haricots égouttés, 3 minutes.', 'Casse les œufs dans la sauce, couvre 5 minutes, puis émiette la feta.'], ad: 'Deux œufs par personne au lieu d’un.' },
  { id: 'chilimac', n: 'Chili mac végétarien au fromage', t: 35, k: 'plaque', prot: 26, note: [4.6, 174], u: 'cheesy-vegetarian-chili-mac', i: { pates: 45, rouge: 125, mais: 30, tomate: 160, oignon: 30, ail: 0.4, emm: 25 }, e: ['Fais revenir oignon et ail, puis une cuillère de farine, paprika et cumin, 2 minutes.', 'Ajoute tomates, haricots, maïs et 10 cl de bouillon par portion.', 'Ajoute les pâtes crues, couvre et porte à ébullition.', 'Laisse mijoter 12 à 15 minutes en remuant souvent.', 'Fais fondre l’emmental dans la sauce.'], ad: 'Emmental à la place du cheddar.' },
  { id: 'chilib', n: 'Chili express bœuf et haricots', t: 30, k: 'plaque', prot: 26, note: [4.73, 127], u: 'weeknight-black-bean-chili', i: { rouge: 125, boeuf: 45, tomate: 100, conc: 30, oignon: 30, ail: 0.8, riz: 70 }, e: ['Fais revenir oignon et ail, 3 minutes.', 'Ajoute le bœuf et cuis-le bien, 6 minutes.', 'Ajoute haricots, tomates, concentré, cumin, paprika, origan et un verre d’eau.', 'Couvre 15 minutes. Sers sur le riz.'], ad: 'Haricots rouges à la place des noirs.' },
  /* Recettes simples, sans blog : pour le micro-ondes seul ou les régimes qui laissent trop peu de choix */
  { id: 'dahl', n: 'Dahl de lentilles corail', t: 25, k: 'plaque', prot: 27, i: { corail: 80, riz: 70, coco: 80, tomate: 130, oignon: 60 }, e: ['Fais revenir l’oignon émincé avec une cuillère de curry.', 'Ajoute lentilles, tomates, coco et un grand verre d’eau par portion.', 'Laisse mijoter 18 minutes en remuant. Cuis le riz à côté.'] },
  { id: 'chili', n: 'Chili aux haricots rouges', t: 25, k: 'plaque', prot: 19, i: { rouge: 125, mais: 60, tomate: 200, riz: 70, oignon: 60 }, e: ['Fais dorer l’oignon avec cumin et paprika.', 'Verse tomates, haricots et maïs rincés.', 'Mijote 15 minutes et sers sur le riz.'] },
  { id: 'patesthon', n: 'Pâtes tomate et thon', t: 15, k: 'plaque', prot: 31, i: { pates: 90, thon: 56, tomate: 130, oignon: 40 }, e: ['Cuis les pâtes, garde un peu d’eau de cuisson.', 'Fais fondre l’oignon, ajoute les tomates, 8 minutes.', 'Mélange le tout avec le thon hors du feu.'] },
  { id: 'poulet', n: 'Poulet, riz et brocolis', t: 20, k: 'plaque', prot: 40, i: { poulet: 125, riz: 70, brocoli: 200 }, e: ['Cuis le riz.', 'Dore le poulet en morceaux, 8 à 10 minutes, jusqu’à ce qu’il soit blanc à cœur.', 'Réchauffe les brocolis dans la même poêle, un filet de citron si tu en as.'] },
  { id: 'tortilla', n: 'Omelette épaisse aux épinards', t: 25, k: 'plaque', prot: 25, i: { oeuf: 3, pdt: 200, epinard: 100 }, e: ['Fais cuire les pommes de terre en fines rondelles, à couvert, 12 minutes.', 'Ajoute les épinards et laisse l’eau s’évaporer.', 'Verse les œufs battus, feu doux, 6 minutes.'] },
  { id: 'shak', n: 'Œufs à la tomate et pois chiches', t: 20, k: 'plaque', prot: 27, i: { oeuf: 2, tomate: 200, pois: 130, oignon: 60, semoule: 50 }, e: ['Fais revenir l’oignon, ajoute tomates, pois chiches, cumin.', 'Laisse réduire 10 minutes et creuse des puits.', 'Casse les œufs dedans, couvre 5 minutes. Sers avec la semoule.'] },
  { id: 'nouilles', n: 'Nouilles sautées au tofu', t: 15, k: 'plaque', prot: 30, i: { tofu: 125, nouilles: 80, wok: 200, soja: 15 }, e: ['Presse le tofu dans un torchon, coupe-le et fais-le dorer.', 'Ajoute les légumes encore surgelés, feu vif.', 'Termine avec les nouilles cuites et la sauce soja.'] },
  { id: 'sallent', n: 'Salade de lentilles, œuf et carotte', t: 25, k: 'plaque', prot: 32, i: { verte: 80, oeuf: 2, carotte: 100, oignon: 40 }, e: ['Cuis les lentilles 20 minutes, départ eau froide.', 'Cuis les œufs 9 minutes dans la même casserole.', 'Mélange avec carotte râpée, oignon, moutarde et vinaigre.'] },
  { id: 'currypois', n: 'Curry pois chiches et épinards', t: 20, k: 'plaque', prot: 19, i: { pois: 130, epinard: 150, coco: 80, riz: 70, oignon: 60 }, e: ['Fais revenir l’oignon et le curry.', 'Ajoute pois chiches, épinards et coco, 10 minutes.', 'Sers avec le riz.'] },
  { id: 'wrap', n: 'Wraps poulet et carotte', t: 15, k: 'plaque', prot: 39, i: { tortilla: 2, poulet: 125, carotte: 80, blanc: 50 }, e: ['Dore le poulet en lanières, 8 minutes, jusqu’à cuisson complète.', 'Mélange fromage blanc, citron ou moutarde, sel.', 'Garnis les tortillas avec la carotte râpée et roule.'] },
  { id: 'rizsaute', n: 'Riz sauté aux œufs et petits pois', t: 15, k: 'plaque', prot: 26, i: { riz: 80, oeuf: 2, petits: 120, carotte: 60, soja: 15 }, e: ['Utilise du riz cuit refroidi au frigo.', 'Fais sauter carotte et petits pois 5 minutes.', 'Ajoute le riz, pousse-le, brouille les œufs, mélange avec la sauce soja.'] },
  { id: 'bolo', n: 'Bolognaise de lentilles', t: 30, k: 'plaque', prot: 29, i: { pates: 90, verte: 60, tomate: 200, carotte: 60, oignon: 60 }, e: ['Fais revenir oignon et carotte en petits dés.', 'Ajoute lentilles, tomates et un verre d’eau par portion, 25 minutes.', 'Mélange aux pâtes.'] },
  { id: 'four', n: 'Plaque de légumes et pois chiches rôtis', t: 40, k: 'four', prot: 16, i: { pdt: 250, carotte: 150, pois: 130, oignon: 60, citron: .25 }, e: ['Coupe tout en morceaux, huile, paprika, sel.', 'Étale avec les pois chiches bien séchés.', '30 minutes à 210 °C, puis un filet de citron.'] },
  { id: 'semthon', n: 'Semoule au thon et pois chiches', t: 8, k: 'micro', prot: 34, i: { semoule: 80, thon: 56, pois: 80, mais: 50, citron: .25 }, e: ['Couvre la semoule d’eau bouillante, 5 minutes.', 'Égrène avec une cuillère d’huile.', 'Ajoute le reste et le citron.'] },
  { id: 'taboule', n: 'Taboulé express aux pois chiches', t: 10, k: 'micro', prot: 21, i: { semoule: 80, pois: 130, carotte: 80, citron: .5 }, e: ['Couvre la semoule d’eau bouillante, 5 minutes.', 'Râpe la carotte, rince les pois chiches.', 'Mélange avec citron, huile et herbes.'] },
  { id: 'patate', n: 'Pommes de terre garnies aux haricots', t: 12, k: 'micro', prot: 21, i: { pdt: 300, rouge: 125, blanc: 100 }, e: ['Pique les pommes de terre, 8 à 10 minutes au micro-ondes.', 'Réchauffe les haricots avec paprika et sel.', 'Ouvre, garnis, ajoute le fromage blanc.'] },
  { id: 'sardpdt', n: 'Pommes de terre et sardines', t: 12, k: 'micro', prot: 29, i: { pdt: 300, sardine: 95, citron: .25 }, e: ['Pique les pommes de terre, 8 à 10 minutes au micro-ondes.', 'Écrase les sardines avec citron et moutarde.', 'Garnis et sers chaud.'] },
  { id: 'bolriz', n: 'Bol riz, haricots rouges et maïs', t: 18, k: 'micro', prot: 17, i: { riz: 80, rouge: 125, mais: 60, carotte: 80 }, e: ['Riz et 2,5 volumes d’eau dans un grand bol, environ 14 minutes au micro-ondes.', 'Laisse reposer 5 minutes à couvert.', 'Ajoute haricots, maïs et carotte râpée, avec épices et huile.'] },
  { id: 'dahlmicro', n: 'Lentilles corail au micro-ondes', t: 18, k: 'micro', prot: 24, i: { corail: 90, coco: 80, tomate: 130, carotte: 60 }, e: ['Mélange lentilles, tomates, carotte râpée et un verre d’eau par portion dans un grand bol.', 'Micro-ondes 12 minutes, en remuant deux fois.', 'Ajoute coco et curry, 2 minutes de plus.'] }
];
const PETITDEJ = [
  { n: 'Porridge banane', i: { avoine: 60, lait: 250, banane: 120 }, prot: 17 }, { n: 'Porridge soja et banane', i: { avoine: 60, bsoja: 250, banane: 120 }, prot: 17 },
  { n: 'Fromage blanc, banane, galettes de riz', i: { blanc: 200, banane: 120, galette: 18 }, prot: 17 }, { n: 'Galettes de riz, cacahuète, banane', i: { galette: 36, beurre: 30, banane: 120 }, prot: 12 }
];

/* ---------- Science ---------- */
const SCIENCE = [
  { t: 'Deux séances par semaine suffisent pour commencer', d: 'L’OMS recommande du renforcement au moins 2 jours par semaine, et 150 à 300 minutes d’activité modérée. Elle rappelle qu’un peu vaut mieux que rien.', a: 'Tu choisis 2, 3 ou 4 séances, et la marche monte par paliers vers 150 minutes.', s: 'OMS, lignes directrices 2020', u: 'https://www.ncbi.nlm.nih.gov/books/NBK566048/' },
  { t: 'Le meilleur programme est celui que tu continues', d: 'La position 2026 du collège américain de médecine du sport, basée sur 137 revues, place la régularité et l’adaptation à la personne devant les réglages fins.', a: 'Le test de départ, tes ressentis et le bouton « Plus facile » modifient le programme.', s: 'ACSM, 2026', u: 'https://acsm.org/science-spotlight-acsm-releases-new-position-stand-on-resistance-training/' },
  { t: 'Une petite dose donne déjà des résultats', d: 'Une synthèse de 2024 sur les doses minimales montre des gains de force avec très peu de séries, surtout chez les débutants.', a: 'Séances de 10 minutes possibles, et une version de 5 minutes pour les jours difficiles.', s: 'Revue sur la dose minimale, 2024', u: 'https://pubmed.ncbi.nlm.nih.gov/38509414/' },
  { t: 'Un élastique peut remplacer une salle', d: 'Une méta-analyse de 8 essais ne trouve pas de différence nette de force entre élastiques et machines ou haltères.', a: 'Tout se fait avec ton tapis, ton élastique et tes poids, plus une chaise ou un mur.', s: 'Lopes et al., 2019', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6383082' },
  { t: 'Pas besoin de finir à bout', d: 'Aller jusqu’à l’échec musculaire n’apporte qu’un avantage négligeable pour le muscle.', a: 'La consigne est toujours de garder 1 à 3 répétitions en réserve.', s: 'Refalo et al., 2023', u: 'https://pubmed.ncbi.nlm.nih.gov/36334240/' },
  { t: 'Le plaisir pendant l’effort prédit la suite', d: 'Ce que tu ressens pendant une séance modérée est lié à ton activité future. Ce que tu ressens après, non.', a: 'Je te demande ton ressenti à chaque fin de séance et j’ajuste la suivante.', s: 'Rhodes et Kates, 2015', u: 'https://link.springer.com/10.1007/s12160-015-9704-5' },
  { t: 'Une habitude prend environ deux mois, souvent plus', d: 'Médiane de 59 à 66 jours selon une revue de 2024, avec des écarts de 4 à 335 jours.', a: 'La montagne compte 36 étapes : environ 12 semaines à 3 séances.', s: 'Singh et al., 2024', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/' },
  { t: 'Revenir compte plus que ne jamais rater', d: 'Dans une étude géante sur plus de 60 000 membres de salles, l’idée la plus efficace récompensait le retour après une absence (27 % de visites en plus pendant 4 semaines).', a: 'Pas de série à perdre. Après une pause, tu gagnes une pierre de retour et la séance s’allège.', s: 'Milkman et al., Nature, 2021', u: 'https://www.hks.harvard.edu/publications/megastudies-improve-impact-applied-behavioural-science' },
  { t: 'Décider quand et où aide à le faire', d: 'Les plans du type « après telle chose, je fais ma séance » ont un effet positif, petit mais répété dans les essais.', a: 'Ta séance est accrochée à un moment de ta journée, avec un rappel d’agenda.', s: 'Méta-analyse, 2018', u: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6235272/' },
  { t: 'Le jeu motive, à petite dose', d: 'Seize essais montrent un effet petit à moyen de la ludification sur l’activité physique.', a: 'Une montagne, des pierres, quelques objets. Pas de classement ni de punition.', s: 'Méta-analyse JMIR, 2022', u: 'https://www.jmir.org/2022/1/e26779/' },
  { t: 'Des protéines, sans excès', d: 'Pour prendre du muscle, les bénéfices plafonnent vers 1,6 g par kilo et par jour, et le gain supplémentaire reste modeste.', a: 'Des recettes de 16 à 40 g par portion. Aucun complément à acheter.', s: 'Morton 2018 et Nunes 2022', u: 'https://pubmed.ncbi.nlm.nih.gov/35187864/' },
  { t: 'Couper les longues périodes assises', d: 'L’Anses conseille de marcher 3 à 5 minutes toutes les 30 minutes.', a: 'Une habitude dédiée arrive au quatrième camp.', s: 'Anses, 2025, via Vidal', u: 'https://www.vidal.fr/actualites/36838-contre-les-dangers-de-la-sedentarite-marcher-un-peu-toutes-les-30-minutes-est-desormais-recommande.html' }
];
