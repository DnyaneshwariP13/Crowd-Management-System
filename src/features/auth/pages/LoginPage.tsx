import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import loginHeroImg from '@/assets/crowdsense-login-hero.jpg';
import { CrowdSenseLogo } from '@/components/common/CrowdSenseLogo';
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher';
import { env } from '@/config/env';
import {
  loginRequestSchema,
  type LoginRequest,
} from '@/features/auth/schemas/authSchema';
import {
  getSafeAuthErrorMessage,
  loginWithCredentials,
} from '@/features/auth/api/authApi';
import { getSafeRedirectPath } from '@/features/auth/utils/safeRedirect';
import { useAuthStore } from '@/stores/useAuthStore';

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const sessionEndReason = useAuthStore((state) => state.sessionEndReason);
  const clearSessionEndReason = useAuthStore(
    (state) => state.clearSessionEndReason,
  );

  const redirectTo = getSafeRedirectPath(
    (location.state as { from?: string } | null)?.from,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const loginMutation = useMutation({
    mutationFn: loginWithCredentials,
    onSuccess: ({ token }) => {
      setAuthError(null);
      setSession(token);
      navigate(redirectTo, { replace: true });
    },
    onError: (error) => {
      setAuthError(getSafeAuthErrorMessage(error));
    },
  });

  const isPending = isSubmitting || loginMutation.isPending;

  const onSubmit = (values: LoginRequest) => {
    if (isPending) return;
    setAuthError(null);
    if (sessionEndReason) {
      clearSessionEndReason();
    }
    loginMutation.mutate(values);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background lg:grid lg:grid-cols-12">
      {/* Left Enterprise Brand Panel (Desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))] p-10 text-slate-100 lg:col-span-5 lg:flex">
        {/* Subtle geometric analytics grid backdrop */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="crowdsense-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#crowdsense-grid)" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <CrowdSenseLogo size="lg" />
          <div>
            <p className="text-[22px] font-semibold leading-tight tracking-tight text-white">
              {env.VITE_APP_NAME}
            </p>
            <p className="text-xs text-slate-400">
              Real-time crowd intelligence.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white">
              Welcome to the CrowdSense Crowd Management System
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-slate-300">
              Monitor live venue occupancy, footfall trends, demographic
              breakdowns, and visitor entry-exit records in real time.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-slate-900/60 shadow-lg">
            <img
              src={loginHeroImg}
              alt="CrowdSense spatial venue analytics and crowd flow visualization"
              className="aspect-video w-full object-cover"
            />
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Crowd Management System • Secure Operator Access
        </p>
      </aside>

      {/* Right Sign-In Column */}
      <div className="flex flex-1 flex-col lg:col-span-7">
        <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6 lg:border-b-0 lg:bg-transparent">
          <div className="flex items-center gap-2.5 lg:hidden">
            <CrowdSenseLogo size="sm" />
            <div>
              <p className="text-base font-semibold leading-tight tracking-tight text-foreground">
                {env.VITE_APP_NAME}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Crowd Management System
              </p>
            </div>
          </div>
          <div className="ml-auto">
            <ThemeSwitcher />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
          <Card className="w-full max-w-md border-border/80 shadow-surface-md">
            <CardHeader className="space-y-1.5 p-6 pb-4">
              <CardTitle className="text-[24px] font-semibold tracking-tight">
                Welcome back
              </CardTitle>
              <CardDescription>
                Sign in with your assigned credentials to access{' '}
                {env.VITE_APP_NAME}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6 pt-2">
              {sessionEndReason === 'expired' && !authError && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/15 p-3 text-sm text-warning-foreground dark:text-warning"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Your session has expired. Please sign in again.</span>
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{authError}</span>
                </div>
              )}

              <form
                className="space-y-4"
                onSubmit={handleSubmit(onSubmit)}
                noValidate
              >
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@company.com"
                      className="h-10 pl-9"
                      aria-invalid={errors.email ? 'true' : 'false'}
                      aria-describedby={
                        errors.email ? 'login-email-error' : undefined
                      }
                      disabled={isPending}
                      {...register('email')}
                    />
                  </div>
                  {errors.email && (
                    <p
                      id="login-email-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="h-10 pl-9 pr-10"
                      aria-invalid={errors.password ? 'true' : 'false'}
                      aria-describedby={
                        errors.password ? 'login-password-error' : undefined
                      }
                      disabled={isPending}
                      {...register('password')}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0.5 top-0.5 h-9 w-9 text-muted-foreground hover:text-foreground"
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      aria-pressed={showPassword}
                      disabled={isPending}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                  {errors.password && (
                    <p
                      id="login-password-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full font-medium"
                  disabled={isPending}
                >
                  {isPending ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    'Sign in'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
