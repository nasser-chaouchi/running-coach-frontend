import type { ReactNode } from 'react';
import { ApiError } from '../services/api';

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <p className="muted" role="status">
      {label}
    </p>
  );
}

export function ErrorMessage({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const message =
    error instanceof ApiError && error.code === 'network_error'
      ? 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.'
      : error.message;
  return (
    <div className="error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="link" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
