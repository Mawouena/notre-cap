/* Configuration générale de NOTRE CAP. Aucun secret ici : ce fichier est public. */
export const CONFIG = {
  nom: 'NOTRE CAP',
  version: '1.0.0',
  utilisateurs: ['Espoire', 'Mawéna'],
  annee: 2027,                 // année de planification par défaut
  devise: 'MAD',
  fuseau: 'Africa/Casablanca',
  limites: { commun: 5, individuel: 5 },   // nombre indicatif d'objectifs majeurs (modifiable dans Paramètres)
  // URL de l'application web Google Apps Script (se termine par /exec).
  // Peut aussi être saisie dans Paramètres > Synchronisation, sans modifier ce fichier.
  endpoint: ''
};
