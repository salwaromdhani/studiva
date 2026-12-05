import { Pipe, PipeTransform } from '@angular/core';
import { Student } from '../../model/student.model';

/** Filtre le répertoire par texte et par critères académiques sélectionnés. */
@Pipe({ name: 'studentSearch', standalone: true })
export class StudentSearchPipe implements PipeTransform {
  transform(
    students: Student[],
    query: string,
    niveau = '',
    annee = '',
    filiere = '',
  ): Student[] {
    // La recherche ignore la casse et couvre les coordonnées comme les informations de formation.
    const normalizedQuery = query.trim().toLocaleLowerCase('fr-FR');
    if (!normalizedQuery && !niveau && !annee && !filiere) {
      return students;
    }

    return students.filter((student) => {
      const searchableFields = [
        student.prenom,
        student.nom,
        student.email,
        student.etablissement,
        student.niveau,
        student.annee,
        student.filiere,
        student.classeGroupe,
      ];
      const matchesQuery = !normalizedQuery
        || searchableFields.some((field) =>
          field?.toLocaleLowerCase('fr-FR').includes(normalizedQuery),
        );
      return matchesQuery
        && (!niveau || student.niveau === niveau)
        && (!annee || student.annee === annee)
        && (!filiere || student.filiere === filiere);
    });
  }
}
