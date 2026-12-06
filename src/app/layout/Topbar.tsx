import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { ROUTES } from '@app/router/routes';
import { useAuth } from '@core/auth/useAuth';
import { Button } from '@shared/components/ui/button';
import { useThemeStore } from '@shared/hooks/useTheme';

interface TopbarProps {
  onOpenMobileMenu?: () => void;
}

interface Crumb {
  label: string;
  to?: string;
}

function getBreadcrumbs(pathname: string): Crumb[] {
  if (pathname.startsWith('/blogs/')) {
    return [{ label: 'Blogs', to: ROUTES.BLOGS }, { label: 'Editor' }];
  }
  if (pathname === ROUTES.BLOGS) {
    return [{ label: 'Blogs' }];
  }
  if (pathname === ROUTES.PROJECTS) {
    return [{ label: 'Proyectos' }];
  }
  if (pathname === ROUTES.TEMPLATE_NEW) {
    return [{ label: 'Plantillas', to: ROUTES.TEMPLATES }, { label: 'Nueva plantilla' }];
  }
  if (pathname.startsWith('/templates/')) {
    return [{ label: 'Plantillas', to: ROUTES.TEMPLATES }, { label: 'Editor' }];
  }
  if (pathname === ROUTES.TEMPLATES) {
    return [{ label: 'Plantillas' }];
  }
  if (pathname === ROUTES.SETTINGS) {
    return [{ label: 'Configuración' }];
  }
  return [{ label: 'Dashboard' }];
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const crumbs = getBreadcrumbs(pathname);

  return (
    <header className="h-11 shrink-0 border-b bg-[var(--card)] px-4 md:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        {onOpenMobileMenu && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden h-8 w-8 shrink-0"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú"
          >
            <Menu className="h-4 w-4" />
          </Button>
        )}

        <nav aria-label="Ruta actual" className="flex items-center gap-1.5 text-xs min-w-0">
          {crumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[var(--fg-muted)] shrink-0" />}
              {crumb.to ? (
                <Link
                  to={crumb.to}
                  className="text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors truncate"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-[var(--fg)] truncate">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
