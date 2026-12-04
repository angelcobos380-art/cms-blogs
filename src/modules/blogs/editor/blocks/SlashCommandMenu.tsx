import { useEffect, useMemo, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { insertSectionBlock, SECTION_ITEMS, type SectionBlockId } from './blockCommands';

interface SlashCommandMenuProps {
  editor: Editor | null;
  disabled?: boolean;
}

function getSlashQuery(editor: Editor): { query: string; from: number; to: number } | null {
  const { selection } = editor.state;
  if (!selection.empty) return null;
  const { $from } = selection;
  if ($from.parent.type.name !== 'paragraph') return null;

  const text = $from.parent.textContent;
  if (!text.startsWith('/') || text.includes(' ')) return null;

  return {
    query: text.slice(1).toLowerCase(),
    from: $from.start(),
    to: $from.end(),
  };
}

export function SlashCommandMenu({ editor, disabled = false }: SlashCommandMenuProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);

  const slash = editor && !disabled ? getSlashQuery(editor) : null;
  const slashQuery = slash?.query ?? null;
  const slashFrom = slash?.from ?? null;

  const items = useMemo(
    () =>
      slashQuery !== null
        ? SECTION_ITEMS.filter(
            (item) =>
              item.label.toLowerCase().includes(slashQuery) ||
              item.id.toLowerCase().includes(slashQuery),
          )
        : [],
    [slashQuery],
  );

  const isOpen = Boolean(slash && items.length > 0 && dismissedAt !== slashFrom);

  useEffect(() => {
    setSelectedIndex(0);
    if (slashFrom === null) setDismissedAt(null);
  }, [slashQuery, slashFrom]);

  useEffect(() => {
    if (!editor || !isOpen || !slash) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelectedIndex((idx) => (idx + 1) % items.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedIndex((idx) => (idx - 1 + items.length) % items.length);
      } else if (event.key === 'Enter') {
        const chosen = items[selectedIndex];
        if (!chosen) return;
        event.preventDefault();
        insertSectionBlock(editor, chosen.id, { from: slash.from, to: slash.to });
      } else if (event.key === 'Escape') {
        event.preventDefault();
        setDismissedAt(slash.from);
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [editor, isOpen, items, selectedIndex, slash]);

  if (!editor || !isOpen || !slash) return null;

  const handleSelect = (id: SectionBlockId) => {
    insertSectionBlock(editor, id, { from: slash.from, to: slash.to });
  };

  return (
    <div
      role="listbox"
      aria-label="Insertar bloque"
      className="rounded-xl border bg-[var(--card)] p-1.5 shadow-sm flex flex-wrap items-center gap-1"
    >
      {items.map(({ id, label, icon: Icon }, idx) => (
        <button
          key={id}
          type="button"
          role="option"
          aria-selected={idx === selectedIndex}
          onClick={() => handleSelect(id)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors duration-150 ease-out ${
            idx === selectedIndex
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
