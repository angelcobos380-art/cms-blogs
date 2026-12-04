import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ProjectsPage } from './ProjectsPage';

function renderProjectsPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ProjectsPage (integración MSW)', () => {
  it('carga proyectos y filtra por estado PUBLICADO / BORRADOR', async () => {
    renderProjectsPage();

    await waitFor(() => {
      expect(screen.getByText('CMS Headless Studio')).toBeInTheDocument();
      expect(screen.getByText('Astro Portfolio Kit')).toBeInTheDocument();
    });

    expect(screen.getByText('Destacado')).toBeInTheDocument();
    expect(screen.getByLabelText('Reordenar CMS Headless Studio')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Publicados/i }));
    await waitFor(() => {
      expect(screen.getByText('CMS Headless Studio')).toBeInTheDocument();
      expect(screen.queryByText('Astro Portfolio Kit')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Borradores/i }));
    await waitFor(() => {
      expect(screen.getByText('Astro Portfolio Kit')).toBeInTheDocument();
      expect(screen.queryByText('CMS Headless Studio')).not.toBeInTheDocument();
    });
  });

  it('crea un proyecto nuevo con stack y permite publicarlo', async () => {
    renderProjectsPage();

    await waitFor(() => {
      expect(screen.getByText('Astro Portfolio Kit')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Nuevo proyecto/i }));

    fireEvent.change(screen.getByLabelText(/Título/i), {
      target: { value: 'API Gateway Rust' },
    });
    fireEvent.change(screen.getByLabelText(/Descripción/i), {
      target: { value: 'Proxy inverso ligero con rate limiting y métricas.' },
    });
    fireEvent.change(screen.getByLabelText(/Stack tecnológico/i), {
      target: { value: 'Rust' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Agregar/i }));

    expect(screen.getByText('Rust')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Crear proyecto/i }));

    await waitFor(() => {
      expect(screen.getByText('API Gateway Rust')).toBeInTheDocument();
    });
  });
});
