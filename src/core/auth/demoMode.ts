import { env } from '@core/config/env';

const DEMO_KEY = 'cms_demo_mode';

let workerPromise: Promise<void> | null = null;

export function isDemoMode(): boolean {
  try {
    return window.localStorage.getItem(DEMO_KEY) === 'true';
  } catch {
    return false;
  }
}

export function enableDemoMode(): void {
  try {
    window.localStorage.setItem(DEMO_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

export function disableDemoMode(): void {
  try {
    window.localStorage.removeItem(DEMO_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function startDemoWorker(): Promise<void> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { worker } = await import('../../test/mocks/browser');
      await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
    })();
  }
  await workerPromise;
}

export async function stopDemoWorker(): Promise<void> {
  if (env.VITE_ENABLE_MOCKS || !workerPromise) return;
  try {
    await workerPromise;
    const { worker } = await import('../../test/mocks/browser');
    worker.stop();
  } finally {
    workerPromise = null;
  }
}
