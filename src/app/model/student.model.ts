import { AnneeEtude, Filiere, NiveauEtude } from './filieres';

/** Profil étudiant tel qu’il est retourné par l’API et utilisé dans l’application. */
export interface Student {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  dateInscription: string;
  imageUrl?: string | null;
  etablissement?: string | null;
  niveau?: NiveauEtude | null;
  annee?: AnneeEtude | null;
  filiere?: Filiere | null;
  classeGroupe?: string | null;
}

/** Informations modifiables d’un profil, sans identifiant ni date gérés par l’API. */
export interface StudentPayload {
  nom: string;
  prenom: string;
  email: string;
  imageUrl: string;
  niveau: NiveauEtude;
  annee: AnneeEtude;
  filiere: Filiere;
  classeGroupe: string;
}

/** Création d’un compte : le mot de passe n’est requis qu’à l’inscription. */
export interface StudentCreatePayload extends StudentPayload {
  motDePasse: string;
}
