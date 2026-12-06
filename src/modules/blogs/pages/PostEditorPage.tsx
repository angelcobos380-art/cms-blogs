import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Editor, JSONContent } from '@tiptap/react';
import {
  ArrowLeft,
  Eye,
  Monitor,
  PanelRight,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Undo2,
} from 'lucide-react';
import { ROUTES } from '@app/router/routes';
import { normalizeApiError } from '@core/api/errors';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { ErrorState } from '@shared/components/ErrorState';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { useUnsavedChangesGuard } from '@shared/hooks/useUnsavedChangesGuard';
import { useSettingsStore } from '@settings';
import { useTemplates } from '@templates';
import { PublishDialog } from '../components/PublishDialog';
import { StatusPill } from '../components/StatusPill';
import { useEditorStore } from '../editor/editor.store';
import { markdownToTiptapDoc } from '../editor/importMarkdown';
import { ReaderPreview } from '../editor/preview/ReaderPreview';
import { RichEditor } from '../editor/RichEditor';
import { jsonToMarkdown } from '../editor/serializers';
import { InspectorPanel } from '../editor/sidebar/InspectorPanel';
import { readLocalPublishedDraft, useAutosave } from '../hooks/useAutosave';
import { usePost } from '../hooks/usePost';
import { usePostTransitions } from '../hooks/usePostTransitions';
import type { SeoMeta } from '../types/post.types';

