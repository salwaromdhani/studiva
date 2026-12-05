// Portraits de démonstration utilisés uniquement lorsqu’aucune image n’est enregistrée sur le profil.
const portraitsByEmail: ReadonlyMap<string, string> = new Map([
  ['amine.bensalah@studiva.tn', '/assets/student-amine.png'],
  ['yasmine@studiva.tn', '/assets/student-yasmine.png'],
  ['rana@gmail.tn', '/assets/student-rana.png'],
]);

/** Priorise l’image enregistrée; sinon, fournit éventuellement un portrait de démonstration connu. */
export function getStudentPhotoUrl(email: string, imageUrl?: string | null): string | undefined {
  if (imageUrl !== undefined && imageUrl !== null) {
    return imageUrl.trim() || undefined;
  }

  return portraitsByEmail.get(email.trim().toLocaleLowerCase('fr-FR'));
}
