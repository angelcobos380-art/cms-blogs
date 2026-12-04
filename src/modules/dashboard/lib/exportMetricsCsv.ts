import type { ViewsGranularity, ViewsRange } from '../types/metrics.types';

export interface MetricsCsvInput {
  range: ViewsRange;
  granularity: ViewsGranularity;
  selectedPostTitle?: string;
  siteName?: string;
  kpis: {
    periodViews: number;
    totalViews: number;
    publishRate: number;
    publishedCount: number;
    totalPosts: number;
    draftCount: number;
    avgViewsPerPublished: number;
  };
  series: Array<{ date: string; views: number }>;
  topPosts: Array<{ post_id: string; slug: string; title: string; views: number }>;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function row(cells: Array<string | number>): string {
  return cells.map(escapeCsvCell).join(',');
}

export function buildMetricsCsv(input: MetricsCsvInput): string {
  const lines: string[] = [
    row(['Filtro rango', input.range]),
    row(['Granularidad', input.granularity === 'day' ? 'Día' : 'Semana']),
    row(['Artículo', input.selectedPostTitle || 'Todos']),
  ];

  if (input.siteName) {
    lines.push(row(['Sitio', input.siteName]));
  }

  lines.push(
    '',
    row(['Indicador', 'Valor']),
    row([`Vistas (${input.range})`, input.kpis.periodViews]),
    row(['Vistas totales', input.kpis.totalViews]),
    row(['Tasa de publicación (%)', input.kpis.publishRate]),
    row(['Artículos publicados', input.kpis.publishedCount]),
    row(['Total de artículos', input.kpis.totalPosts]),
    row(['Borradores pendientes', input.kpis.draftCount]),
    row(['Promedio por artículo', input.kpis.avgViewsPerPublished]),
    '',
    row(['Fecha', 'Visitas']),
    ...input.series.map((point) => row([point.date, point.views])),
    '',
    row(['Título', 'Slug', 'Visitas']),
    ...input.topPosts.map((post) => row([post.title, post.slug, post.views])),
  );

  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadMetricsCsv(input: MetricsCsvInput): void {
  const csv = buildMetricsCsv(input);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `cms-metricas-${input.range}-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
