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
- Historique d’appel
- Liens rapides

Liens rapides : les cinq liens d’origine se renomment (`quickLinkLabels`), les liens ajoutés sont dans `customQuickLinks`. Un nom effacé redevient celui d’origine ; un lien ajouté apparaît en haut dès qu’il a une adresse.

### Dossier et tags

- Agentor Bridge
- Données importées
- Modèles du CRM
- Tags du dossier
- Noms de produits
- Tags proposés

## Domaines retirés de la navigation

Les écrans génériques Produits, Firmware, Logiciel, Drivers et Tags ne sont plus exposés dans Paramètres. Le système de tags reste actif dans les contenus et les champs dynamiques, mais ne possède plus de sous-menu d’administration.

Les données locales historiques de ces domaines ne sont pas supprimées. Elles restent lisibles par les fonctions existantes afin d’éviter toute perte lors de la migration, sans réintroduire leurs écrans dans la navigation.
