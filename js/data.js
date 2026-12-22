/* Contenu du parcours : domaines, valeurs, questions et définitions des modules. */
export const DOMAINES = [
  ['spirit', 'Spiritualité'], ['couple', 'Couple et mariage'], ['foyer', 'Foyer et maison'], ['familles', 'Familles'],
  ['sante', 'Santé physique'], ['emo', 'Santé émotionnelle'], ['fin', 'Finances'], ['carriere', 'Carrière professionnelle'],
  ['etudes', 'Études et formation'], ['entre', 'Entrepreneuriat'], ['eglise', 'Église et service communautaire'], ['loisirs', 'Loisirs et relations sociales']
].map(([v, l]) => ({ v, l }));
export const DOM_LABEL = Object.fromEntries(DOMAINES.map(d => [d.v, d.l]));
export const VALEURS = ['Foi', 'Amour', 'Honnêteté', 'Fidélité', 'Respect', 'Discipline', 'Responsabilité', 'Générosité', 'Excellence', 'Famille', 'Liberté', 'Apprentissage', 'Solidarité', 'Intégrité', 'Humilité', 'Patience', 'Gratitude', 'Courage', 'Paix', 'Travail'];
export const CITATIONS = [
  'La constance l’emporte sur la perfection.', 'Ce que nous faisons chaque jour compte plus que ce que nous faisons une fois.',
  'Ensemble, on va plus loin, et on s’y rend mieux.', 'Un plan est un point de départ, pas une promesse de ne jamais changer de route.',
  'Écouter avant de décider : c’est déjà avancer.'
];
export const PRIORITES = ['Haute', 'Moyenne', 'Basse'];
export const STATUTS = ['Brouillon', 'À faire', 'En cours', 'Terminé', 'En pause', 'Révisé (imprévu)', 'Abandonné'];
export const NATURES = ['Revenu', 'Dépense fixe', 'Dépense variable', 'Charge familiale', 'Épargne', 'Investissement', 'Dette et remboursement', 'Fonds d’urgence', 'Budget de projet'];
export const CAT_CAL = ['Échéance', 'Événement familial', 'Rendez-vous du couple', 'Engagement spirituel', 'Examen ou formation', 'Projet professionnel', 'Activité entrepreneuriale', 'Église', 'Congé ou voyage', 'Repos, sans engagement'];
export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/* Modules du menu : id, titre, groupe */
export const MODULES = [
  { id: 'accueil', t: 'Accueil', g: '' },
  { id: 'parcours', t: 'Notre parcours', g: '' },
  { id: 'bilan', t: '2 · Bilan de l’année précédente', g: 'Réfléchir', parcours: 1 },
  { id: 'valeurs', t: '3 · Identité et valeurs', g: 'Réfléchir', parcours: 1 },
  { id: 'vision', t: '4 · Vision à long terme', g: 'Réfléchir', parcours: 1 },
  { id: 'mission', t: '5 · Mission de vie et familiale', g: 'Réfléchir', parcours: 1 },
  { id: 'roue', t: '6 · Roue de la vie', g: 'Réfléchir', parcours: 1 },
  { id: 'dialogues', t: 'Dialogue à deux', g: 'Réfléchir' },
  { id: 'objectifs_lt', t: '7 · Objectifs à long terme', g: 'Planifier', parcours: 1 },
  { id: 'objectifs', t: '8 · Objectifs de l’année', g: 'Planifier', parcours: 1 },
  { id: 'mandala', t: '9 · Mandala Chart 9×9', g: 'Planifier', parcours: 1 },
  { id: 'woop', t: '10 · WOOP et risques', g: 'Planifier', parcours: 1 },
  { id: 'budget', t: '11 · Budget familial', g: 'Planifier', parcours: 1 },
  { id: 'cycles', t: '12 · Cycles de 12 semaines', g: 'Planifier', parcours: 1 },
  { id: 'calendrier', t: '13 · Calendrier et routines', g: 'Organiser', parcours: 1 },
  { id: 'habitudes', t: '14 · Habitudes', g: 'Organiser', parcours: 1 },
  { id: 'revues', t: '15 · Revues et bilans', g: 'Organiser' },
  { id: 'dashboard', t: '17 · Tableau de bord', g: 'Piloter' },
  { id: 'charte', t: '16 · Notre projet de vie', g: 'Piloter' },
  { id: 'imprevus', t: 'Imprévus', g: 'Piloter' },
  { id: 'memoire', t: 'Mémoire du couple', g: 'Piloter' },
  { id: 'annees', t: '18 · Années et archives', g: 'Piloter' },
  { id: 'params', t: 'Paramètres et sauvegarde', g: 'Piloter' }
];

