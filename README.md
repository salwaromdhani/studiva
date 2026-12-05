STUDIVA : réseau social étudiant

STUDIVA est une application web de réseau social destinée aux étudiants. Un étudiant peut créer son profil, publier, commenter, réagir aux publications, suivre d'autres étudiants, utiliser des hashtags et échanger des messages privés.

Projet réalisé dans le cadre du module Développement Web avec Spring Boot et Angular :

DS1 : backend (API REST Spring Boot + MySQL) ;
DS2 : frontend (application Angular qui consomme l'API du DS1).
Contexte métier

Les étudiants échangent chaque jour sur leurs cours, leurs examens, les stages et les événements universitaires. Ces échanges sont aujourd'hui dispersés sur plusieurs réseaux sociaux généralistes, mélangés aux contenus personnels.

Problématique : comment offrir aux étudiants un espace numérique dédié, simple et interactif, pour échanger et partager autour de leur vie universitaire ?

Solution : STUDIVA, composée de :

une API REST Spring Boot qui gère les étudiants, les publications, les commentaires, les likes, les abonnements, les hashtags et les messages ;
une application Angular qui permet aux étudiants d'utiliser ces fonctionnalités dans une interface moderne.
Organisation du dépôt
studiva/
├── backend/     → API REST Spring Boot (DS1)
├── frontend/    → application Angular (DS2)
└── README.md
Technologies
Partie	Technologie	Utilisation
Backend	Java 17	langage
Backend	Spring Boot 4	framework principal
Backend	Spring Web	API REST
Backend	Spring Data JPA / Hibernate	persistance des données
Backend	Bean Validation	validation des données (@NotBlank, @Email, @Size…)
Backend	Spring Security Crypto	hachage des mots de passe
Backend	MySQL (XAMPP)	base de données
Backend	Maven	gestion des dépendances
Backend	Postman	tests des API
Frontend	Angular	framework frontend
Frontend	TypeScript	langage
Frontend	HTML / SCSS	interface et mise en forme
Frontend	HttpClient	liaison front–back (appels à l'API)
Frontend	Angular Router	navigation entre les pages
Frontend	Reactive Forms	formulaires et validation
Lancer le projet
1. Backend (Spring Boot)
Démarrer MySQL dans XAMPP (bouton Start).
Cloner le projet :
bash
git clone https://github.com/salwaromdhani/studiva.git
Importer dans Spring Tools for Eclipse : File → Import → Maven → Existing Maven Projects, puis choisir le dossier studiva/backend.
Vérifier backend/src/main/resources/application.properties :
properties
server.port=8081
spring.datasource.url=jdbc:mysql://localhost:3306/studiva?createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=
spring.jpa.hibernate.ddl-auto=update
Lancer : clic droit sur le projet → Run As → Spring Boot App. La base studiva et ses tables sont créées automatiquement.
Tester : http://localhost:8081/api/etudiants
2. Frontend (Angular)

Le backend doit être lancé avant le frontend.

bash
cd studiva/frontend
npm install
ng serve

Ouvrir ensuite : http://localhost:4200

Configuration de la connexion au backend
Élément	Adresse
Frontend Angular	http://localhost:4200
Backend Spring Boot	http://localhost:8081
Le proxy Angular

Le frontend ne contacte pas directement localhost:8081. Il passe par le proxy de développement d'Angular, défini dans frontend/proxy.conf.json :

json
{
  "/api": {
    "target": "http://localhost:8081",
    "secure": false,
    "changeOrigin": true
  },
  "/uploads": {
    "target": "http://localhost:8081",
    "secure": false,
    "changeOrigin": true
  }
}

Ce fichier est activé dans angular.json ("proxyConfig": "proxy.conf.json", configuration development de ng serve).

Fonctionnement :

Navigateur ──► http://localhost:4200/api/etudiants
                      │  (proxy Angular)
                      ▼
               http://localhost:8081/api/etudiants ──► Spring Boot ──► MySQL

Pourquoi un proxy ?

Le navigateur voit une seule adresse (localhost:4200), donc il n'y a aucun problème de CORS.
Les cookies de session de la connexion fonctionnent normalement.
Les photos de profil (/uploads/...) sont aussi servies par le backend à travers le proxy.
Les services Angular

Chaque entité a son service dans frontend/src/app/service/. Les services utilisent HttpClient avec des URL relatives, qui passent par le proxy. Exemple avec student.service.ts :

ts
@Injectable({ providedIn: 'root' })
export class StudentService {
  private apiUrl = '/api/etudiants';

  constructor(private http: HttpClient) {}

  getStudents(): Observable<Student[]> {
    return this.http.get<Student[]>(this.apiUrl);
  }

  getStudent(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.apiUrl}/${id}`);
  }

  createStudent(student: StudentCreatePayload): Observable<Student> {
    return this.http.post<Student>(this.apiUrl, student);
  }

  updateStudent(id: number, student: StudentPayload): Observable<Student> {
    return this.http.put<Student>(`${this.apiUrl}/${id}`, student);
  }

  deleteStudent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

HttpClient est activé dans frontend/src/app/app.config.ts avec provideHttpClient().

Liaison entre les services Angular et l'API

Chaque service Angular appelle le contrôleur Spring Boot de la même entité, avec la même URL. Les modèles TypeScript (model/) ont les mêmes champs que les entités Java, pour que les données JSON correspondent.

Service Angular	Modèle TypeScript	Contrôleur Spring Boot	URL de l'API
student.service.ts	student.ts	EtudiantController + ProfileImageController	/api/etudiants
publication.service.ts	publication.ts	PublicationController	/api/publications
commentaire.service.ts	commentaire.ts	CommentaireController	/api/commentaires
like.service.ts	like.ts	LikeController	/api/likes
abonnement.service.ts	abonnement.ts	AbonnementController	/api/abonnements
hashtag.service.ts	hashtag.ts	HashtagController	/api/hashtags
message.service.ts	message.ts	MessageController	/api/messages
auth.service.ts	student.ts	AuthController	/api/auth

Exemple pour les étudiants, avec le CRUD complet :

Méthode du service Angular	Requête HTTP	Méthode du contrôleur Java
getStudents()	GET /api/etudiants	@GetMapping → getAll()
getStudent(id)	GET /api/etudiants/{id}	@GetMapping("/{id}") → getById()
createStudent(student)	POST /api/etudiants	@PostMapping → create()
updateStudent(id, student)	PUT /api/etudiants/{id}	@PutMapping("/{id}") → update()
deleteStudent(id)	DELETE /api/etudiants/{id}	@DeleteMapping("/{id}") → delete()
uploadProfileImage(file)	POST /api/etudiants/profile-image	@PostMapping("/profile-image")

Un composant n'appelle jamais HttpClient directement. Il passe toujours par son service :

ts
// student-list.ts
ngOnInit(): void {
  this.studentService.getStudents().subscribe({
    next: (students) => this.students = students,
    error: () => this.errorMessage = 'Impossible de charger les étudiants.'
  });
}

Pour changer le port du backend, il suffit de modifier server.port dans application.properties et target dans proxy.conf.json.

Frontend : architecture
frontend/src/app/
├── components/
│   ├── student-list/      → liste des étudiants (recherche et filtres)
│   ├── student-form/      → formulaire d'ajout et de modification d'un étudiant
│   ├── student-detail/    → profil détaillé d'un étudiant
│   ├── student-card/      → carte d'un étudiant (composant enfant de la liste)
│   ├── feed-page/         → fil d'actualité (publications, commentaires, likes)
│   ├── message-page/      → messages privés
│   └── agenda-page/       → agenda du campus
├── model/                 → interfaces TypeScript, identiques aux entités du backend
│   ├── student.ts, publication.ts, commentaire.ts, like.ts,
│   ├── abonnement.ts, hashtag.ts, message.ts, filieres.ts
├── service/               → un service HttpClient par entité
│   ├── student.service.ts, publication.service.ts, commentaire.service.ts,
│   ├── like.service.ts, abonnement.service.ts, hashtag.service.ts,
│   ├── message.service.ts, auth.service.ts, active-student.service.ts
├── app.routes.ts          → routes de l'application
├── app.config.ts          → configuration (Router, HttpClient)
└── app.ts / app.html      → composant racine (menu + <router-outlet>)
Frontend : routes Angular

Les routes sont définies dans frontend/src/app/app.routes.ts.

<!-- À COMPLÉTER : vérifier chaque chemin dans app.routes.ts -->
Route	Composant	Description
/	—	redirection vers /etudiants
/etudiants	StudentListPage	liste des étudiants
/etudiants/nouveau	StudentFormPage	ajouter un étudiant
/etudiants/:id	StudentDetailPage	profil d'un étudiant
/etudiants/:id/modifier	StudentFormPage	modifier un étudiant
/…	FeedPage	fil d'actualité
/…	MessagePage	messages privés
/…	AgendaPage	agenda du campus

La navigation se fait avec routerLink dans le menu latéral, et avec Router.navigate() dans les composants (par exemple, après l'enregistrement d'un formulaire).

Backend : architecture
backend/src/main/java/com/example/studiva
├── config        → configuration (session, hachage des mots de passe, photos)
├── controller    → API REST (endpoints)
├── dto           → objets de requête et de réponse
├── exception     → exceptions personnalisées et GlobalExceptionHandler
├── model         → les entités JPA
├── repository    → accès à la base (Spring Data JPA) et requêtes personnalisées
├── service       → logique métier et règles de gestion
└── StudivaApplication.java
backend/src/main/resources
└── application.properties
Les entités et leurs relations
Entité	Attributs principaux
Etudiant	id, nom, prenom, email (unique), motDePasse, dateInscription, imageUrl, etablissement, niveau, annee, filiere, classeGroupe
Publication	id, contenu, imageUrl, datePublication
Commentaire	id, contenu, dateCommentaire
Like	id, dateLike, reactionType (AGREE, HEART, SAD, SMILE)
Abonnement	id, dateAbonnement
Hashtag	id, nom (unique)
Message	message privé entre deux étudiants
Relation	Type
Etudiant → Publication	OneToMany / ManyToOne
Etudiant → Commentaire	OneToMany / ManyToOne
Publication → Commentaire	OneToMany / ManyToOne
Etudiant → Like	OneToMany / ManyToOne
Publication → Like	OneToMany / ManyToOne
Etudiant → Abonnement	deux ManyToOne : abonne (celui qui suit) et suivi (celui qui est suivi)
Publication ↔ Hashtag	ManyToMany (table publication_hashtags)
Endpoints de l'API

Adresse de base : http://localhost:8081

Étudiants /api/etudiants
Méthode	URL	Description
GET	/api/etudiants	liste des étudiants
GET	/api/etudiants/{id}	un étudiant
POST	/api/etudiants	créer un étudiant
PUT	/api/etudiants/{id}	modifier un étudiant
DELETE	/api/etudiants/{id}	supprimer un étudiant
POST	/api/etudiants/profile-image	téléverser une photo de profil
Publications /api/publications
Méthode	URL	Description
GET	/api/publications	liste des publications
GET	/api/publications/{id}	une publication
POST	/api/publications?auteurId=1	publier
PUT	/api/publications/{id}	modifier
DELETE	/api/publications/{id}	supprimer
GET	/api/publications/etudiant/{id}	publications d'un étudiant (requête personnalisée 1)
GET	/api/publications/fil-actualite	fil d'actualité trié par date (requête personnalisée 2)
POST	/api/publications/{id}/hashtags/{hashtagId}	associer un hashtag
Commentaires /api/commentaires
Méthode	URL	Description
GET	/api/commentaires	liste des commentaires
GET	/api/commentaires/{id}	un commentaire
POST	/api/commentaires?auteurId=1&publicationId=1	commenter
PUT	/api/commentaires/{id}	modifier
DELETE	/api/commentaires/{id}	supprimer
GET	/api/commentaires/publication/{id}	commentaires d'une publication (requête personnalisée 3)
Likes /api/likes
Méthode	URL	Description
GET	/api/likes	liste des likes
GET	/api/likes/{id}	un like
POST	/api/likes?etudiantId=1&publicationId=1	aimer une publication
DELETE	/api/likes/{id}	retirer un like
GET	/api/likes/publication/{id}/count	nombre de likes d'une publication
Abonnements /api/abonnements
Méthode	URL	Description
GET	/api/abonnements	liste des abonnements
GET	/api/abonnements/{id}	un abonnement
POST	/api/abonnements?abonneId=1&suiviId=2	suivre un étudiant
DELETE	/api/abonnements/{id}	ne plus suivre
GET	/api/abonnements/etudiant/{id}/suivis	étudiants suivis
GET	/api/abonnements/etudiant/{id}/abonnes	abonnés d'un étudiant
Hashtags /api/hashtags
Méthode	URL	Description
GET	/api/hashtags	liste des hashtags
GET	/api/hashtags/{id}	un hashtag
POST	/api/hashtags	créer
PUT	/api/hashtags/{id}	modifier
DELETE	/api/hashtags/{id}	supprimer
Messages /api/messages et connexion /api/auth
<!-- À COMPLÉTER : vérifier les endpoints dans MessageController.java et AuthController.java -->

Un like et un abonnement ne se modifient pas : on les ajoute ou on les retire. Ils n'ont donc pas de PUT.

Exemple de requête (Postman)

POST http://localhost:8081/api/etudiants, avec dans Body → raw → JSON :

json
{
  "nom": "Ben Salah",
  "prenom": "Amine",
  "email": "amine@studiva.tn",
  "motDePasse": "amine2026"
}

Réponse : 201 Created. Le mot de passe n'est jamais renvoyé dans les réponses.

Règles métier
L'email d'un étudiant doit être unique.
Un étudiant ne peut aimer qu'une seule fois la même publication.
Un étudiant ne peut pas se suivre lui-même.
Un abonnement ne peut pas être créé en double.
Deux hashtags ne peuvent pas avoir le même nom.
Gestion des erreurs
Côté backend

Les erreurs sont gérées par des exceptions personnalisées (NotFoundException, ConflictException, BadRequestException). Le GlobalExceptionHandler (@RestControllerAdvice) renvoie un message JSON clair.

Code	Signification	Exemple
200	OK	lecture ou modification réussie
201	Created	création réussie
204	No Content	suppression réussie
400	Bad Request	données invalides, un étudiant qui se suit lui-même
404	Not Found	étudiant ou publication introuvable
409	Conflict	email déjà utilisé, like ou abonnement en double
500	Internal Server Error	erreur imprévue
Côté frontend

Les composants traitent les erreurs HTTP pour que l'interface reste utilisable :

serveur injoignable (statut 0) : message « Impossible de joindre le serveur », avec un bouton Réessayer ;
ressource introuvable (404) : message indiquant que l'étudiant ou la publication n'existe pas ;
erreur à l'ajout ou à la modification (400, 409…) : le message du serveur est affiché sous le formulaire, et le bouton d'enregistrement est réactivé ;
erreur serveur (500) : message demandant de réessayer plus tard.
