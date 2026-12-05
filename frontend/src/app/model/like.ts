import { Student } from './student';
import { Publication } from './publication';

/** Valeurs reconnues pour présenter une réaction dans l’interface. */
export type ReactionType = 'HEART' | 'SMILE' | 'SAD' | 'AGREE';

/** Réaction unique d’un étudiant à une publication, avec son type courant. */
export interface Like {
  id: number;
  dateLike: string;
  reactionType?: ReactionType | null;
  etudiant: Student;
  publication: Publication;
}
