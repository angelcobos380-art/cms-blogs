import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { isDemoMode, startDemoWorker } from '@core/auth/demoMode';
import { env } from '@core/config/env';
import '../styles/globals.css';
import { App } from './App';

async function prepareMocks() {
  if (env.VITE_ENABLE_MOCKS || isDemoMode()) {
    await startDemoWorker();
  }
}

prepareMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
