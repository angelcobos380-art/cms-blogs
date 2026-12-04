import type { Editor } from '@tiptap/react';
import {
  AlertCircle,
  Code2,
  Heading2,
  Heading3,
  List,
  Minus,
  Pilcrow,
  Quote,
} from 'lucide-react';

export const SECTION_ITEMS = [
  { id: 'paragraph', label: 'Párrafo', icon: Pilcrow },
  { id: 'h2', label: 'H2', icon: Heading2 },
  { id: 'h3', label: 'H3', icon: Heading3 },
  { id: 'callout', label: 'Callout', icon: AlertCircle },
  { id: 'code', label: 'Código', icon: Code2 },
  { id: 'quote', label: 'Cita', icon: Quote },
  { id: 'list', label: 'Lista', icon: List },
  { id: 'hr', label: 'Divisor', icon: Minus },
] as const;

export type SectionBlockId = (typeof SECTION_ITEMS)[number]['id'];

export function insertSectionBlock(
  editor: Editor,
  type: SectionBlockId,
  replaceRange?: { from: number; to: number },
) {
  let chain = editor.chain().focus();
  if (replaceRange) {
    chain = chain.deleteRange(replaceRange);
  }

  switch (type) {
    case 'paragraph':
      chain.insertContent({ type: 'paragraph' }).run();
      break;
    case 'h2':
      chain
        .insertContent({
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Nuevo subtítulo' }],
        })
        .run();
      break;
    case 'h3':
      chain
        .insertContent({
          type: 'heading',
          attrs: { level: 3 },
          content: [{ type: 'text', text: 'Subsección' }],
        })
        .run();
      break;
    case 'callout':
      chain
        .insertContent({
          type: 'callout',
          attrs: { variant: 'info' },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nota destacada…' }] }],
        })
        .run();
      break;
    case 'code':
      chain.insertContent({ type: 'codeBlock', attrs: { language: 'ts' } }).run();
      break;
    case 'quote':
      chain
        .insertContent({
          type: 'blockquote',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cita destacada…' }] }],
        })
        .run();
      break;
    case 'list':
      chain.toggleBulletList().run();
      break;
    case 'hr':
      chain.setHorizontalRule().run();
      break;
  }
}

export function getActiveTopBlockIndex(editor: Editor): number {
  const { $from } = editor.state.selection;
  return $from.depth >= 1 ? $from.index(0) : -1;
}

export function moveActiveBlock(editor: Editor, direction: -1 | 1): boolean {
  const doc = editor.state.doc;
  const idx = getActiveTopBlockIndex(editor);
  const targetIdx = idx + direction;
  if (idx < 0 || targetIdx < 0 || targetIdx >= doc.childCount) {
    return false;
  }

  const json = editor.getJSON();
  const content = [...(json.content ?? [])];
  const [moved] = content.splice(idx, 1);
  content.splice(targetIdx, 0, moved);

  editor.commands.setContent({ ...json, content }, { emitUpdate: true });
  return true;
}

export function duplicateActiveBlock(editor: Editor): boolean {
  const idx = getActiveTopBlockIndex(editor);
  if (idx < 0) return false;

  const json = editor.getJSON();
  const content = [...(json.content ?? [])];
  const target = content[idx];
  if (!target) return false;

  const copy = JSON.parse(JSON.stringify(target)) as typeof target;
  content.splice(idx + 1, 0, copy);
  editor.commands.setContent({ ...json, content }, { emitUpdate: true });
  return true;
}

export function removeActiveBlock(editor: Editor): boolean {
  const idx = getActiveTopBlockIndex(editor);
  const json = editor.getJSON();
  const content = [...(json.content ?? [])];
  if (idx < 0 || content.length <= 1) return false;

  content.splice(idx, 1);
  editor.commands.setContent({ ...json, content }, { emitUpdate: true });
  return true;
}
