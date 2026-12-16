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
          <div className="flex items-start gap-3 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] p-3.5 text-sm leading-relaxed text-[var(--color-coastal-slate)]">
            <KeyRound
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-aegean-deep)]"
              aria-hidden="true"
            />
            <p>
              Bu masada oturan arkadaşınızın ekranında yazan{' '}
              <strong className="text-[var(--color-maritime-ink)]">
                4 haneli masa kodunu
              </strong>{' '}
              girerek aynı masadan sipariş verebilirsiniz.
            </p>
          </div>

          <div>
            <label
              htmlFor="join-code-input"
              className="block text-sm font-semibold text-[var(--color-maritime-ink)]"
            >
              4 Haneli Masa Kodu
            </label>
            <input
              id="join-code-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={4}
              placeholder="4829"
              value={joinCode}
              onChange={(e) =>
                setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              className="mt-2 min-h-[56px] w-full rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-4 py-3 text-center text-[28px] font-bold tracking-[0.45em] text-[var(--color-maritime-ink)] tabular-nums transition-colors placeholder:text-[#9aa8af] focus:border-[var(--color-aegean-deep)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-aegean-deep)]/25"
            />
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-[12px] border border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-terracotta-ink)]"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[52px] flex-1 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-4 text-[15px] font-semibold text-[var(--color-maritime-ink)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-sunlit-sand)] active:scale-[0.99] disabled:opacity-50"
            >
              Kapat
            </button>
            <button
              type="submit"
              disabled={!isValid || submitting}
              className="min-h-[52px] flex-[1.5] rounded-[12px] bg-[var(--color-aegean-deep)] px-4 text-[15px] font-semibold text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-aegean-abyss)] active:scale-[0.99] disabled:opacity-50"
            >
              {submitting ? 'Doğrulanıyor...' : 'Masaya Katıl'}
            </button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
