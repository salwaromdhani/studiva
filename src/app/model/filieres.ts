// Référentiel académique partagé par les formulaires, la recherche et les filtres sociaux.
export const ETABLISSEMENT = 'ESPRIT School of Business (ESB)';

export const FILIERES = [
  {
    niveau: 'Licence',
    diplome: 'Bac+3',
    specialites: [
      'Sciences de Gestion',
      'Business Computing',
      'Mathématiques Appliquées',
    ],
  },
  {
    niveau: 'Master',
    diplome: 'Bac+5',
    specialites: [
      'Management Digital & Systèmes d’Information',
      'Marketing Digital',
      'Business Analytics',
      'Comptabilité, Contrôle, Audit',
      'Gestion Actuarielle & Modélisation Mathématique',
      'Finance Digitale',
    ],
  },
] as const;

export type NiveauEtude = (typeof FILIERES)[number]['niveau'];
export type Filiere = (typeof FILIERES)[number]['specialites'][number];
export type AnneeEtude = 'L1' | 'L2' | 'L3' | 'M1' | 'M2';

export const ANNEES_PAR_NIVEAU: Record<NiveauEtude, readonly AnneeEtude[]> = {
  Licence: ['L1', 'L2', 'L3'],
  Master: ['M1', 'M2'],
};

// Ces helpers gardent les listes de filières et d’années cohérentes avec le niveau choisi.
export function filieresPourNiveau(niveau: string): readonly Filiere[] {
  return FILIERES.find((programme) => programme.niveau === niveau)?.specialites ?? [];
}

export function anneesPourNiveau(niveau: string): readonly AnneeEtude[] {
  return niveau === 'Licence' || niveau === 'Master' ? ANNEES_PAR_NIVEAU[niveau] : [];
}

export function isNiveauEtude(value: string): value is NiveauEtude {
  return FILIERES.some((programme) => programme.niveau === value);
}

export function isAnneeEtude(value: string): value is AnneeEtude {
  return value === 'L1' || value === 'L2' || value === 'L3' || value === 'M1' || value === 'M2';
}

export function isFiliere(value: string): value is Filiere {
  return FILIERES.some((programme) => programme.specialites.some((specialite) => specialite === value));
}
