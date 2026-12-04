import { describe, expect, it } from 'vitest';
import { buildMetricsCsv } from './exportMetricsCsv';

describe('buildMetricsCsv', () => {
  it('incluye BOM UTF-8, escapa comas/comillas y respeta los filtros activos', () => {
    const csv = buildMetricsCsv({
      range: '12m',
      granularity: 'week',
      selectedPostTitle: 'Guía "Headless", v2',
      siteName: 'Blog Principal',
      kpis: {
        periodViews: 120,
        totalViews: 500,
        publishRate: 75,
        publishedCount: 3,
        totalPosts: 4,
        draftCount: 1,
        avgViewsPerPublished: 167,
      },
      series: [{ date: '2026-11-24', views: 42 }],
      topPosts: [
        {
          post_id: '1',
          slug: 'guia-headless',
          title: 'Guía "Headless", v2',
          views: 120,
        },
      ],
    });

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Filtro rango,12m');
    expect(csv).toContain('Granularidad,Semana');
    expect(csv).toContain('Artículo,"Guía ""Headless"", v2"');
    expect(csv).toContain('Sitio,Blog Principal');
    expect(csv).toContain('2026-11-24,42');
    expect(csv).toContain('"Guía ""Headless"", v2",guia-headless,120');
  });
});
