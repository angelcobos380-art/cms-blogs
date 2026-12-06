import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  Copy,
  Edit3,
  Eye,
  MoreHorizontal,
  RotateCcw,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react';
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

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });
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

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 176;
    const estimatedHeight = 132;
    const openUp = window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight;
    const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
    const top = openUp ? rect.top - 4 : rect.bottom + 4;
    setMenuPos({ top, left, openUp });
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onScrollOrResize = () => setMenuOpen(false);

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [menuOpen]);

  const openPublishChecklist = async () => {
    if (loadingPublish) return;
    setMenuOpen(false);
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
    setMenuOpen(false);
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

  const dropdownNode = menuOpen ? (
    <div
      ref={menuRef}
      role="menu"
      style={{
        position: 'fixed',
        top: menuPos.top,
        left: menuPos.left,
        transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
      }}
      className="w-44 rounded-xl border bg-[var(--card)] p-1 shadow-xl z-50 text-xs"
    >
      <button
        type="button"
        role="menuitem"
        disabled={duplicating}
        onClick={handleDuplicate}
        className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)] disabled:opacity-50 cursor-pointer"
      >
        <Copy className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
        <span>{duplicating ? 'Duplicando…' : 'Duplicar'}</span>
      </button>

      {post.status === 'PUBLICADO' && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setConfirmAction('unpublish');
            }}
            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
            <span>Despublicar</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setConfirmAction('archive');
            }}
            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Archive className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
            <span>Archivar</span>
          </button>
        </>
      )}

      {post.status === 'BORRADOR' && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMenuOpen(false);
            setConfirmAction('delete');
          }}
          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Eliminar borrador</span>
        </button>
      )}
    </div>
  ) : null;

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        <Link to={ROUTES.blogEditor(post.post_id)}>
          <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs">
            {post.status === 'ARCHIVADO' ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <Edit3 className="h-3.5 w-3.5" />
            )}
            <span>{post.status === 'ARCHIVADO' ? 'Ver' : 'Editar'}</span>
          </Button>
        </Link>

        {post.status === 'BORRADOR' && (
          <Button
            size="sm"
            className="h-7 px-2.5 text-xs"
            disabled={loadingPublish}
            onClick={openPublishChecklist}
          >
            <Send className="h-3.5 w-3.5" />
            <span>{loadingPublish ? 'Cargando…' : 'Publicar'}</span>
          </Button>
        )}

        {post.status === 'ARCHIVADO' && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs"
            disabled={restore.isPending}
            onClick={() =>
              handleAction(() => restore.mutateAsync(post.post_id), 'Restaurado a borrador')
            }
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar</span>
          </Button>
        )}

        <Button
          ref={triggerRef}
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          aria-label={`Más acciones para ${post.title}`}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => {
            if (!menuOpen) updateMenuPosition();
            setMenuOpen((prev) => !prev);
          }}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </div>

      {dropdownNode && typeof document !== 'undefined'
        ? createPortal(dropdownNode, document.body)
        : dropdownNode}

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
