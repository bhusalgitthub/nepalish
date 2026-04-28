import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';

import { ErrorBoundary } from '../components/ErrorBoundary';
import '../index.css';

export const renderPage = (
  Page: ComponentType,
  options: { authenticate?: boolean } = {},
) => {
  const rootElement = document.getElementById('root');

  if (!rootElement) {
    throw new Error('Root element "#root" was not found.');
  }

  if (options.authenticate) {
    import('./firebase')
      .then(({ ensureAuthenticated }) => ensureAuthenticated())
      .catch((error) => {
        console.error('Auth bootstrap failed:', error);
      });
  }

  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <>
          <Page />
          <Analytics />
        </>
      </ErrorBoundary>
    </StrictMode>,
  );
};