export function PostEditorPage() {
  const { postId = '' } = useParams();
  const { data: post, isLoading, isError, error, refetch } = usePost(postId);
  const { data: templatesData } = useTemplates('ACTIVA');
  const { unpublish } = usePostTransitions();

  const mode = useEditorStore((s) => s.mode);
  const device = useEditorStore((s) => s.device);
  const inspectorOpen = useEditorStore((s) => s.inspectorOpen);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const saveError = useEditorStore((s) => s.saveError);
  const setMode = useEditorStore((s) => s.setMode);
  const setDevice = useEditorStore((s) => s.setDevice);
  const toggleInspector = useEditorStore((s) => s.toggleInspector);
  const resetEditor = useEditorStore((s) => s.reset);

  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const autosaveDelayMs = useSettingsStore((s) => s.autosaveDelayMs);
  const [draft, setDraft] = useState<{
    postId: string;
    title: string;
    slug: string;
    tags: string[];
    excerpt: string;
    cover_image_url: string;
    template_id: string | null;
    site_id?: string | null;
    seo: SeoMeta;
    content_json: JSONContent;
    content_html: string;
  } | null>(null);

  const {
    queueChange,
    flushDraft,
    commitPublishedChanges,
    discardPublishedChanges,
    isSaving,
  } = useAutosave(postId, post?.status);

  useUnsavedChangesGuard(
    saveStatus === 'dirty' || saveStatus === 'saving' || saveStatus === 'local-pending',
  );

  const handleManualSave = useCallback(async () => {
    if (!post || post.status === 'ARCHIVADO') return;
    if (post.status === 'PUBLICADO') {
      if (saveStatus !== 'local-pending' && saveStatus !== 'error') return;
      try {
        await commitPublishedChanges();
        toast.success('Publicación actualizada');
      } catch {
        toast.error('No se pudo actualizar la publicación');
      }
      return;
    }
    await flushDraft();
    if (useEditorStore.getState().saveStatus === 'saved') {
      toast.success('Borrador guardado');
    }
  }, [commitPublishedChanges, flushDraft, post, saveStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        toggleInspector();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleManualSave();
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setMode(useEditorStore.getState().mode === 'edit' ? 'reader' : 'edit');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualSave, setMode, toggleInspector]);

  useEffect(() => {
    return () => resetEditor();
  }, [postId, resetEditor]);

  useEffect(() => {
    if (!post || draft?.postId === post.post_id) return;

    const localPublished = post.status === 'PUBLICADO' ? readLocalPublishedDraft(post.post_id) : null;
    const initialDoc =
      (localPublished?.content_json as JSONContent | undefined) ??
      (post.content_json as JSONContent | null) ??
      markdownToTiptapDoc(post.content);

    setDraft({
      postId: post.post_id,
      title: localPublished?.title ?? post.title,
      slug: localPublished?.slug ?? post.slug,
      tags: localPublished?.tags ?? post.tags ?? [],
      excerpt: localPublished?.excerpt ?? post.excerpt ?? '',
      cover_image_url: localPublished?.cover_image_url ?? post.cover_image_url ?? '',
      template_id: localPublished?.template_id !== undefined ? localPublished.template_id : post.template_id,
      site_id: post.site_id ?? null,
      seo: (localPublished?.seo ?? post.seo ?? {}) as SeoMeta,
      content_json: initialDoc,
      content_html: localPublished?.content_html ?? post.content_html ?? '',
    });
  }, [post, draft?.postId]);

  if (isLoading || !draft) {
    if (isError) {
      return (
        <div className="max-w-7xl mx-auto">
          <ErrorState message={normalizeApiError(error).message} onRetry={() => refetch()} />
        </div>
      );
    }
    return (
      <div className="max-w-7xl mx-auto space-y-4 animate-pulse" aria-busy="true" aria-label="Cargando editor">
        <div className="h-13 rounded-xl border bg-[var(--card)]" />
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          <div className="flex-1 w-full space-y-3">
            <div className="h-11 rounded-xl border bg-[var(--card)]" />
            <div className="h-[520px] rounded-2xl border bg-[var(--card)] p-8 space-y-4">
              <div className="h-9 w-2/3 rounded-lg bg-[var(--bg-subtle)]" />
              <div className="h-4 w-full rounded bg-[var(--bg-subtle)]" />
              <div className="h-4 w-5/6 rounded bg-[var(--bg-subtle)]" />
              <div className="h-4 w-3/4 rounded bg-[var(--bg-subtle)]" />
            </div>
          </div>
          <div className="w-full lg:w-80 h-[420px] rounded-2xl border bg-[var(--card)]" />
        </div>
      </div>
    );
  }

  if (!post) return null;

  const isArchived = post.status === 'ARCHIVADO';
  const isPublished = post.status === 'PUBLICADO';
  const templates = templatesData?.items ?? [];
  const activeTemplate =
    templates.find((t) => t.template_id === draft.template_id) ??
    templates.find((t) => t.is_default) ??
    null;

  const saveLabel =
    isArchived
      ? 'Solo lectura'
      : saveStatus === 'saving'
        ? 'Guardando…'
        : saveStatus === 'dirty'
          ? 'Cambios pendientes…'
          : saveStatus === 'local-pending'
            ? 'Cambios locales sin publicar'
            : saveStatus === 'error'
              ? `Error: ${saveError ?? 'no se pudo guardar'}`
              : 'Guardado';

  const showManualDraftSave =
    post.status === 'BORRADOR' &&
    (saveStatus === 'dirty' || saveStatus === 'error' || autosaveDelayMs === 0);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Topbar fija del editor */}
      <div className="sticky top-0 z-20 rounded-xl border bg-[var(--card)]/95 backdrop-blur-sm px-3.5 py-2 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to={ROUTES.BLOGS}>
            <Button variant="ghost" size="sm" title="Volver a Blogs">
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Blogs</span>
            </Button>
          </Link>
          <StatusPill status={post.status} />
          <span
            className="text-xs text-[var(--fg-muted)] truncate"
            role="status"
            aria-live="polite"
          >
            {saveLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border bg-[var(--bg-subtle)] p-0.5">
            <Button
              variant={mode === 'edit' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setMode('edit')}
              title="Modo edición (Cmd/Ctrl + Shift + P)"
            >
              Editar
            </Button>
            <Button
              variant={mode === 'reader' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setMode('reader')}
              title="Vista previa de lectura (Cmd/Ctrl + Shift + P)"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Vista previa</span>
            </Button>
          </div>

          {mode === 'reader' && (
            <div className="inline-flex rounded-lg border bg-[var(--bg-subtle)] p-0.5">
              <Button
                variant={device === 'desktop' ? 'secondary' : 'ghost'}
                size="sm"
                aria-label="Vista escritorio"
                title="Escritorio"
                onClick={() => setDevice('desktop')}
              >
                <Monitor className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={device === 'mobile' ? 'secondary' : 'ghost'}
                size="sm"
                aria-label="Vista móvil"
                title="Móvil (390px)"
                onClick={() => setDevice('mobile')}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          {mode === 'edit' && (
            <Button
              variant="outline"
              size="sm"
              onClick={toggleInspector}
              title="Alternar panel lateral (Cmd/Ctrl + \\)"
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {inspectorOpen ? 'Modo enfoque' : 'Inspector'}
              </span>
            </Button>
          )}

          {showManualDraftSave && (
            <Button
              variant={saveStatus === 'error' ? 'danger' : 'outline'}
              size="sm"
              disabled={isSaving || (saveStatus === 'saved' && autosaveDelayMs === 0)}
              onClick={() => void handleManualSave()}
              title="Guardar borrador (Cmd/Ctrl + S)"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saveStatus === 'error' ? 'Reintentar' : 'Guardar'}</span>
            </Button>
          )}

          {isPublished && (saveStatus === 'local-pending' || saveStatus === 'error') && (
            <>
              <Button
                variant="ghost"
                size="sm"
                disabled={isSaving}
                title="Descartar cambios locales sin publicar"
                onClick={() => {
                  discardPublishedChanges();
                  setDraft({
                    postId: post.post_id,
                    title: post.title,
                    slug: post.slug,
                    tags: post.tags ?? [],
                    excerpt: post.excerpt ?? '',
                    cover_image_url: post.cover_image_url ?? '',
                    template_id: post.template_id ?? null,
                    site_id: post.site_id ?? null,
                    seo: post.seo ?? {},
                    content_json:
                      (post.content_json as JSONContent | null) ?? markdownToTiptapDoc(post.content),
                    content_html: post.content_html ?? '',
                  });
                  toast.info('Cambios locales descartados');
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Descartar</span>
              </Button>
              <Button
                size="sm"
                disabled={isSaving}
                onClick={() => void handleManualSave()}
                title="Publicar cambios en el sitio (Cmd/Ctrl + S)"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isSaving ? 'Actualizando…' : 'Actualizar sitio'}</span>
              </Button>
            </>
          )}

          {post.status === 'BORRADOR' && (
            <Button
              size="sm"
              onClick={async () => {
                if (saveStatus === 'dirty') {
                  await flushDraft();
                }
                setPublishOpen(true);
              }}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Publicar</span>
            </Button>
          )}

          {isPublished && (
            <Button
              variant="outline"
              size="sm"
              disabled={unpublish.isPending}
              onClick={() => setUnpublishOpen(true)}
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Despublicar</span>
            </Button>
          )}
        </div>
      </div>

      {/* Superficie principal */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        <div
          className={
            mode === 'edit' && !inspectorOpen
              ? 'flex-1 min-w-0 w-full max-w-3xl mx-auto'
              : 'flex-1 min-w-0 w-full'
          }
        >
          {mode === 'edit' ? (
            <RichEditor
              title={draft.title}
              initialDoc={draft.content_json}
              tokens={activeTemplate?.tokens}
              tags={draft.tags}
              coverImageUrl={draft.cover_image_url}
              readOnly={isArchived}
              onEditorReady={setEditorInstance}
              onTitleChange={(title) => {
                setDraft((prev) => (prev ? { ...prev, title } : prev));
                queueChange({ title });
              }}
              onDocChange={(doc, html) => {
                setDraft((prev) =>
                  prev ? { ...prev, content_json: doc, content_html: html } : prev,
                );
                queueChange({
                  content_json: doc as Record<string, unknown>,
                  content_html: html,
                  content: jsonToMarkdown(doc),
                  content_schema_version: 1,
                });
              }}
            />
          ) : (
            <ReaderPreview
              title={draft.title}
              excerpt={draft.excerpt}
              tags={draft.tags}
              coverImageUrl={draft.cover_image_url}
              htmlContent={draft.content_html}
              tokens={activeTemplate?.tokens}
              device={device}
            />
          )}
        </div>

        {mode === 'edit' && inspectorOpen && (
          <InspectorPanel
            editor={editorInstance}
            title={draft.title}
            slug={draft.slug}
            publishedAt={post.published_at}
            tags={draft.tags}
            excerpt={draft.excerpt}
            coverImageUrl={draft.cover_image_url}
            templateId={draft.template_id}
            siteId={draft.site_id ?? null}
            seo={draft.seo}
            templates={templates}
            readOnly={isArchived}
            onChange={(patch) => {
              setDraft((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  slug: patch.slug ?? prev.slug,
                  tags: patch.tags ?? prev.tags,
                  excerpt: patch.excerpt !== undefined ? (patch.excerpt ?? '') : prev.excerpt,
                  cover_image_url:
                    patch.cover_image_url !== undefined
                      ? (patch.cover_image_url ?? '')
                      : prev.cover_image_url,
                  template_id:
                    patch.template_id !== undefined ? patch.template_id : prev.template_id,
                  site_id: patch.site_id !== undefined ? patch.site_id : prev.site_id,
                  seo: patch.seo !== undefined ? (patch.seo ?? {}) : prev.seo,
                };
              });
              queueChange(patch);
            }}
          />
        )}
      </div>

      <PublishDialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        postId={post.post_id}
        title={draft.title}
        slug={draft.slug}
        contentHtml={draft.content_html}
        contentMarkdown={post.content}
      />

      <ConfirmDialog
        open={unpublishOpen}
        onClose={() => setUnpublishOpen(false)}
        onConfirm={async () => {
          try {
            await unpublish.mutateAsync(post.post_id);
            toast.info('Movido a borrador');
            setUnpublishOpen(false);
          } catch (err) {
            toast.error(normalizeApiError(err).message);
          }
        }}
        title="Despublicar artículo"
        description={`"${draft.title || post.title}" dejará de estar visible públicamente y volverá a estado borrador.`}
        confirmLabel="Despublicar"
        isLoading={unpublish.isPending}
      />
    </div>
  );
}
