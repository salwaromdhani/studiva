import { HttpErrorResponse } from '@angular/common/http';

/** Convertit les erreurs HTTP en messages utilisateur sans révéler les détails serveur internes. */
export function formatApiError(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0) {
    return 'Le backend est injoignable. Vérifiez le serveur et réessayez.';
  }
  if (error.status >= 500) {
    return `${fallback} (erreur serveur HTTP ${error.status}).`;
  }

  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null) {
    if ('message' in body) {
      const message = Reflect.get(body, 'message');
      if (typeof message === 'string' && message.trim()) {
        return message.trim();
      }
    }
    for (const key of Object.keys(body)) {
      const message = Reflect.get(body, key);
      if (typeof message === 'string' && message.trim()) {
        return message.trim();
      }
    }
  }

  return `${fallback} (HTTP ${error.status}).`;
}
