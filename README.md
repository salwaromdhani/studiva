# Studiva — communauté étudiante

Application Angular de gestion et de découverte des profils étudiants, réalisée pour le DS2 Spring Boot / Angular. L’interface responsive reprend l’identité communautaire de la maquette et consomme les données du backend Studiva.

## Fonctionnalités Angular

- Liste des étudiants avec recherche et filtres par niveau, année, filière et classe/groupe.
- Portraits de démonstration associés aux profils connus, avec initiales en remplacement pour les autres étudiants.
- Création et modification des profils avec établissement ESB, niveau, année, filière dépendante du niveau et classe/groupe facultatif, ainsi qu’une photo choisie sur l’appareil ou fournie par URL.
- Consultation du profil et suppression avec confirmation.
- Fil social : publications et commentaires recherchables par texte et filtrables selon le profil académique de leurs auteurs; images, vidéos MP4/WebM importées (50 Mo maximum), hashtags associables et réactions emoji.
- Sélecteurs d’emojis accessibles directement dans les publications, les légendes vidéo, les commentaires et les messages.
- Messagerie privée individuelle : connexion avec le compte étudiant, recherche de conversations par nom, filière, classe ou message, conversations horodatées et édition/suppression des messages envoyés.
- Agenda du campus : rentrée, vacances, cours, examens, séminaires, événements et workshops répartis par semestre.
- Routes Angular, service `HttpClient`, pipe de recherche et communication parent-enfant avec `@Input` / `@Output`.
- Les erreurs du backend sont affichées dans l’interface.
- Les dates de l’agenda sont des exemples à remplacer par le calendrier officiel de l’établissement.

## Organisation du frontend

```text
src/app/
├── components/
│   ├── students/       # liste, formulaire, détail et carte étudiant
│   ├── agenda/         # calendrier du campus
│   └── social/         # fil d’actualité et messagerie
├── model/              # modèles étudiants et sociaux
├── filieres.ts         # établissement, niveaux, années et filières
├── service/            # accès HttpClient et services d’état
├── shared/             # utilitaires et pipe de recherche
├── app.routes.ts       # configuration des routes
└── app.*               # composant racine et configuration
```

Les dossiers `student-list` et `student-form` appliquent le modèle générique de liste et formulaire à l’entité Étudiant.

## Routes

| Route | Écran |
| --- | --- |
| `/etudiants` | Liste et recherche |
| `/etudiants/nouveau` | Création |
| `/etudiants/:id` | Détail du profil |
| `/etudiants/:id/modifier` | Modification |
| `/agenda` | Calendrier universitaire de démonstration |
| `/fil-actualite` | Publications, commentaires, hashtags et réactions |
| `/messages` | Messagerie privée (connexion requise) |

## Backend

Le service utilise l’API REST `GET /api/etudiants`, `POST /api/etudiants`, `GET /api/etudiants/:id`, `PUT /api/etudiants/:id` et `DELETE /api/etudiants/:id`. Les profils comprennent les informations académiques `etablissement`, `niveau`, `annee`, `filiere` et `classeGroupe`; l’API valide la cohérence entre niveau, année et filière. Les photos de profil peuvent être téléversées en JPG/PNG (5 Mo maximum) ou conservées par URL HTTP(S).

La messagerie utilise une session HTTP-only après connexion avec l’adresse e-mail et le mot de passe du compte étudiant. Les messages sont visibles uniquement par leurs participants; seul l’expéditeur peut modifier ou supprimer les siens.

En développement, `proxy.conf.json` transmet `/api` et `/uploads` vers `http://localhost:8081` afin d’éviter les problèmes CORS. Démarrez d’abord le backend Spring Boot sur ce port, puis lancez le frontend :

```bash
npm install
npm start
```

Pour utiliser un autre serveur, modifiez la cible `target` dans `proxy.conf.json`. En production, configurez le serveur web pour transmettre `/api` au backend.

## Vérification

```bash
npm test
npm run build
```
