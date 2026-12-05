import { Menu } from 'lucide-react';
import { useAuth } from '@core/auth/useAuth';
import { Button } from '@shared/components/ui/button';

interface TopbarProps {
  onOpenMobileMenu?: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { user } = useAuth();

  return (
    <header className="h-14 border-b bg-[var(--card)] px-4 md:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        {onOpenMobileMenu && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden shrink-0"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú"
          >
            <Menu className="h-4 w-4" />
          </Button>
        )}
        <span className="text-xs text-[var(--fg-muted)] truncate">Panel de administración</span>
      </div>

      {user && (
        <span className="text-xs text-[var(--fg-muted)] truncate min-w-0">{user.email}</span>
      )}
    </header>
  );
}
