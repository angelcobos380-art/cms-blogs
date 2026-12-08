import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Download, Plus } from 'lucide-react';
import { ROUTES } from '@app/router/routes';
import type { PostListItem } from '@blogs';
import { normalizeApiError } from '@core/api/errors';
import { httpClient } from '@core/api/httpClient';
import type { Paginated } from '@core/api/pagination';
import { useSites } from '@settings';
import { ErrorState } from '@shared/components/ErrorState';
import { PageHeader } from '@shared/components/PageHeader';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { metricsApi } from '../api/metricsApi';
import { ContentStatusChart } from '../components/ContentStatusChart';
import { MetricCard } from '../components/MetricCard';
import { PostsPerMonthChart } from '../components/PostsPerMonthChart';
import { RankingTableCard } from '../components/RankingTableCard';
import { RecentPostsTable } from '../components/RecentPostsTable';
import { StaleDraftsCard } from '../components/StaleDraftsCard';
import { TopTagsList } from '../components/TopTagsList';
import { ViewsOverTimeChart } from '../components/ViewsOverTimeChart';
import { useMetricsSummary } from '../hooks/useMetricsSummary';
import { useViewsSeries } from '../hooks/useViewsSeries';
import {
  downloadPostsReportCsv,
  downloadViewsSeriesCsv,
  type PostReportRow,
} from '../lib/exportMetricsCsv';
import type { ViewsGranularity, ViewsRange } from '../types/metrics.types';