/* Modules guidés : ind = espace individuel (privé par défaut), com = espace commun */
const q = (k, l, ex, t = 'area') => ({ k, l, t, ex });
export const SCHEMAS = {
  bilan: {
    store: 'bilan', titre: 'Bilan de l’année précédente', perYear: true,
    intro: 'Avant de regarder devant, regardons derrière. Chacun répond d’abord seul, puis vous partagez ce que vous voulez et vous en parlez ensemble, sans juger ni comparer.',
    ind: { titre: 'Mon bilan', champs: [
      q('r1', '1. Quelles sont mes cinq plus grandes réussites ?', 'Un diplôme obtenu, une décision courageuse…'), q('r2', '2. Quelles difficultés ai-je rencontrées ?'),
      q('r3', '3. Qu’ai-je appris ?'), q('r4', '4. Quelles décisions ont été bénéfiques ?'), q('r5', '5. Quels comportements dois-je améliorer ?'),
      q('r6', '6. Quelles opportunités ai-je manquées ?'), q('r7', '7. De quoi suis-je reconnaissant·e ?'), q('r8', '8. Quelles relations dois-je entretenir davantage ?'),
      q('r9', '9. Qu’est-ce que je souhaite laisser derrière moi ?'), q('r10', '10. Qu’est-ce que je souhaite construire ?')] },
    com: { titre: 'Notre synthèse', champs: [
      q('discussion', 'Notes de notre discussion', 'Ce qui nous a surpris dans les réponses de l’autre.'),
      q('reussites', 'Nos réussites'), q('difficultes', 'Nos difficultés'), q('apprentissages', 'Nos apprentissages'), q('regrets', 'Nos regrets'),
      q('decisions', 'Nos décisions pour la nouvelle année')] }
  },
  valeurs: {
    store: 'valeurs', titre: 'Identité, valeurs et principes', perYear: false,
    intro: 'Vos valeurs guident vos priorités. Choisissez-en quelques-unes, classez-les, puis dites ce qu’elles signifient concrètement pour vous.',
    ind: { titre: 'Mes valeurs', champs: [{ k: 'mes', t: 'valeurs', l: 'Mes valeurs fondamentales' }] },
    com: { titre: 'Nos valeurs communes', champs: [
      { k: 'communes', t: 'valeurs', l: 'Nos valeurs communes' },
      q('nonneg', 'Nos principes non négociables', 'Ce que nous ne ferons jamais, quoi qu’il arrive.'),
      q('regles', 'Nos règles de fonctionnement familial', 'Comment nous prenons les décisions, partageons les tâches…')] },
    comparer: 'valeurs'
  },
  vision: {
    store: 'vision', titre: 'Vision à long terme', perYear: false,
    intro: 'Décrivez la vie que vous voulez construire. Commencez loin (20 ans) puis revenez vers aujourd’hui : la vision guidera vos objectifs annuels.',
    ind: { titre: 'Ma vision', champs: [
      q('h1', 'Dans 1 an'), q('h3', 'Dans 3 ans'), q('h5', 'Dans 5 ans'), q('h10', 'Dans 10 ans'), q('h20', 'Dans 20 ans'),
      q('v1', 'Quel genre de couple souhaitons-nous devenir ?'), q('v2', 'Quel environnement souhaitons-nous offrir à notre famille ?'), q('v3', 'Où aimerions-nous vivre ?'),
      q('v4', 'Quelle situation financière souhaitons-nous construire ?'), q('v5', 'Quel niveau de liberté financière recherchons-nous ?'), q('v6', 'Quelle place voulons-nous donner à la foi ?'),
      q('v7', 'Quelles expériences souhaitons-nous vivre ?'), q('v8', 'Quel héritage souhaitons-nous laisser ?'), q('v9', 'Quelle contribution souhaitons-nous apporter à la société ?')] },
    com: { titre: 'Notre vision commune', champs: [
      q('h1', 'Dans 1 an'), q('h3', 'Dans 3 ans'), q('h5', 'Dans 5 ans'), q('h10', 'Dans 10 ans'), q('h20', 'Dans 20 ans'),
      q('v1', 'Le couple que nous voulons devenir'), q('v2', 'L’environnement offert à notre famille'), q('v3', 'Où nous voulons vivre'), q('v4', 'Notre situation financière'),
      q('v5', 'Notre liberté financière'), q('v6', 'La place de la foi'), q('v7', 'Nos expériences'), q('v8', 'Notre héritage'), q('v9', 'Notre contribution à la société'),
      { k: 'g', t: 'gen', l: 'Générer le brouillon de « Notre vision de vie »', to: 's', from: ['h1', 'h5', 'h10', 'v1', 'v2', 'v8'], titre: ['Dans 1 an', 'Dans 5 ans', 'Dans 10 ans', 'Notre couple', 'Notre famille', 'Notre héritage'] },
      { k: 's', t: 'area', l: 'Notre vision de vie (synthèse)', rows: 8 }] }
  },
  mission: {
    store: 'mission', titre: 'Mission de vie et mission familiale', perYear: false,
    intro: 'Une mission répond à « pourquoi » : pourquoi faisons-nous ce que nous faisons ? Écrivez la vôtre, puis construisez celle de votre famille.',
    ind: { titre: 'Ma mission', champs: [
      q('identite', 'Mon identité : qui suis-je ?'), q('convictions', 'Mes convictions'), q('talents', 'Mes talents'), q('resp', 'Mes responsabilités'), q('motiv', 'Mes motivations'), q('contrib', 'Ma contribution au monde'),
      { k: 'g', t: 'gen', l: 'Générer un brouillon de ma mission', to: 'mission', from: ['identite', 'talents', 'contrib'], titre: ['Je suis', 'Mes talents', 'Ma contribution'] },
      { k: 'mission', t: 'area', l: 'Ma déclaration de mission', rows: 5 }] },
    com: { titre: 'Notre mission familiale', champs: [
      q('pourquoi', 'Pourquoi voulons-nous construire cette famille et quel impact voulons-nous avoir autour de nous ?'),
      { k: 'g', t: 'gen', l: 'Générer un brouillon de notre mission', to: 'declaration', from: ['pourquoi'], titre: ['Notre famille existe pour'] },
      { k: 'declaration', t: 'area', l: 'Notre déclaration de mission familiale', rows: 5 }, { k: 'valide', t: 'check', l: 'Nous validons cette mission ensemble' }] }
  },
  dialogues: {
    store: 'dialogue', titre: 'Dialogue à deux', perYear: false,
    intro: 'Une question à la fois : chacun répond de son côté, vous partagez, puis vous enregistrez votre décision commune.',
    ind: { titre: 'Ma réponse', champs: [
      q('d1', 'Quelle place souhaitons-nous accorder à nos familles respectives dans l’organisation de notre foyer ?'), q('d2', 'Comment voulons-nous nous répartir les tâches de la maison ?'),
      q('d3', 'Comment voulons-nous décider des grosses dépenses ?'), q('d4', 'Quel rythme voulons-nous pour nos moments à deux ?'), q('d5', 'Comment voulons-nous gérer nos désaccords ?'),
      q('d6', 'Quelle place donnons-nous à nos carrières, à nos études et à nos projets personnels ?')] },
    com: { titre: 'Nos décisions', champs: [
      q('d1', 'Décision : familles respectives'), q('d2', 'Décision : tâches de la maison'), q('d3', 'Décision : grosses dépenses'), q('d4', 'Décision : moments à deux'), q('d5', 'Décision : désaccords'), q('d6', 'Décision : carrières, études, projets')] }
  },
  finances: {
    store: 'parametre', titre: 'Règles financières communes', perYear: false, cache: true,
    ind: null, com: { titre: 'Nos règles', champs: [q('regles', 'Nos règles de gestion financière commune', 'Qui paie quoi, seuil de dépense à décider à deux, part d’épargne…')] }
  },
  charte: {
    store: 'parametre', titre: 'Compléments de notre projet de vie', perYear: false, cache: true,
    ind: null, com: { titre: 'Notre organisation', champs: [
      q('communication', 'Nos règles de communication', 'Nous parlons des sujets difficiles avant la fatigue du soir…'),
      q('organisation', 'Notre organisation (routines, réunions, rôles)'), q('engagements', 'Nos engagements l’un envers l’autre')] }
  }
};

export const REVUES = {
  hebdomadaire: ['Qu’avons-nous accompli ?', 'Qu’est-ce qui n’a pas été fait ?', 'Pourquoi ?', 'Quelles sont nos trois priorités de la semaine suivante ?', 'Avons-nous suffisamment pris soin de notre relation ?'],
  mensuelle: ['Quels objectifs avancent ?', 'Quels objectifs stagnent ?', 'Quelles difficultés rencontrons-nous ?', 'Quelle est notre situation financière ?', 'Comment évolue notre équilibre de vie ?'],
  trimestrielle: ['Bilan du cycle', 'Résultats obtenus', 'Objectifs à conserver', 'Objectifs à modifier', 'Nouveaux engagements'],
  annuelle: ['Bilan complet', 'Comparaison entre prévisions et résultats', 'Évolution de nos domaines de vie', 'Leçons apprises', 'Préparation de l’année suivante']
};
