import { Student } from './student.model';
import { Publication } from './publication.model';

/** Commentaire reçu de l’API, rattaché à son auteur et à une publication. */
export interface Commentaire {
  id: number;
  contenu: string;
  imageUrl?: string | null;
  dateCommentaire: string;
  auteur: Student;
  publication: Publication;
}

/** Champs modifiables envoyés lors de la création ou de la mise à jour. */
export interface CommentairePayload {
  contenu: string;
  imageUrl?: string | null;
}
