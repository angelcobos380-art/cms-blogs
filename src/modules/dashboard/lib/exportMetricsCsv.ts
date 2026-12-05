import type { ViewsGranularity, ViewsRange } from '../types/metrics.types';

export interface PostReportRow {
  title: string;
  slug: string;
  status: string;
  tags: string[];
  siteName: string;
  views: number;
  trafficSharePct: number;
  lastViewedAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface ViewsSeriesCsvInput {
  range: ViewsRange;
  granularity: ViewsGranularity;
  selectedPostTitle?: string;
  siteName?: string;
  series: Array<{ date: string; views: number }>;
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

function triggerCsvDownload(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildPostsReportCsv(rows: PostReportRow[]): string {
  const header = row([
    'Título',
    'Slug',
    'Estado',
    'Tags',
    'Sitio',
    'Vistas',
    '% del tráfico',
    'Última vista',
    'Publicado',
    'Actualizado',
  ]);

  const body = rows.map((item) =>
    row([
      item.title,
      `/${item.slug}`,
      item.status,
      item.tags.join('; '),
      item.siteName,
      item.views,
      `${item.trafficSharePct}%`,
      item.lastViewedAt ? item.lastViewedAt.slice(0, 10) : 'Sin visitas',
      item.publishedAt ? item.publishedAt.slice(0, 10) : '—',
      item.updatedAt.slice(0, 10),
    ]),
  );

  return `\uFEFF${[header, ...body].join('\r\n')}`;
}

export function buildViewsSeriesCsv(input: ViewsSeriesCsvInput): string {
  const header = row(['Fecha', 'Visitas', 'Rango', 'Granularidad', 'Artículo', 'Sitio']);
  const granularityLabel = input.granularity === 'day' ? 'Día' : 'Semana';
  const postLabel = input.selectedPostTitle || 'Todos';
  const siteLabel = input.siteName || 'Todos';

  const body = input.series.map((point) =>
    row([point.date, point.views, input.range, granularityLabel, postLabel, siteLabel]),
  );

  return `\uFEFF${[header, ...body].join('\r\n')}`;
}

export function downloadPostsReportCsv(rows: PostReportRow[], suffix = 'todos'): void {
  const today = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(buildPostsReportCsv(rows), `cms-articulos-${suffix}-${today}.csv`);
}

export function downloadViewsSeriesCsv(input: ViewsSeriesCsvInput): void {
  const today = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(buildViewsSeriesCsv(input), `cms-visitas-${input.range}-${today}.csv`);
}
