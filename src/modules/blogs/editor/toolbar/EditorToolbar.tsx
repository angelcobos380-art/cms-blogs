import { useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlertCircle,
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Underline as UnderlineIcon,
} from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { cn } from '@shared/lib/cn';
import { mediaApi } from '../../api/mediaApi';

interface EditorToolbarProps {
  editor: Editor | null;
  disabled?: boolean;
}

export function EditorToolbar({ editor, disabled = false }: EditorToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [pendingImage, setPendingImage] = useState<{ src: string; alt: string } | null>(null);
  const [caption, setCaption] = useState('');

  if (!editor || disabled) return null;

  const openLinkInput = () => {
    const previous = (editor.getAttributes('link').href as string | undefined) ?? 'https://';
    setLinkUrl(previous);
    setPendingImage(null);
    setLinkOpen((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    }
    setLinkOpen(false);
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await mediaApi.upload(file);
      setLinkOpen(false);
      setCaption('');
      setPendingImage({ src: uploaded.url, alt: uploaded.alt ?? file.name });
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const commitImage = (withCaption: boolean) => {
    if (!pendingImage) return;
    editor
      .chain()
      .focus()
      .setImageWithCaption({
        src: pendingImage.src,
        alt: pendingImage.alt,
        caption: withCaption ? caption.trim() : '',
      })
      .run();
    setPendingImage(null);
    setCaption('');
    toast.success('Imagen insertada');
  };

  const btn = (
    label: string,
    active: boolean,
    onClick: () => void,
    icon: React.ReactNode,
  ) => (
    <button
      key={label}
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-xs transition-colors duration-150 ease-out cursor-pointer',
        active
          ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
          : 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]',
      )}
    >
      {icon}
    </button>
  );

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1 rounded-xl border bg-[var(--card)]/95 backdrop-blur-sm p-1.5 shadow-xs">
        {btn('Negrita (Cmd/Ctrl+B)', editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), <Bold className="h-4 w-4" />)}
        {btn('Cursiva (Cmd/Ctrl+I)', editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), <Italic className="h-4 w-4" />)}
        {btn('Subrayado (Cmd/Ctrl+U)', editor.isActive('underline'), () => editor.chain().focus().toggleUnderline().run(), <UnderlineIcon className="h-4 w-4" />)}
        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        {btn('Título H2', editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <Heading2 className="h-4 w-4" />)}
        {btn('Título H3', editor.isActive('heading', { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), <Heading3 className="h-4 w-4" />)}
        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        {btn('Lista con viñetas', editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run(), <List className="h-4 w-4" />)}
        {btn('Lista numerada', editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered className="h-4 w-4" />)}
        {btn('Cita', editor.isActive('blockquote'), () => editor.chain().focus().toggleBlockquote().run(), <Quote className="h-4 w-4" />)}
        {btn('Callout', editor.isActive('callout'), () => editor.chain().focus().setCallout('info').run(), <AlertCircle className="h-4 w-4" />)}
        {btn('Bloque de código', editor.isActive('codeBlock'), () => editor.chain().focus().toggleCodeBlock().run(), <Code2 className="h-4 w-4" />)}
        {btn('Divisor', false, () => editor.chain().focus().setHorizontalRule().run(), <Minus className="h-4 w-4" />)}
        <div className="mx-1 h-5 w-px bg-[var(--border)]" />
        {btn('Enlace', editor.isActive('link') || linkOpen, openLinkInput, <Link2 className="h-4 w-4" />)}
        <button
          type="button"
          title="Insertar imagen con pie de foto"
          aria-label="Insertar imagen con pie de foto"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)] disabled:opacity-50 cursor-pointer transition-colors duration-150 ease-out"
        >
          <ImagePlus className="h-4 w-4" />
          <span>{uploading ? 'Subiendo…' : 'Imagen'}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => handleImageUpload(e.target.files?.[0])}
        />
      </div>

      {linkOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-30 flex flex-wrap items-center gap-2 rounded-xl border bg-[var(--card)] p-2 shadow-lg">
          <Input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                setLinkOpen(false);
              }
            }}
            placeholder="https://…"
            aria-label="URL del enlace"
            className="h-8 flex-1 min-w-[200px] text-xs"
            autoFocus
          />
          <Button size="sm" onClick={applyLink}>
            Aplicar
          </Button>
          {editor.isActive('link') && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetLink().run();
                setLinkOpen(false);
              }}
            >
              Quitar
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setLinkOpen(false)}>
            Cancelar
          </Button>
        </div>
      )}

      {pendingImage && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-30 flex flex-wrap items-center gap-2 rounded-xl border bg-[var(--card)] p-2 shadow-lg">
          <Input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitImage(true);
              } else if (e.key === 'Escape') {
                commitImage(false);
              }
            }}
            placeholder="Pie de foto (opcional)"
            aria-label="Pie de foto"
            className="h-8 flex-1 min-w-[200px] text-xs"
            autoFocus
          />
          <Button size="sm" onClick={() => commitImage(true)}>
            Insertar imagen
          </Button>
          <Button variant="ghost" size="sm" onClick={() => commitImage(false)}>
            Omitir pie
          </Button>
        </div>
      )}
    </div>
  );
}
