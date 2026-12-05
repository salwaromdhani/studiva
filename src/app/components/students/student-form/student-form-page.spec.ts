import { HttpErrorResponse } from '@angular/common/http';
import { formatStudentSaveError } from './student-form-page';

// S’assure que les erreurs réseau/API deviennent des messages utiles sans détails sensibles.
describe('formatStudentSaveError', () => {
  it('explains when the backend cannot be reached', () => {
    expect(formatStudentSaveError(new HttpErrorResponse({ status: 0 })))
      .toContain('Impossible de joindre le serveur');
  });

  it('shows a useful validation message returned by the API', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: 'Date invalide' },
    });

    expect(formatStudentSaveError(error)).toBe('Enregistrement refusé : Date invalide');
  });

  it('does not expose internal server error details', () => {
    const error = new HttpErrorResponse({
      status: 500,
      error: { message: 'database password rejected' },
    });

    const message = formatStudentSaveError(error);
    expect(message).toContain('HTTP 500');
    expect(message).not.toContain('database password');
  });
});