function computeTrendDelta(series: Array<{ views: number }>): { label: string; positive: boolean } | null {
  if (series.length < 4) return null;
  const mid = Math.floor(series.length / 2);
  const firstHalf = series.slice(0, mid).reduce((a, b) => a + b.views, 0);
  const secondHalf = series.slice(mid).reduce((a, b) => a + b.views, 0);
  if (firstHalf === 0) return null;
  const pct = Math.round(((secondHalf - firstHalf) / firstHalf) * 100);
  return {
    label: `${pct >= 0 ? '+' : ''}${pct}%`,
    positive: pct >= 0,
  };
}

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [exportMenuOpen]);

  const rangeParam = searchParams.get('range');
  const selectedPostId = searchParams.get('post') ?? '';
  const selectedSiteId = searchParams.get('site') ?? '';

  const range: ViewsRange =
    rangeParam === '7d' || rangeParam === '30d' || rangeParam === '12m' ? rangeParam : '30d';
  const granularity: ViewsGranularity = range === '12m' ? 'week' : 'day';

  const { data: sites = [] } = useSites();
  const summary = useMetricsSummary(12, 10, selectedSiteId || undefined);
  const views = useViewsSeries(
    range,
    granularity,
    selectedPostId || undefined,
    selectedSiteId || undefined,
  );

  const updateQuery = (next: { range?: ViewsRange; post?: string; site?: string }) => {
    const params = new URLSearchParams(searchParams);
    if (next.range) params.set('range', next.range);
    if (next.post !== undefined) {
      if (next.post) params.set('post', next.post);
      else params.delete('post');
    }
    if (next.site !== undefined) {
      if (next.site) params.set('site', next.site);
      else params.delete('site');
      params.delete('post');
    }
    setSearchParams(params, { replace: true });
  };

  const totals = summary.data?.totals;
  const byStatus = totals?.by_status ?? { BORRADOR: 0, PUBLICADO: 0, ARCHIVADO: 0 };
  const totalPosts = totals?.posts ?? 0;
  const totalViews = totals?.views ?? 0;
  const activeTagsCount = summary.data?.top_tags.length ?? 0;
  const publishRate = totalPosts > 0 ? Math.round((byStatus.PUBLICADO / totalPosts) * 100) : 0;
  const avgViewsPerPublished =
    byStatus.PUBLICADO > 0 ? Math.round(totalViews / byStatus.PUBLICADO) : 0;

  const series = views.data?.series ?? [];
  const periodViews = series.reduce((a, b) => a + b.views, 0);
  const trendDelta = computeTrendDelta(series);
  const topPosts = summary.data?.top_posts ?? [];

  const selectedPostTitle = selectedPostId
    ? topPosts.find((p) => p.post_id === selectedPostId)?.title
    : undefined;
  const selectedSiteName = selectedSiteId
    ? sites.find((s) => s.site_id === selectedSiteId)?.name
    : undefined;

  const handleExportPostsCsv = async () => {
    setExportMenuOpen(false);
    setExporting(true);
    try {
      const siteId = selectedSiteId || undefined;
      const [overview, postsRes] = await Promise.all([
        metricsApi.overview(siteId),
        httpClient.get<Paginated<PostListItem>>('/posts', {
          params: { page: 1, page_size: 100, sort: '-updated_at', ...(siteId ? { site_id: siteId } : {}) },
        }),
      ]);

      const viewsMap = new Map(overview.posts.map((p) => [p.post_id, p]));
      const sitesMap = new Map(sites.map((s) => [s.site_id, s.name]));
      const totalSiteViews = overview.total_post_views;

      const filteredPosts = selectedPostId
        ? postsRes.data.items.filter((p) => p.post_id === selectedPostId)
        : postsRes.data.items;

      const rows: PostReportRow[] = filteredPosts.map((post) => {
        const metrics = viewsMap.get(post.post_id);
        const postViews = metrics?.views ?? 0;
        return {
          title: post.title,
          slug: post.slug,
          status: post.status,
          tags: post.tags ?? [],
          siteName: post.site_id ? (sitesMap.get(post.site_id) ?? post.site_id) : 'Global',
          views: postViews,
          trafficSharePct: totalSiteViews > 0 ? Math.round((postViews / totalSiteViews) * 100) : 0,
          lastViewedAt: metrics?.last_viewed_at ?? null,
          publishedAt: post.published_at,
          updatedAt: post.updated_at,
        };
      });

      downloadPostsReportCsv(rows, selectedSiteId ? 'sitio' : 'todos');
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setExporting(false);
    }
  };

  const handleExportSeriesCsv = () => {
    setExportMenuOpen(false);
    downloadViewsSeriesCsv({
      range,
      granularity,
      selectedPostTitle,
      siteName: selectedSiteName,
      series,
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Dashboard"
        actions={
          <>
            {sites.length > 0 && (
              <div className="relative w-full sm:w-auto">
                <select
                  aria-label="Filtrar por sitio"
                  value={selectedSiteId}
                  onChange={(e) => updateQuery({ site: e.target.value })}
                  className="h-8 w-full sm:w-auto max-w-full appearance-none rounded-lg border bg-[var(--card)] pl-3 pr-8 text-xs font-medium text-[var(--fg)] cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <option value="">Todos los sitios</option>
                  {sites.map((s) => (
                    <option key={s.site_id} value={s.site_id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none h-3.5 w-3.5 text-[var(--fg-muted)] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            )}

            <div className="relative" ref={exportMenuRef}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                disabled={summary.isLoading || views.isLoading || exporting}
                aria-expanded={exportMenuOpen}
                aria-haspopup="menu"
              >
                <Download className="h-4 w-4" />
                <span>{exporting ? 'Exportando…' : 'Exportar CSV'}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </Button>

              {exportMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-56 max-w-[calc(100vw-2rem)] rounded-xl border bg-[var(--card)] p-1 shadow-lg z-20"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportPostsCsv}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <p className="font-medium text-[var(--fg)]">Rendimiento por artículo</p>
                    <p className="text-[11px] text-[var(--fg-muted)]">Estado, tags, vistas y tráfico</p>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportSeriesCsv}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <p className="font-medium text-[var(--fg)]">Serie temporal de visitas</p>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      Visitas por {granularity === 'day' ? 'día' : 'semana'} ({range})
                    </p>
                  </button>
                </div>
              )}
            </div>

            <Link to={`${ROUTES.BLOGS}?new=1`}>
              <Button size="sm">
                <Plus className="h-4 w-4" />
                <span>Nuevo borrador</span>
              </Button>
            </Link>
          </>
        }
      />

      {summary.isError && (
        <ErrorState
          message={normalizeApiError(summary.error).message}
          onRetry={() => summary.refetch()}
        />
      )}

      {/* 4 KPI Scorecards consolidados */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          featured
          loading={views.isLoading && !views.data}
          label={`Vistas (${range})`}
          value={periodViews}
          delta={trendDelta}
          hint={`${totalViews} totales`}
        />
        <MetricCard
          loading={summary.isLoading && !summary.data}
          label="Tasa de publicación"
          value={`${publishRate}%`}
          hint={`${byStatus.PUBLICADO} de ${totalPosts} · ${activeTagsCount} tags`}
          to={`${ROUTES.BLOGS}?status=PUBLICADO`}
        />
        <MetricCard
          loading={summary.isLoading && !summary.data}
          label="Borradores pendientes"
          value={byStatus.BORRADOR}
          hint="Sin publicar"
          to={`${ROUTES.BLOGS}?status=BORRADOR`}
        />
        <MetricCard
          loading={summary.isLoading && !summary.data}
          label="Promedio / artículo"
          value={avgViewsPerPublished}
          hint="Por publicado"
        />
      </div>

      {/* Gráfica de visitas (global o por artículo) + Salud editorial */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ViewsOverTimeChart
            series={series}
            range={range}
            granularity={granularity}
            selectedPostId={selectedPostId}
            posts={topPosts}
            onPostChange={(post) => updateQuery({ post })}
            onRangeChange={(r) => updateQuery({ range: r })}
          />
        </div>

        <ContentStatusChart byStatus={byStatus} />
      </div>

      {/* Cadencia mensual + Tags + Recientes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <PostsPerMonthChart data={summary.data?.posts_per_month ?? []} />
        <TopTagsList tags={summary.data?.top_tags ?? []} />
        <RecentPostsTable />
      </div>

      {/* Ranking Top + Borradores inactivos al final para no desplazar tablas al cargar */}
      <RankingTableCard
        posts={topPosts}
        totalViews={totalViews}
        selectedPostId={selectedPostId}
        onSelectPost={(post) => updateQuery({ post })}
      />

      <StaleDraftsCard />
    </div>
  );
}
