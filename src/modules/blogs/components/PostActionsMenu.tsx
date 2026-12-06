import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Archive, Copy, Edit3, Eye, RotateCcw, Send, Trash2, Undo2 } from 'lucide-react';
import { ROUTES } from '@app/router/routes';
import { normalizeApiError } from '@core/api/errors';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { postKeys, postsApi } from '../api/postsApi';
import { usePostTransitions } from '../hooks/usePostTransitions';
import type { PostListItem } from '../types/post.types';
import { PublishDialog } from './PublishDialog';

export function PostActionsMenu({ post }: { post: PostListItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { unpublish, archive, restore, remove } = usePostTransitions();
  const [duplicating, setDuplicating] = useState(false);
  const [loadingPublish, setLoadingPublish] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishDetail, setPublishDetail] = useState<{
    contentHtml: string | null;
    contentMarkdown: string | null;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<'delete' | 'unpublish' | 'archive' | null>(
    null,
  );

  const openPublishChecklist = async () => {
    if (loadingPublish) return;
    setLoadingPublish(true);
    try {
      const full = await postsApi.getById(post.post_id);
      setPublishDetail({ contentHtml: full.content_html, contentMarkdown: full.content });
      setPublishOpen(true);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setLoadingPublish(false);
    }
  };

  const handleAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    try {
      await fn();
      toast.success(successMsg);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const handleDuplicate = async () => {
    setDuplicating(true);
    try {
      const full = await postsApi.getById(post.post_id);
      const copy = await postsApi.create({
        title: `${full.title} (copia)`,
        excerpt: full.excerpt ?? undefined,
        tags: full.tags,
        template_id: full.template_id ?? undefined,
      });
      await postsApi.patch(copy.post_id, {
        content: full.content,
        content_json: full.content_json,
        content_html: full.content_html,
        content_schema_version: full.content_schema_version,
        cover_image_url: full.cover_image_url,
      });
      await queryClient.invalidateQueries({ queryKey: postKeys.lists() });
      toast.success('Borrador duplicado');
      navigate(ROUTES.blogEditor(copy.post_id));
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setDuplicating(false);
    }
  };

  const isConfirmPending = remove.isPending || unpublish.isPending || archive.isPending;

  return (
    <>
      <div className="flex items-center justify-end gap-1.5">
        <Link to={ROUTES.blogEditor(post.post_id)}>
          <Button variant="outline" size="sm">
            {post.status === 'ARCHIVADO' ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <Edit3 className="h-3.5 w-3.5" />
            )}
            <span>{post.status === 'ARCHIVADO' ? 'Ver' : 'Editar'}</span>
          </Button>
        </Link>

        <Button
          variant="ghost"
          size="sm"
          title="Duplicar"
          aria-label="Duplicar publicación"
          disabled={duplicating}
          onClick={handleDuplicate}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>

        {post.status === 'BORRADOR' && (
          <>
            <Button size="sm" disabled={loadingPublish} onClick={openPublishChecklist}>
              <Send className="h-3.5 w-3.5" />
              <span>{loadingPublish ? 'Cargando…' : 'Publicar'}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              title="Eliminar borrador"
              aria-label="Eliminar borrador"
              onClick={() => setConfirmAction('delete')}
            >
              <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
            </Button>
          </>
        )}

        {post.status === 'PUBLICADO' && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={unpublish.isPending}
              onClick={() => setConfirmAction('unpublish')}
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Despublicar</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              title="Archivar"
              aria-label="Archivar"
              disabled={archive.isPending}
              onClick={() => setConfirmAction('archive')}
            >
              <Archive className="h-3.5 w-3.5" />
            </Button>
          </>
        )}

        {post.status === 'ARCHIVADO' && (
          <Button
            variant="outline"
            size="sm"
            disabled={restore.isPending}
            onClick={() =>
              handleAction(() => restore.mutateAsync(post.post_id), 'Restaurado a borrador')
            }
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar</span>
          </Button>
        )}
      </div>

      {publishDetail && (
        <PublishDialog
          open={publishOpen}
          onClose={() => setPublishOpen(false)}
          postId={post.post_id}
          title={post.title}
          slug={post.slug}
          contentHtml={publishDetail.contentHtml}
          contentMarkdown={publishDetail.contentMarkdown}
        />
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (confirmAction === 'delete') {
            await handleAction(() => remove.mutateAsync(post.post_id), 'Borrador eliminado');
          } else if (confirmAction === 'unpublish') {
            await handleAction(() => unpublish.mutateAsync(post.post_id), 'Movido a borrador');
          } else if (confirmAction === 'archive') {
            await handleAction(() => archive.mutateAsync(post.post_id), 'Publicación archivada');
          }
          setConfirmAction(null);
        }}
        title={
          confirmAction === 'delete'
            ? 'Eliminar borrador'
            : confirmAction === 'unpublish'
              ? 'Despublicar artículo'
              : 'Archivar publicación'
        }
        description={
          confirmAction === 'delete'
            ? `¿Seguro que deseas eliminar "${post.title}"? Esta acción no se puede deshacer.`
            : confirmAction === 'unpublish'
              ? `"${post.title}" dejará de estar visible en el sitio público y pasará a borrador.`
              : `"${post.title}" se moverá al archivo en modo solo lectura y dejará de estar publicado.`
        }
        confirmLabel={
          confirmAction === 'delete'
            ? 'Eliminar'
            : confirmAction === 'unpublish'
              ? 'Despublicar'
              : 'Archivar'
        }
        danger={confirmAction === 'delete'}
        isLoading={isConfirmPending}
      />
    </>
  );
}
