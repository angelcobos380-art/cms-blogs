import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { env } from '@core/config/env';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { cn } from '@shared/lib/cn';
import { useAuth } from './useAuth';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loginMutation, registerMutation, demoMutation } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (isAuthenticated) {
    const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
    return <Navigate to={from} replace />;
  }

  const activeMutation = mode === 'login' ? loginMutation : registerMutation;
  const isBusy =
    loginMutation.isPending || registerMutation.isPending || demoMutation.isPending;

  const switchMode = (nextMode: 'login' | 'register') => {
    if (nextMode === mode) return;
    setMode(nextMode);
    loginMutation.reset();
    registerMutation.reset();
    demoMutation.reset();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    demoMutation.reset();
    try {
      await activeMutation.mutateAsync({ email: email.trim(), password });
      const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
      navigate(from, { replace: true });
    } catch {
      // Handled via mutation error
    }
  };

  const handleDemo = async () => {
    loginMutation.reset();
    registerMutation.reset();
    try {
      await demoMutation.mutateAsync();
      navigate('/dashboard', { replace: true });
    } catch {
      // Handled via demoMutation.error
    }
  };

  const rawError = activeMutation.error ?? demoMutation.error;
  const errorMessage = rawError ? normalizeApiError(rawError).message : null;

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-subtle)] px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-[var(--card)] p-6 shadow-sm space-y-5">
        <div className="space-y-1">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-sm">
            C
          </div>
          <h1 className="text-lg font-semibold tracking-tight pt-1">{env.VITE_APP_NAME}</h1>
        </div>

        <div
          role="tablist"
          aria-label="Modo de acceso"
          className="grid grid-cols-2 rounded-xl border bg-[var(--bg-subtle)] p-1 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={cn(
              'rounded-lg py-1.5 font-medium transition-colors duration-150 ease-out cursor-pointer',
              mode === 'login'
                ? 'bg-[var(--card)] text-[var(--fg)] shadow-xs'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={cn(
              'rounded-lg py-1.5 font-medium transition-colors duration-150 ease-out cursor-pointer',
              mode === 'register'
                ? 'bg-[var(--card)] text-[var(--fg)] shadow-xs'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            Crear cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-medium text-[var(--fg-muted)]">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--fg-muted)] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'login' ? 'admin@example.com' : 'tu@correo.com'}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-medium text-[var(--fg-muted)]">
              Contraseña
            </label>
            <div className="relative">
              <LockKeyhole className="w-4 h-4 text-[var(--fg-muted)] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : undefined}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-9 pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                title={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {mode === 'register' && (
              <p className="text-[11px] text-[var(--fg-muted)]">Mínimo 8 caracteres.</p>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]"
            >
              {errorMessage}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isBusy}>
            {activeMutation.isPending
              ? 'Verificando…'
              : mode === 'login'
                ? 'Entrar al panel'
                : 'Crear cuenta'}
          </Button>
        </form>

        <div className="pt-3 border-t space-y-1.5">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isBusy}
            onClick={handleDemo}
          >
            {demoMutation.isPending ? 'Cargando demo…' : 'Probar demo'}
          </Button>
          <p className="text-[11px] text-center text-[var(--fg-muted)]">
            Explora el panel con datos locales de prueba.
          </p>
        </div>
      </div>
    </div>
  );
}
