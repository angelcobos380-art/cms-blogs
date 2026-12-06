import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { env } from '@core/config/env';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { useAuth } from './useAuth';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loginMutation } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (isAuthenticated) {
    const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await loginMutation.mutateAsync({ email: email.trim(), password });
      const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
      navigate(from, { replace: true });
    } catch {
      // Handled via loginMutation.error
    }
  };

  const errorMessage = loginMutation.error ? normalizeApiError(loginMutation.error).message : null;

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-subtle)] px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-[var(--card)] p-6 shadow-sm space-y-5">
        <div className="space-y-1">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] font-bold text-sm">
            C
          </div>
          <h1 className="text-lg font-semibold tracking-tight pt-1">{env.VITE_APP_NAME}</h1>
          <p className="text-xs text-[var(--fg-muted)]">Inicia sesión con tu cuenta de administrador.</p>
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
                placeholder="admin@example.com"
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-9 pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]"
            >
              {errorMessage}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
            {loginMutation.isPending ? 'Verificando…' : 'Entrar al panel'}
          </Button>
        </form>
      </div>
    </div>
  );
}
