import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useSettingsStore } from '../store/settings.store';
import { SettingsPage } from './SettingsPage';

function renderSettings() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('SettingsPage (integración MSW)', () => {
  it('permite alternar el módulo de Proyectos y conectar un nuevo sitio', async () => {
    useSettingsStore.setState({ projectsEnabled: true });
    renderSettings();

    await waitFor(() => {
      expect(screen.getByText('Blog Principal')).toBeInTheDocument();
    });

    const toggle = screen.getByRole('switch', { name: /Habilitar módulo de Proyectos/i });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    expect(useSettingsStore.getState().projectsEnabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Conectar sitio/i }));
    fireEvent.change(screen.getByLabelText(/^Nombre$/i), {
      target: { value: 'Docs Técnicos' },
    });
    fireEvent.change(screen.getByLabelText(/Dominio/i), {
      target: { value: 'https://docs.example.com' },
    });
    const submitButtons = screen.getAllByRole('button', { name: /^Conectar sitio$/i });
    fireEvent.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByText('Docs Técnicos')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Cerrar sesión/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Oscuro/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Autoguardado/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Plantilla predeterminada/i)).toBeInTheDocument();
  });
});
