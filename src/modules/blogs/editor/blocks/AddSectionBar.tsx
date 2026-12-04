import type { Editor } from '@tiptap/react';
import { insertSectionBlock, SECTION_ITEMS } from './blockCommands';

interface AddSectionBarProps {
  editor: Editor | null;
  disabled?: boolean;
}

export function AddSectionBar({ editor, disabled = false }: AddSectionBarProps) {
  if (!editor || disabled) return null;

  return (
    <div className="mt-6 pt-4 border-t border-[var(--cms-border,var(--border))] flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-[var(--cms-text-muted,var(--fg-muted))] mr-1">
        Agregar sección:
      </span>
      {SECTION_ITEMS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => insertSectionBlock(editor, id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cms-border,var(--border))] bg-[var(--cms-surface,var(--bg-subtle))] px-2.5 py-1 text-xs text-[var(--cms-text,var(--fg))] hover:opacity-85 transition-opacity duration-150 ease-out cursor-pointer"
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
