import { AnneeEtude, Filiere, NiveauEtude } from './filieres';

/** Informations minimales d’un profil affichées dans la messagerie. */
export interface MessageStudent {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  imageUrl?: string | null;
  etablissement?: string | null;
  niveau?: NiveauEtude | null;
  annee?: AnneeEtude | null;
  filiere?: Filiere | null;
  classeGroupe?: string | null;
}

/** Message échangé entre deux profils au sein d’une conversation privée. */
export interface PrivateMessage {
  id: number;
  contenu: string;
  dateEnvoi: string;
  expediteur: MessageStudent;
  destinataire: MessageStudent;
}

/** Contenu soumis pour envoyer un message à un destinataire. */
export interface MessageCreatePayload {
  destinataireId: number;
  contenu: string;
}

/** Seul le texte est modifiable après l’envoi d’un message. */
export interface MessageUpdatePayload {
  contenu: string;
}

export type AuthStudent = MessageStudent;
