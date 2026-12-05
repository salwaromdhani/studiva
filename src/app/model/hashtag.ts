/** Mot-clé persistant qui peut être associé aux publications du fil. */
export interface Hashtag {
  id: number;
  nom: string;
}

/** Données nécessaires pour créer ou renommer un mot-clé. */
export interface HashtagPayload {
  nom: string;
}
