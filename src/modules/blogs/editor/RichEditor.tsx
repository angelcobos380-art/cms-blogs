import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor, type JSONContent } from '@tiptap/react';
import { normalizeApiError } from '@core/api/errors';
import { toast } from '@shared/components/Toaster';
import type { TemplateTokens } from '@templates';
import { mediaApi } from '../api/mediaApi';
import { AddSectionBar } from './blocks/AddSectionBar';
import { BlockControls } from './blocks/BlockControls';
import { SlashCommandMenu } from './blocks/SlashCommandMenu';
import { useEditorStore } from './editor.store';
import { createEditorExtensions } from './extensions';
import { countWordsFromDoc, extractOutline } from './serializers';
import { TemplateScope } from './TemplateScope';
import { EditorToolbar } from './toolbar/EditorToolbar';

const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function extractImageFiles(dataTransfer: DataTransfer | null | undefined): File[] {
  if (!dataTransfer) return [];
  const fromFiles = Array.from(dataTransfer.files ?? []).filter((f) =>
    ACCEPTED_IMAGE_TYPES.has(f.type),
  );
  if (fromFiles.length > 0) return fromFiles;
  return Array.from(dataTransfer.items ?? [])
    .filter((item) => item.kind === 'file' && ACCEPTED_IMAGE_TYPES.has(item.type))
    .map((item) => item.getAsFile())
    .filter((f): f is File => f !== null);
}

interface RichEditorProps {
  title: string;
  initialDoc: JSONContent;
  tokens?: TemplateTokens | null;
  tags: string[];
  coverImageUrl?: string | null;
  readOnly?: boolean;
  onEditorReady?: (editor: Editor | null) => void;
  onTitleChange: (title: string) => void;
  onDocChange: (doc: JSONContent, html: string) => void;
}

export function RichEditor({
  title,
  initialDoc,
  tokens,
  tags,
  coverImageUrl,
  readOnly = false,
  onEditorReady,
  onTitleChange,
  onDocChange,
}: RichEditorProps) {
  const setStats = useEditorStore((s) => s.setStats);
  const [, setSelectionTick] = useState(0);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<Editor | null>(null);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  const uploadAndInsertImages = useCallback(async (files: File[], dropPos?: number) => {
    const instance = editorRef.current;
    if (!instance || files.length === 0) return;

    setUploadingCount((c) => c + files.length);
    try {
      for (const file of files) {
        const uploaded = await mediaApi.upload(file);
        const chain = instance.chain().focus();
        if (typeof dropPos === 'number') {
          chain.setTextSelection(dropPos);
        }
        chain
          .setImageWithCaption({
            src: uploaded.url,
            alt: uploaded.alt ?? file.name,
            caption: '',
          })
          .run();
      }
      toast.success(files.length === 1 ? 'Imagen insertada' : `${files.length} imágenes insertadas`);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setUploadingCount((c) => Math.max(0, c - files.length));
    }
  }, []);

  const editor = useEditor({
    extensions: createEditorExtensions(),
    content: initialDoc,
    editable: !readOnly,
    editorProps: {
      handleDrop: (view, event, _slice, moved) => {
        if (readOnly || moved) return false;
        const files = extractImageFiles(event.dataTransfer);
        if (files.length === 0) return false;
        event.preventDefault();
        setIsDraggingFile(false);
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        void uploadAndInsertImages(files, coords?.pos);
        return true;
      },
      handlePaste: (_view, event) => {
        if (readOnly) return false;
        const files = extractImageFiles(event.clipboardData);
        if (files.length === 0) return false;
        event.preventDefault();
        void uploadAndInsertImages(files);
        return true;
      },
    },
    onCreate: ({ editor: instance }) => {
      editorRef.current = instance;
      const json = instance.getJSON();
      setStats(countWordsFromDoc(json), extractOutline(json));
      onEditorReady?.(instance);
    },
    onDestroy: () => {
      editorRef.current = null;
      onEditorReady?.(null);
    },
    onSelectionUpdate: () => {
      setSelectionTick((t) => t + 1);
    },
    onUpdate: ({ editor: instance }) => {
      const json = instance.getJSON();
      setStats(countWordsFromDoc(json), extractOutline(json));
      onDocChange(json, instance.getHTML());
    },
  });

  useEffect(() => {
    if (editor && editor.isEditable !== !readOnly) {
      editor.setEditable(!readOnly);
    }
  }, [editor, readOnly]);

  const isCentered = tokens?.layout.headerStyle === 'editorial-centered';

  return (
    <div className="space-y-2.5">
      {!readOnly && (
        <div className="sticky top-[56px] z-10 space-y-1.5 pt-1 pb-0.5 bg-[var(--bg)]/90 backdrop-blur-xs">
          <EditorToolbar editor={editor} disabled={readOnly} />
          <BlockControls editor={editor} disabled={readOnly} />
        </div>
      )}
      <SlashCommandMenu editor={editor} disabled={readOnly} />

      <div
        className="relative"
        onDragOver={(e) => {
          if (readOnly) return;
          if (e.dataTransfer?.types?.includes('Files')) {
            e.preventDefault();
            if (!isDraggingFile) setIsDraggingFile(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDraggingFile(false);
          }
        }}
        onDrop={() => {
          if (isDraggingFile) setIsDraggingFile(false);
        }}
      >
        {uploadingCount > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 rounded-full border bg-[var(--card)] px-3.5 py-1.5 text-xs font-medium shadow-lg"
          >
            Subiendo imagen…
          </div>
        )}

        <TemplateScope
          tokens={tokens}
          className={isDraggingFile ? 'ring-2 ring-[var(--accent)]/60 border-[var(--accent)]' : undefined}
        >
        <header className={isCentered ? 'text-center space-y-3 pb-6 border-b' : 'space-y-3 pb-6 border-b'}>
          {tags.length > 0 && (
            <div className={isCentered ? 'flex flex-wrap gap-1.5 justify-center' : 'flex flex-wrap gap-1.5'}>
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border px-2.5 py-0.5 text-xs text-[var(--cms-text-muted,var(--fg-muted))]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            disabled={readOnly}
            onChange={(e) => onTitleChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                editor?.commands.focus('start');
              }
            }}
            placeholder="Título del artículo…"
            className="w-full resize-none overflow-hidden bg-transparent text-3xl md:text-4xl font-semibold tracking-tight leading-tight focus:outline-none [font-family:var(--cms-heading-font,inherit)] disabled:opacity-80"
            style={{ textAlign: isCentered ? 'center' : 'left' }}
          />
        </header>

        {coverImageUrl && (
          <figure className="my-6">
            <img
              src={coverImageUrl}
              alt={title || 'Imagen de portada'}
              className="w-full h-auto object-cover border"
              style={{ borderRadius: 'var(--cms-image-radius, 12px)' }}
            />
          </figure>
        )}

        <div className="pt-2">
          <EditorContent editor={editor} />
        </div>

        <AddSectionBar editor={editor} disabled={readOnly} />
      </TemplateScope>
      </div>
    </div>
  );
}
