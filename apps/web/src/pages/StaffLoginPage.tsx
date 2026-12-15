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
    <div className="flex min-h-screen flex-col justify-center bg-[var(--bg-sand)] px-4 py-8">
      <div className="mx-auto w-full max-w-md space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-aegean)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Müşteri Ekranına Dön
        </Link>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-aegean)] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--text-ink)]">
                AyaYogi Personel Girişi
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Yönetici, Garson ve Mutfak Ekranı
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="staff-username"
                className="block text-sm font-semibold text-[var(--text-ink)]"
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
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] focus:border-[var(--accent-aegean)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-sm font-semibold text-[var(--text-ink)]"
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
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] focus:border-[var(--accent-aegean)] focus:outline-none"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-[#ebc5ba] bg-[#fdf1ed] px-3 py-2 text-sm font-medium text-[#8c2f16]"
              >
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--accent-aegean)] px-4 py-3 text-sm font-bold text-white hover:bg-[var(--accent-aegean-dark)] disabled:opacity-60"
            >
              {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <KeyRound className="h-3.5 w-3.5" />
              MVP Test Hesapları (Tek tıkla doldur)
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
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-2.5 py-2 text-center text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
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
