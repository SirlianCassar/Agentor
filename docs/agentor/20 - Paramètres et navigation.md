# Paramètres et navigation

Le menu Paramètres est organisé par domaine. Seuls les écrans présents dans cette arborescence sont accessibles depuis la navigation ou les liens associés.

## Arborescence

### Général

- Affichage
- Données et sauvegarde
- Mise à jour

### Bibliothèque

- Contenus
- Mails, avec leurs catégories
- Snippets, avec leurs catégories
- S-Task, avec leurs catégories et leur mise en forme
- F-Task, avec leurs catégories
- Troubleshotgun

La notion de produit est déclarée uniquement dans Troubleshotgun. Un produit y regroupe ses modèles de mail.

### Procédures

- Procédures
- Mailto

### Catalogue

- SKU
- Notes

L’écran SKU présente des groupes de SKU et leurs guides. Son stockage reste compatible avec l’ancien catalogue Spare Parts. Notes reprend le stockage de News (`dashboardNews`), avec un genre : note, lien ou texte à copier.

### Support

- Modèle d’appel
- Liens rapides

Liens rapides : les cinq liens d’origine se renomment (`quickLinkLabels`), les liens ajoutés sont dans `customQuickLinks`. Un nom effacé redevient celui d’origine ; un lien ajouté apparaît en haut dès qu’il a une adresse.

### Dossier et tags

- Agentor Bridge
- Données importées
- Modèles du CRM
- Tags du dossier
- Noms de produits
- Tags proposés

## Pages d’édition

- À gauche, les catégories et la liste ; au milieu, le nom, les réglages courts et le texte ; à droite, ce qui accompagne le texte (tâche associée, autres langues, aperçu). Dans une fenêtre étroite, la partie droite passe sous le texte (`EditorForm`, `src/app/settings/EditorParts.tsx`).
- Les colonnes se règlent en glissant leur bord (`ColumnResizer`). Les largeurs sont communes à toutes les pages et gardées sur le poste (`agentor:settingsColumns`). Double-clic : largeur d’origine.
- Une zone de texte prend la hauteur de son contenu, jusqu’à 72 % de la fenêtre ; son coin permet de choisir une autre hauteur.
- Tag, Sélecteur et Ajout se glissent dans un champ marqué `data-token-field` (`src/app/tokenDrag.ts`). Le champ montre le résultat avant le dépôt. `placeToken` (`src/lib/tokenDrop.ts`) évite de couper un mot ou un autre tag. Un clic n’ajoute rien ; au clavier, Entrée ajoute au dernier curseur.

## Aide

Chaque page a un bouton « ? » à côté de son titre. Les textes sont dans `src/lib/settingsHelp.ts` : une page ajoutée sans texte d’aide ne compile pas.

## Domaines retirés de la navigation

Les écrans génériques Produits, Firmware, Logiciel, Drivers et Tags ne sont plus exposés dans Paramètres. Le système de tags reste actif dans les contenus et les champs dynamiques, mais ne possède plus de sous-menu d’administration.

Les données locales historiques de ces domaines ne sont pas supprimées. Elles restent lisibles par les fonctions existantes afin d’éviter toute perte lors de la migration, sans réintroduire leurs écrans dans la navigation.

L’historique d’appel n’a plus de page : il se consulte dans la fenêtre d’appel.
