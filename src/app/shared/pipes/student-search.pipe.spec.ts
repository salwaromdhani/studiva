import { StudentSearchPipe } from './student-search.pipe';
import { Student } from '../../model/student.model';

describe('StudentSearchPipe', () => {
  // Les cas vérifient la recherche textuelle, l’absence de filtre et la combinaison des critères.
  const pipe = new StudentSearchPipe();
  const students: Student[] = [
    {
      id: 1,
      prenom: 'Amine',
      nom: 'Ben Salah',
      email: 'amine@example.tn',
      dateInscription: '2026-11-08',
      niveau: 'Licence',
      annee: 'L2',
      filiere: 'Business Computing',
      classeGroupe: 'L2-A',
    },
    {
      id: 2,
      prenom: 'Yasmine',
      nom: 'Trabelsi',
      email: 'yasmine@example.tn',
      dateInscription: '2026-11-09',
      niveau: 'Master',
      annee: 'M1',
      filiere: 'Finance Digitale',
    },
  ];

  it('filters by name or email without case sensitivity', () => {
    expect(pipe.transform(students, 'BEN')).toEqual([students[0]]);
    expect(pipe.transform(students, 'YASMINE@EXAMPLE')).toEqual([students[1]]);
  });

  it('returns all students for an empty query', () => {
    expect(pipe.transform(students, '  ')).toBe(students);
  });

  it('searches and filters by academic information', () => {
    expect(pipe.transform(students, 'business')).toEqual([students[0]]);
    expect(pipe.transform(students, '', 'Master', 'M1', 'Finance Digitale')).toEqual([students[1]]);
    expect(pipe.transform(students, '', 'Licence', 'M1')).toEqual([]);
  });
});
