import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';

function renderDashboard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DashboardPage (integración MSW)', () => {
  it('renderiza los 4 KPIs, usa granularidad automática y permite exportar CSV', async () => {
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createObjectUrlMock = vi.fn(() => 'blob:mock');
    const revokeObjectUrlMock = vi.fn();
    URL.createObjectURL = createObjectUrlMock;
    URL.revokeObjectURL = revokeObjectUrlMock;

    try {
      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Vistas (30d)')).toBeInTheDocument();
        expect(screen.getByText('Tasa de publicación')).toBeInTheDocument();
        expect(screen.getByText('Borradores pendientes')).toBeInTheDocument();
        expect(screen.getByText('Promedio / artículo')).toBeInTheDocument();
      });

      // El selector manual Día / Semana ya no debe existir
      expect(screen.queryByRole('button', { name: 'Semana' })).not.toBeInTheDocument();
      expect(screen.getByText(/Promedio .*\/día/i)).toBeInTheDocument();

      // Al cambiar a 12m, cambia automáticamente a semana
      fireEvent.click(screen.getByRole('button', { name: '12m' }));
      await waitFor(() => {
        expect(screen.getByText(/Promedio .*\/semana/i)).toBeInTheDocument();
      });

      const exportBtn = screen.getByRole('button', { name: /Exportar CSV/i });
      fireEvent.click(exportBtn);
      fireEvent.click(screen.getByRole('menuitem', { name: /Rendimiento por artículo/i }));
      await waitFor(() => {
        expect(createObjectUrlMock).toHaveBeenCalledTimes(1);
      });
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  });

  it('cierra el menú de Exportar CSV al presionar Escape o hacer clic fuera', async () => {
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Exportar CSV/i })).not.toBeDisabled();
    });

    const exportBtn = screen.getByRole('button', { name: /Exportar CSV/i });

    fireEvent.click(exportBtn);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(exportBtn);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
