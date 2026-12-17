# Écarts et décisions

## 2026-07-25 — Documentation absente de la branche distante

Après synchronisation avec `origin/main` au commit `f17635c5`, ni `AGENTS.md` ni `docs/agentor/` n’étaient présents dans la branche. La mémoire canonique a donc été réinitialisée avec les notes strictement nécessaires au changement S-Task / F-Task.

## 2026-07-25 — Compatibilité des templates de Task

Décision : tout template historique sans champ `kind` est considéré comme une F-Task.

Raison : avant cette évolution, l’action d’application d’un template ouvrait toujours la boîte libre. Cette normalisation préserve donc le comportement existant et évite de transformer silencieusement les données utilisateur.

Les nouveaux templates S-Task utilisent explicitement `kind: "s-task"` et `taskSections`. Leur contenu aplati reste renseigné pour les anciennes intégrations.

## 2026-07-25 — Menus de recherche

L’étoile de la catégorie Favoris est placée après son nom dans les menus mail et Task. Le bouton Retour possède une règle de survol dédiée, prioritaire sur le survol générique des résultats, afin qu’aucun faux état de résultat ne soit affiché.

## 2026-07-25 — Réorganisation des paramètres

Décision : Produits génériques, Firmware, Logiciel, Drivers et Tags sont retirés de la navigation Paramètres. La notion de produit visible est désormais réservée au domaine Troubleshotgun.

Les données locales historiques et les normaliseurs correspondants sont conservés. Les supprimer aurait rendu les migrations destructrices et rompu la compatibilité avec les profils existants. Le système de tags reste utilisable par les contenus, sans sous-menu dédié.

Le catalogue Spare Parts est présenté comme des groupes SKU dans l’interface. Son modèle de stockage historique est conservé afin que les références et guides existants restent disponibles.

## 2026-07-25 — Catégories S-Task et F-Task

Décision : les catégories de templates S-Task et F-Task sont séparées par `TaskTemplateCategory.kind`.

Les catégories historiques sans type sont rattachées aux F-Task, conformément à la migration des templates historiques. Une catégorie S-Task par défaut est ajoutée si nécessaire et les associations incompatibles sont réparées vers la première catégorie du bon type.

## 2026-10-29 — Suppression de la numérotation des S-Task

Décision (demande de Sirlian) : le système de numérotation des S-Task et de la timeline est retiré complètement.

- Le compteur « Mail précédent / Mail suivant » et l’état `taskMailNumber` sont supprimés.
- Le titre ne reçoit plus de préfixe `(N)` et les lignes de timeline ne reçoivent plus de suffixe ` (N)`, ni dans l’éditeur ni dans le texte copié vers le CRM.
- Les brouillons existants : seul le préfixe `(N) ` du titre est retiré automatiquement (`stripLegacyTaskNumbering`). Les lignes de timeline déjà écrites ne sont jamais réécrites, car un nombre entre parenthèses peut être du contenu saisi.
- Insertion d’un fragment dans la timeline : seule une répétition immédiate est ignorée (`taskSectionEndsWithFragment`). Les autres sections gardent un fragment une seule fois (`taskSectionHasFragment`, qui ignore encore un ancien suffixe numéroté).

## 2026-12-17 — Dashboards dans un tiroir, appels et Troubleshotgun en popup

Décision (demande de Sirlian) : la disposition de la v2.0.53 est gardée, seuls les dashboards changent de place.

- Rappels, Procédures, Calculateur, SKU, Notes et Ascii Wall sont des onglets sous le mail, dans un tiroir à hauteur réglable. Un titre glissé hors de la barre ouvre le dashboard dans sa propre fenêtre ; la fermer ramène l’onglet.
- Les appels et Troubleshotgun sont des popups déplaçables. Troubleshotgun s’ouvre au bout de la recherche de modèles.
- Les boutons Produit et Client de la barre du dossier copient les mêmes blocs que Cairm (`src/lib/caseCopy.ts`).
- L’ancienne fenêtre Procédures et le catalogue en fenêtre sont retirés.

## 2026-12-17 — Un onglet par dossier

Décision (demande de Sirlian) : l’onglet principal qui suivait le CRM, avec ses cinq derniers dossiers, est remplacé par des onglets ordinaires (`src/lib/caseTabs.ts`).

- Le premier dossier ouvert prend l’onglet en attente, chaque autre dossier ouvre le sien. Un dossier n’en remplace jamais un autre, et il n’y a plus de nombre maximal d’onglets.
- Un onglet se ferme à la main. L’épingle le verrouille : il n’a plus de croix.
- Le bouton liste, tout à gauche, garde les dix derniers onglets fermés avec leurs brouillons. Les valeurs du client d’un onglet fermé ne sont pas enregistrées sur le disque.
- Un onglet fermé ne revient que si le dossier est rouvert dans le CRM (`openedAt` plus récent que la fermeture).
- Anciennes données : l’onglet principal devient un onglet ordinaire, son historique rejoint les onglets fermés, les onglets épinglés restent épinglés.

## 2026-12-17 — Titres de la S-Task sans triangle

Décision (demande de Sirlian) : le titre d’une section est exactement celui des paramètres. Le « ► » ajouté d’office est retiré, y compris dans les brouillons existants.

## 2026-12-17 — Lien du dossier et pages d’édition

Décision (demande de Sirlian) :

- Chaque onglet garde l’adresse de son dossier, même fermé. Un double-clic sur son titre ouvre la page du CRM.
- Les boutons T, S et A deviennent Tag, Sélecteur et Ajout : ils se glissent dans le texte avec un aperçu, un clic n’ajoute plus rien.
- Les pages d’édition ont des colonnes réglables et des zones de texte à la hauteur de leur contenu.
- Chaque page des paramètres a son aide « ? ».
- La page Historique d’appel est retirée, la fenêtre d’appel garde son historique.
