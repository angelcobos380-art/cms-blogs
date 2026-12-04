import { Link, useSearchParams } from 'react-router-dom';
import { Download, Plus } from 'lucide-react';
import { ROUTES } from '@app/router/routes';
import { normalizeApiError } from '@core/api/errors';
import { useSites } from '@settings';
import { ErrorState } from '@shared/components/ErrorState';
import { PageHeader } from '@shared/components/PageHeader';
import { Button } from '@shared/components/ui/button';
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
import { downloadMetricsCsv } from '../lib/exportMetricsCsv';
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

  const handleExportCsv = () => {
    downloadMetricsCsv({
      range,
      granularity,
      selectedPostTitle,
      siteName: selectedSiteName,
      kpis: {
        periodViews,
        totalViews,
        publishRate,
        publishedCount: byStatus.PUBLICADO,
        totalPosts,
        draftCount: byStatus.BORRADOR,
        avgViewsPerPublished,
      },
      series,
      topPosts,
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Dashboard"
        actions={
          <>
            {sites.length > 0 && (
              <select
                aria-label="Filtrar por sitio"
                value={selectedSiteId}
                onChange={(e) => updateQuery({ site: e.target.value })}
                className="h-9 rounded-lg border bg-[var(--card)] px-2.5 text-xs text-[var(--fg)]"
              >
                <option value="">Todos los sitios</option>
                {sites.map((s) => (
                  <option key={s.site_id} value={s.site_id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={summary.isLoading || views.isLoading}
            >
              <Download className="h-4 w-4" />
              <span>Exportar CSV</span>
            </Button>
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
          label={`Vistas (${range})`}
          value={periodViews}
          delta={trendDelta}
          hint={`${totalViews} totales`}
        />
        <MetricCard
          label="Tasa de publicación"
          value={`${publishRate}%`}
          hint={`${byStatus.PUBLICADO} de ${totalPosts} · ${activeTagsCount} tags`}
          to={`${ROUTES.BLOGS}?status=PUBLICADO`}
        />
        <MetricCard
          label="Borradores pendientes"
          value={byStatus.BORRADOR}
          hint="Sin publicar"
          to={`${ROUTES.BLOGS}?status=BORRADOR`}
        />
        <MetricCard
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

      <StaleDraftsCard />

      {/* Ranking Top al final a ancho completo */}
      <RankingTableCard
        posts={topPosts}
        totalViews={totalViews}
        selectedPostId={selectedPostId}
        onSelectPost={(post) => updateQuery({ post })}
      />
    </div>
  );
}
