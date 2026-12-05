import { Student } from './student.model';
import { Hashtag } from './hashtag.model';

/** Publication enrichie par l’API avec son auteur, ses médias et ses mots-clés. */
export interface Publication {
  id: number;
  contenu: string;
  imageUrl: string | null;
  videoUrl?: string | null;
  datePublication: string;
  auteur: Student;
  hashtags: Hashtag[];
}

/** Champs transmis pour créer ou modifier une publication. */
export interface PublicationPayload {
  contenu: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
}
