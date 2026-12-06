import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor, type JSONContent } from '@tiptap/react';
import type { TemplateTokens } from '@templates';
import { AddSectionBar } from './blocks/AddSectionBar';
import { BlockControls } from './blocks/BlockControls';
import { SlashCommandMenu } from './blocks/SlashCommandMenu';
import { useEditorStore } from './editor.store';
import { createEditorExtensions } from './extensions';
import { countWordsFromDoc, extractOutline } from './serializers';
import { TemplateScope } from './TemplateScope';
import { EditorToolbar } from './toolbar/EditorToolbar';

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
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  const editor = useEditor({
    extensions: createEditorExtensions(),
    content: initialDoc,
    editable: !readOnly,
    onCreate: ({ editor: instance }) => {
      const json = instance.getJSON();
      setStats(countWordsFromDoc(json), extractOutline(json));
      onEditorReady?.(instance);
    },
    onDestroy: () => {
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

      <TemplateScope tokens={tokens}>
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
  );
}
