import { KeyRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TABLE_ZONE_LABELS, type TablePublic } from '@ayayogi/shared';
import { Modal } from './Modal';

interface JoinTableModalProps {
  table: TablePublic | null;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (table: TablePublic, joinCode: string) => void;
}

export function JoinTableModal({
  table,
  submitting,
  errorMessage,
  onClose,
  onSubmit,
}: JoinTableModalProps) {
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    setJoinCode('');
  }, [table]);

  const isValid = /^\d{4}$/.test(joinCode);

  return (
    <Modal
      open={table !== null}
      onClose={onClose}
      title={table ? `${table.name} — Masaya Katıl` : ''}
      description={
        table
          ? `${TABLE_ZONE_LABELS[table.zone]} · Bu masa şu anda dolu`
          : undefined
      }
    >
      {table ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (isValid && !submitting) {
              onSubmit(table, joinCode);
            }
          }}
        >
          <div className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] p-3.5 text-sm text-[var(--text-muted)]">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-aegean)]" />
            <p>
              Bu masada oturan arkadaşınızın ekranında yazan{' '}
              <strong className="text-[var(--text-ink)]">
                4 haneli masa kodunu
              </strong>{' '}
              girerek aynı masadan sipariş verebilirsiniz.
            </p>
          </div>

          <div>
            <label
              htmlFor="join-code-input"
              className="block text-sm font-semibold text-[var(--text-ink)]"
            >
              4 Haneli Masa Kodu
            </label>
            <input
              id="join-code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              placeholder="Örn: 4829"
              value={joinCode}
              onChange={(e) =>
                setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-center text-2xl font-bold tracking-[0.4em] text-[var(--text-ink)] tabular-nums focus:border-[var(--accent-aegean)] focus:outline-none"
            />
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-lg border border-[#ebc5ba] bg-[#fdf1ed] px-3 py-2 text-sm font-medium text-[#8c2f16]"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-sand)] disabled:opacity-50"
            >
              Kapat
            </button>
            <button
              type="submit"
              disabled={!isValid || submitting}
              className="flex-[1.4] rounded-xl bg-[var(--accent-aegean)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-aegean-dark)] disabled:opacity-50"
            >
              {submitting ? 'Doğrulanıyor...' : 'Masaya Katıl'}
            </button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
