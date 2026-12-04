import { describe, expect, it } from 'vitest';
import { buildPostsReportCsv, buildViewsSeriesCsv } from './exportMetricsCsv';

describe('exportMetricsCsv', () => {
  it('genera tabla única de artículos con BOM UTF-8 y columnas uniformes', () => {
    const csv = buildPostsReportCsv([
      {
        title: 'Guía "Headless", v2',
        slug: 'guia-headless',
        status: 'PUBLICADO',
        tags: ['astro', 'fastapi'],
        siteName: 'Blog Principal',
        views: 120,
        trafficSharePct: 75,
        lastViewedAt: '2026-11-25T10:00:00+00:00',
        publishedAt: '2026-11-20T09:00:00+00:00',
        updatedAt: '2026-11-24T12:00:00+00:00',
      },
    ]);

    const lines = csv.split('\r\n');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      '\uFEFFTítulo,Slug,Estado,Tags,Sitio,Vistas,% del tráfico,Última vista,Publicado,Actualizado',
    );
    expect(lines[1]).toBe(
      '"Guía ""Headless"", v2",/guia-headless,PUBLICADO,astro; fastapi,Blog Principal,120,75%,2026-11-25,2026-11-20,2026-11-24',
    );
  });

  it('genera tabla única de serie temporal respetando filtros activos', () => {
    const csv = buildViewsSeriesCsv({
      range: '12m',
      granularity: 'week',
      selectedPostTitle: 'Arquitectura CMS',
      siteName: 'Blog Principal',
      series: [{ date: '2026-11-24', views: 42 }],
    });

    const lines = csv.split('\r\n');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('\uFEFFFecha,Visitas,Rango,Granularidad,Artículo,Sitio');
    expect(lines[1]).toBe('2026-11-24,42,12m,Semana,Arquitectura CMS,Blog Principal');
  });
});
