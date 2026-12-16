import { Users } from 'lucide-react';
import { TABLE_ZONE_LABELS, type TablePublic } from '@ayayogi/shared';
import { Modal } from './Modal';

interface ClaimTableSheetProps {
  table: TablePublic | null;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (table: TablePublic) => void;
}

export function ClaimTableSheet({
  table,
  submitting,
  errorMessage,
  onClose,
  onConfirm,
}: ClaimTableSheetProps) {
  return (
    <Modal
      open={table !== null}
      onClose={onClose}
      title={table ? `${table.name} Seçilsin mi?` : ''}
      description={
        table
          ? `${TABLE_ZONE_LABELS[table.zone]} · ${table.capacity} kişilik`
          : undefined
      }
    >
      {table ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] p-3.5 text-sm leading-relaxed text-[var(--color-maritime-ink)]">
            <Users
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-aegean-deep)]"
              aria-hidden="true"
            />
            <p>
              Bu masayı seçtiğinizde masa <strong>Dolu</strong> olarak
              işaretlenir ve arkadaşlarınızın da katılabilmesi için size özel{' '}
              <strong>4 haneli masa kodu</strong> oluşturulur.
            </p>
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
              Vazgeç
            </button>
            <button
              type="button"
              onClick={() => onConfirm(table)}
              disabled={submitting}
              className="min-h-[52px] flex-[1.5] rounded-[12px] bg-[var(--color-aegean-deep)] px-4 text-[15px] font-semibold text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-aegean-abyss)] active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? 'Masa açılıyor...' : 'Bu Masaya Otur'}
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
