import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError, fetchStaffMe, staffLogin } from '../api/client';
import {
  clearStaffToken,
  getStaffToken,
  setStaffToken,
} from '../api/storage';

const DEMO_ACCOUNTS = [
  { label: 'Yönetici', username: 'yonetici', password: 'ayayogi2026' },
  { label: 'Garson', username: 'garson', password: 'garson2026' },
  { label: 'Mutfak', username: 'mutfak', password: 'mutfak2026' },
];

export function StaffLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const existing = getStaffToken();
    if (!existing) {
      return;
    }
    fetchStaffMe(existing)
      .then(() => navigate('/admin', { replace: true }))
      .catch(() => clearStaffToken());
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await staffLogin(username.trim(), password);
      setStaffToken(res.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Giriş yapılırken hata oluştu.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="kds-shell flex min-h-screen w-full flex-col justify-center bg-[var(--kds-canvas)] px-4 py-8 text-[var(--kds-text)]">
      <div className="mx-auto w-full max-w-md space-y-3">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--kds-text-muted)] transition-colors hover:text-[var(--kds-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Müşteri Ekranına Dön</span>
        </Link>

        <div className="rounded-[10px] border border-[var(--kds-border)] bg-[var(--kds-surface)] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--kds-border-strong)] bg-[var(--kds-surface-muted)] text-[var(--kds-focus)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold leading-snug text-[var(--kds-text)]">
              AyaYogi Operasyon Girişi
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="staff-username"
                className="block text-xs font-semibold uppercase tracking-[0.04em] text-[var(--kds-text-muted)]"
              >
                Kullanıcı Adı
              </label>
              <input
                id="staff-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Örn: yonetici"
                className="mt-1.5 min-h-[48px] w-full rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-3.5 text-[16px] text-[var(--kds-text)] transition-colors placeholder:text-[var(--kds-text-dim)] focus:border-[var(--kds-focus)] focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-semibold uppercase tracking-[0.04em] text-[var(--kds-text-muted)]"
              >
                Şifre
              </label>
              <input
                id="staff-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="mt-1.5 min-h-[48px] w-full rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-3.5 text-[16px] text-[var(--kds-text)] transition-colors placeholder:text-[var(--kds-text-dim)] focus:border-[var(--kds-focus)] focus:outline-none sm:text-sm"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-[8px] border border-[var(--kds-new-border)] bg-[var(--kds-new-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--kds-new-text)]"
              >
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] w-full rounded-[8px] bg-[var(--kds-action-prep)] px-4 text-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--kds-action-prep-hover)] disabled:opacity-60"
            >
              {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--kds-border)] pt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--kds-text-muted)]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Test Hesapları</span>
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword(acc.password);
                    setError(null);
                  }}
                  className="min-h-[44px] rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-2.5 text-center text-xs font-semibold text-[var(--kds-text)] transition-colors hover:border-[var(--kds-border-strong)] hover:bg-[var(--kds-surface-hover)]"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
