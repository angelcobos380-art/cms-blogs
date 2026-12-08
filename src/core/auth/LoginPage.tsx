import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Layers,
  LockKeyhole,
  Mail,
  Play,
  Sparkles,
} from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { env } from '@core/config/env';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { cn } from '@shared/lib/cn';
import { useAuth } from './useAuth';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, loginMutation, registerMutation, demoMutation } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [slowStart, setSlowStart] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const activeMutation = mode === 'login' ? loginMutation : registerMutation;
  const isBusy =
    loginMutation.isPending || registerMutation.isPending || demoMutation.isPending;
  const passwordValidLength = password.length >= 8;
  const sessionExpired = searchParams.get('expired') === '1';

  useEffect(() => {
    if (!activeMutation.isPending) {
      setSlowStart(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowStart(true), 3500);
    return () => window.clearTimeout(timer);
  }, [activeMutation.isPending]);

  if (isAuthenticated) {
    const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
    return <Navigate to={from} replace />;
  }

  const switchMode = (nextMode: 'login' | 'register') => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setPassword('');
    setShowPassword(false);
    loginMutation.reset();
    registerMutation.reset();
    demoMutation.reset();
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
    requestAnimationFrame(() => {
      passwordInputRef.current?.focus({ preventScroll: true });
    });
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
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg)] px-4 py-8">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-3xl border bg-[var(--card)] shadow-sm overflow-hidden">
        {/* Panel editorial izquierdo (visible desde tablet/escritorio) */}
        <aside className="hidden md:flex md:col-span-5 flex-col justify-between p-8 bg-[var(--primary)] text-[var(--primary-fg)] relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'radial-gradient(currentColor 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          <div className="relative space-y-6">
            <div className="inline-flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[var(--primary-fg)] text-[var(--primary)] flex items-center justify-center font-bold text-sm shadow-xs">
                C
              </div>
              <span className="text-sm font-semibold tracking-tight">{env.VITE_APP_NAME}</span>
            </div>

            <div className="space-y-2 pt-4">
              <h2 className="text-2xl font-semibold tracking-tight leading-snug">
                Tu contenido headless, en un solo lugar.
              </h2>
              <p className="text-xs opacity-80 leading-relaxed">
                Redacta con vista previa real, organiza proyectos y publica hacia Astro o cualquier frontend vía API.
              </p>
            </div>
          </div>

          <ul className="relative space-y-3 pt-8 text-xs">
            <li className="flex items-start gap-2.5">
              <FileText className="h-4 w-4 shrink-0 mt-0.5 opacity-90" />
              <div>
                <p className="font-medium">Editor por bloques</p>
                <p className="opacity-75 text-[11px]">Autoguardado, callouts e imágenes al instante</p>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <Layers className="h-4 w-4 shrink-0 mt-0.5 opacity-90" />
              <div>
                <p className="font-medium">Design tokens JSON</p>
                <p className="opacity-75 text-[11px]">Estilos sincronizados con tu sitio público</p>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 mt-0.5 opacity-90" />
              <div>
                <p className="font-medium">Espacios aislados</p>
                <p className="opacity-75 text-[11px]">Cada cuenta gestiona su propio contenido</p>
              </div>
            </li>
          </ul>
        </aside>

        {/* Formulario de acceso */}
        <div className="md:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-center space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 md:hidden pb-1">
              <div className="h-8 w-8 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center font-bold text-xs">
                C
              </div>
              <span className="text-sm font-semibold">{env.VITE_APP_NAME}</span>
            </div>

            <h1 className="text-xl font-semibold tracking-tight">
              {mode === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
            </h1>
            <p className="text-xs text-[var(--fg-muted)]">
              {mode === 'login'
                ? 'Inicia sesión para gestionar tus publicaciones y sitios.'
                : 'Regístrate para empezar a publicar en tu propio espacio.'}
            </p>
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
                'rounded-lg py-2 font-medium transition-all duration-150 ease-out cursor-pointer',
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
                'rounded-lg py-2 font-medium transition-all duration-150 ease-out cursor-pointer',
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
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium text-[var(--fg-muted)]">
                Contraseña
              </label>
              <div className="relative">
                <LockKeyhole className="w-4 h-4 text-[var(--fg-muted)] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={passwordInputRef}
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : undefined}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex h-10 w-full rounded-lg border bg-[var(--bg)] pl-9 pr-9 py-1.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  aria-label={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                  title={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="min-h-[18px] flex items-center">
                {mode === 'register' && (
                  <p
                    className={cn(
                      'inline-flex items-center gap-1.5 text-[11px] transition-colors',
                      passwordValidLength ? 'text-[var(--success)]' : 'text-[var(--fg-muted)]',
                    )}
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    <span>Mínimo 8 caracteres.</span>
                  </p>
                )}
              </div>
            </div>

            {/* Slot reservado para errores, sesión expirada o aviso de arranque sin CLS */}
            <div className="min-h-[38px] flex items-center" aria-live="polite">
              {errorMessage ? (
                <div
                  role="alert"
                  className="w-full rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]"
                >
                  {errorMessage}
                </div>
              ) : slowStart ? (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Iniciando servidor, puede tardar unos segundos…
                </p>
              ) : sessionExpired ? (
                <div
                  role="status"
                  className="w-full rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3 py-2 text-xs text-[var(--warning)]"
                >
                  Tu sesión expiró. Inicia sesión de nuevo.
                </div>
              ) : null}
            </div>

            <Button type="submit" className="w-full h-10" disabled={isBusy}>
              {activeMutation.isPending
                ? 'Verificando…'
                : mode === 'login'
                  ? 'Entrar al panel'
                  : 'Crear cuenta'}
            </Button>
          </form>

          <div className="relative flex items-center gap-3 text-[11px] text-[var(--fg-muted)]">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <span>o explora sin cuenta</span>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleDemo}
            className="w-full flex items-center justify-between gap-3 rounded-xl border bg-[var(--bg-subtle)]/60 hover:bg-[var(--bg-subtle)] hover:border-[var(--accent)]/50 px-3.5 py-2.5 text-left transition-all duration-150 ease-out active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--fg)]">
                {demoMutation.isPending ? 'Cargando demo…' : 'Probar demo'}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)] truncate">
                Explora el panel con datos locales de prueba.
              </p>
            </div>
            <span className="h-7 w-7 shrink-0 rounded-lg bg-[var(--card)] border flex items-center justify-center text-[var(--accent)]">
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
