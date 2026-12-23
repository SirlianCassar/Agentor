// What the « ? » of each settings page says: what the page is for, then what
// is worth knowing about it.
import type { SettingsTab } from './settingsNavigation'

export interface SettingsHelpText {
  purpose: string
  points: string[]
}

const TOKENS = 'Tag, Sélecteur et Ajout se glissent à l’endroit voulu d’un texte : l’aperçu montre le résultat avant de lâcher, Échap annule.'
const ORDER = 'Glisse une ligne de la liste pour changer l’ordre.'
const SAVE = 'Rien n’est enregistré avant « Sauver ».'
const WIDTHS = 'Les séparations entre les colonnes se déplacent. Un double-clic remet la largeur d’origine.'

export const settingsHelp: Record<SettingsTab, SettingsHelpText> = {
  preferences: {
    purpose: 'Régler la taille de l’interface et l’apparence du texte copié.',
    points: [
      'Le zoom agrandit toute l’interface, la taille du texte seulement les textes.',
      'La police et la taille du texte copié sont celles du mail une fois collé.',
    ],
  },
  dashboard: {
    purpose: 'Sauvegarder, transférer ou effacer tes données.',
    points: [
      '« Exporter » met tout le contenu et les paramètres dans un fichier.',
      '« Importer » ajoute le contenu d’un fichier. Avec Maj enfoncée, il remplace tout.',
      'Les mails copiés peuvent être gardés sur cet ordinateur, puis téléchargés.',
    ],
  },
  updates: {
    purpose: 'Voir la version installée et chercher une mise à jour.',
    points: ['Une mise à jour téléchargée s’installe depuis cette page.'],
  },
  contents: {
    purpose: 'Voir tous les mails, snippets et tâches au même endroit, et agir sur plusieurs à la fois.',
    points: [
      'Coche des lignes pour les déplacer, les dupliquer, les mettre en favori ou les supprimer.',
      '« À vérifier » réunit les contenus incomplets.',
      'La corbeille garde ce qui est supprimé jusqu’à ce que tu la vides.',
      'Clique sur un nom pour modifier son texte, ses traductions ou voir où il sert.',
    ],
  },
  templates: {
    purpose: 'Écrire les mails prêts à charger.',
    points: [
      TOKENS,
      '« Tâche associée » : ce que le mail ajoute à la tâche quand tu le charges.',
      '« Autres langues » : les traductions du même mail. La langue du pays du dossier est proposée en premier.',
      ORDER,
      WIDTHS,
      SAVE,
    ],
  },
  templateCategories: {
    purpose: 'Ranger les mails par catégorie.',
    points: ['Choisis une catégorie pour la renommer et voir les mails qu’elle contient.', ORDER, SAVE],
  },
  snippets: {
    purpose: 'Écrire les morceaux de texte de la colonne de gauche.',
    points: [
      TOKENS,
      '« Ajout à la S-Task » : un texte ajouté à une section de la tâche en même temps que le snippet.',
      ORDER,
      WIDTHS,
      SAVE,
    ],
  },
  categories: {
    purpose: 'Ranger les snippets par catégorie et choisir leur couleur.',
    points: ['La couleur est celle affichée à côté des snippets dans la colonne de gauche.', ORDER, SAVE],
  },
  sTasks: {
    purpose: 'Écrire les modèles de S-Task, section par section.',
    points: [
      TOKENS,
      'L’aperçu montre la tâche complète, avec les titres des sections.',
      'Les titres des sections se changent dans « Mise en forme ».',
      'Une tâche masquée des listes reste disponible pour Troubleshotgun.',
      WIDTHS,
      SAVE,
    ],
  },
  sTaskCategories: {
    purpose: 'Ranger les S-Task par catégorie.',
    points: ['Choisis une catégorie pour la renommer et voir les tâches qu’elle contient.', ORDER, SAVE],
  },
  taskFormat: {
    purpose: 'Choisir les titres des quatre sections de la S-Task.',
    points: [
      'Entrée enregistre un titre, Échap annule.',
      'Un titre vidé reprend celui par défaut.',
      'La S-Task en cours suit les nouveaux titres.',
    ],
  },
  fTasks: {
    purpose: 'Écrire les modèles de F-Task : un texte libre, sans sections.',
    points: [TOKENS, 'L’aperçu montre les tags, les sélecteurs et les ajouts en couleur.', 'Une tâche masquée des listes reste disponible pour Troubleshotgun.', WIDTHS, SAVE],
  },
  fTaskCategories: {
    purpose: 'Ranger les F-Task par catégorie.',
    points: ['Choisis une catégorie pour la renommer et voir les tâches qu’elle contient.', ORDER, SAVE],
  },
  troubleshootgun: {
    purpose: 'Préparer les mails de dépannage de chaque produit.',
    points: [
      'Ajoute un produit à gauche, puis ses modèles au milieu.',
      TOKENS,
      'Une tâche peut être chargée en même temps que le mail.',
      'Les changements sont enregistrés tout de suite.',
    ],
  },
  dashboardPortal: {
    purpose: 'Écrire les procédures à suivre étape par étape.',
    points: [
      'Une étape peut avoir un code, un lien, un texte à copier et un bouton mailto.',
      '« Deux versions » donne deux suites d’étapes à la même procédure.',
      'Les changements sont enregistrés tout de suite.',
    ],
  },
  procedureMailtos: {
    purpose: 'Préparer les mails ouverts par les boutons mailto des procédures.',
    points: ['Destinataires, copie, titre et texte sont remplis d’avance.', 'Plusieurs adresses se séparent par une virgule.'],
  },
  dashboardSpareParts: {
    purpose: 'Garder les références SKU, rangées par groupe.',
    points: ['Un groupe réunit les SKU d’un même produit.', '« Guide disponible » signale qu’un guide existe.', ORDER, SAVE],
  },
  dashboardNews: {
    purpose: 'Écrire les notes du dashboard Notes.',
    points: [
      'Trois types : une note datée, un lien ou un texte à copier.',
      'Dans une note, choisis un passage puis clique sur un A pour le colorer.',
      ORDER,
      SAVE,
    ],
  },
  callTemplate: {
    purpose: 'Choisir le texte déjà présent quand tu ouvres un nouvel appel.',
    points: [TOKENS, '« Réinitialiser » remet le texte d’origine.', 'Les derniers appels se retrouvent dans la fenêtre d’appel.', 'Les changements sont enregistrés tout de suite.'],
  },
  quickLinks: {
    purpose: 'Choisir les boutons en haut à droite de la fenêtre.',
    points: ['Les liens d’origine se renomment, et tu peux en ajouter.', 'Un lien ajouté apparaît dès qu’il a une adresse.'],
  },
  connections: {
    purpose: 'Relier Agentor à l’extension Agentor Bridge, qui envoie le dossier ouvert dans le CRM.',
    points: [
      'Le jeton se copie ici et se colle dans les réglages de l’extension.',
      'Chaque dossier ouvert a son onglet. Un double-clic sur son titre ouvre sa page dans le CRM.',
    ],
  },
  caseImport: {
    purpose: 'Choisir les informations du dossier qu’Agentor garde.',
    points: ['Une information décochée n’est ni enregistrée, ni affichée, ni mise dans les tags.', 'Le numéro RQT est toujours gardé.'],
  },
  crmTemplates: {
    purpose: 'Choisir si les modèles de mail du CRM vont dans la recherche, et lesquels.',
    points: [
      'Désactivé, rien n’est lu dans le CRM pour les modèles.',
      'Un modèle ajouté plus tard dans le CRM est importé tant qu’il n’est pas décoché.',
      'La marque par défaut aide à choisir la bonne variante d’un modèle.',
    ],
  },
  caseTags: {
    purpose: 'Choisir le tag rempli par chaque information du dossier.',
    points: ['Le remplissage automatique se coupe en haut de la page.', 'Un tag sans valeur reste visible dans le texte.'],
  },
  productAliases: {
    purpose: 'Remplacer un nom de produit du CRM par celui à écrire dans les mails.',
    points: ['Les majuscules et les espaces du nom CRM ne comptent pas.', '« Produit du dossier actif » ajoute une ligne avec son nom.'],
  },
  tags: {
    purpose: 'Gérer la liste des tags proposés quand tu tapes « < ».',
    points: ['Le bas de la page rappelle comment écrire un tag, un sélecteur et un ajout.'],
  },
}
