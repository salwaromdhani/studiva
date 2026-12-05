import { Student } from './student';

/** Relation entre l’étudiant qui suit un profil et celui qui est suivi. */
export interface Abonnement {
  id: number;
  dateAbonnement: string;
  abonne: Student;
  suivi: Student;
}
