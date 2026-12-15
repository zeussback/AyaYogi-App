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
          <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] p-3.5 text-sm text-[var(--text-ink)]">
            <Users className="h-5 w-5 shrink-0 text-[var(--accent-aegean)]" />
            <p>
              Bu masayı seçtiğinizde masa <strong>Dolu</strong> olarak
              işaretlenir ve arkadaşlarınızın da katılabilmesi için size özel{' '}
              <strong>4 haneli masa kodu</strong> oluşturulur.
            </p>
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
              Vazgeç
            </button>
            <button
              type="button"
              onClick={() => onConfirm(table)}
              disabled={submitting}
              className="flex-[1.4] rounded-xl bg-[var(--accent-aegean)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-aegean-dark)] disabled:opacity-60"
            >
              {submitting ? 'Masa açılıyor...' : 'Bu Masaya Otur'}
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
