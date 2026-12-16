import { RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import {
  canReleaseTable,
  formatKurus,
  TABLE_ZONES,
  type OrderDto,
  type StaffRole,
  type TableStaffView,
  type TableZone,
} from '@ayayogi/shared';
import { formatElapsedTR } from '../utils/time';

type ZoneFilter = 'all' | TableZone;

const COMPACT_ZONE_LABELS: Record<TableZone, string> = {
  beach: 'Plaj',
  restaurant: 'Restoran',
  terrace: 'Teras',
};

interface StaffTablesTabProps {
  tables: TableStaffView[];
  orders: OrderDto[];
  role: StaffRole;
  nowMs: number;
  selectedTableId: string | null;
  onSelectTable: (tableId: string | null) => void;
  releasingTableId: string | null;
  onReleaseTable: (tableId: string) => Promise<void>;
}

export function StaffTablesTab({
  tables,
  orders,
  role,
  nowMs,
  selectedTableId,
  onSelectTable,
  releasingTableId,
  onReleaseTable,
}: StaffTablesTabProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');

  const allowRelease = canReleaseTable(role);
  const filteredTables =
    zoneFilter === 'all' ? tables : tables.filter((t) => t.zone === zoneFilter);
  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;

  const selectedTable =
    tables.find(
      (t) => t.id === selectedTableId && t.status === 'occupied' && t.activeSession,
    ) ?? null;

  const selectedSessionOrders = selectedTable?.activeSession
    ? orders.filter((o) => o.sessionId === selectedTable.activeSession!.id)
    : [];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--kds-rail)]">
      <div className="shrink-0 border-b border-[var(--kds-border)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--kds-text-muted)]">
            Masa Kontrol
          </h2>
          <span className="text-xs font-semibold text-[var(--kds-text-muted)] tabular-nums">
            <strong className="text-[var(--kds-text)]">{occupiedCount}</strong> dolu /{' '}
            {tables.length}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Masa bölge filtreleri"
          className="no-scrollbar mt-2 flex gap-1 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={zoneFilter === 'all'}
            onClick={() => setZoneFilter('all')}
            className={`min-h-[34px] shrink-0 rounded-[6px] border px-2.5 text-xs font-semibold transition-colors duration-150 ${
              zoneFilter === 'all'
                ? 'border-[var(--kds-border-strong)] bg-[var(--kds-surface-hover)] text-[var(--kds-text)]'
                : 'border-transparent bg-transparent text-[var(--kds-text-muted)] hover:bg-[var(--kds-surface)] hover:text-[var(--kds-text)]'
            }`}
          >
            Tümü
          </button>
          {TABLE_ZONES.map((zone) => {
            const selected = zoneFilter === zone;
            return (
              <button
                key={zone}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setZoneFilter(zone)}
                className={`min-h-[34px] shrink-0 rounded-[6px] border px-2.5 text-xs font-semibold transition-colors duration-150 ${
                  selected
                    ? 'border-[var(--kds-border-strong)] bg-[var(--kds-surface-hover)] text-[var(--kds-text)]'
                    : 'border-transparent bg-transparent text-[var(--kds-text-muted)] hover:bg-[var(--kds-surface)] hover:text-[var(--kds-text)]'
                }`}
              >
                {COMPACT_ZONE_LABELS[zone]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-2 xl:grid-cols-3">
          {filteredTables.map((table) => {
            const isOccupied = table.status === 'occupied' && table.activeSession;
            const isSelected = selectedTable?.id === table.id;

            if (!isOccupied) {
              return (
                <div
                  key={table.id}
                  className="rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-2.5 py-2 text-left text-[var(--kds-text-dim)]"
                >
                  <div className="truncate text-xs font-medium">{table.name}</div>
                  <div className="mt-0.5 text-[10px] font-medium">Müsait</div>
                </div>
              );
            }

            return (
              <button
                key={table.id}
                type="button"
                onClick={() => onSelectTable(isSelected ? null : table.id)}
                aria-pressed={isSelected}
                className={`min-h-[54px] rounded-[8px] border px-2.5 py-2 text-left transition-colors duration-150 ${
                  isSelected
                    ? 'border-[var(--kds-focus)] bg-[var(--kds-surface-hover)] ring-1 ring-[var(--kds-focus)]'
                    : 'border-[var(--kds-amber-border)] bg-[var(--kds-amber-bg)]/70 hover:border-[var(--kds-amber-text)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-[13px] font-bold leading-tight text-[var(--kds-text)]">
                    {table.name}
                  </span>
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-[var(--kds-amber-text)]"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-[11px] tabular-nums">
                  <span className="font-semibold text-[var(--kds-amber-text)]">
                    {formatKurus(table.activeSession!.totalKurus)}
                  </span>
                  <span className="text-[var(--kds-text-muted)]">
                    {formatElapsedTR(table.activeSession!.openedAt, nowMs)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedTable && selectedTable.activeSession ? (
        <div
          aria-label={`${selectedTable.name} açık hesap`}
          className="shrink-0 border-t border-[var(--kds-border-strong)] bg-[var(--kds-surface)] p-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold leading-tight text-[var(--kds-text)]">
                {selectedTable.name}
              </h3>
              <p className="mt-0.5 text-xs font-medium text-[var(--kds-text-muted)] tabular-nums">
                Kod: {selectedTable.activeSession.joinCode} ·{' '}
                {formatElapsedTR(selectedTable.activeSession.openedAt, nowMs)} ·{' '}
                {selectedTable.activeSession.orderCount} sipariş
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTable(null)}
              aria-label="Açık hesabı kapat"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] text-[var(--kds-text-muted)] transition-colors hover:text-[var(--kds-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 max-h-48 overflow-y-auto border-y border-[var(--kds-border)] py-2">
            {selectedSessionOrders.length === 0 ? (
              <p className="text-xs text-[var(--kds-text-muted)]">Henüz sipariş yok.</p>
            ) : (
              <ul className="divide-y divide-[var(--kds-border)]/60">
                {selectedSessionOrders.flatMap((ord) =>
                  ord.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-baseline justify-between gap-2 py-1 text-xs first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0 truncate text-[var(--kds-text)]">
                        <strong className="mr-1.5 font-bold tabular-nums">
                          {item.quantity}×
                        </strong>
                        {item.name}
                      </span>
                      <span className="shrink-0 text-[var(--kds-text-muted)] tabular-nums">
                        {formatKurus(item.unitPriceKurus * item.quantity)}
                      </span>
                    </li>
                  )),
                )}
              </ul>
            )}
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--kds-text-muted)]">
              Açık Hesap
            </span>
            <span className="text-base font-bold text-[var(--kds-text)] tabular-nums">
              {formatKurus(selectedTable.activeSession.totalKurus)}
            </span>
          </div>

          {allowRelease ? (
            <button
              type="button"
              disabled={releasingTableId === selectedTable.id}
              onClick={() => void onReleaseTable(selectedTable.id)}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--kds-action-release)] px-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--kds-action-release-hover)] disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {releasingTableId === selectedTable.id
                  ? 'Boşaltılıyor...'
                  : 'Masayı Boşalt / Müsait Yap'}
              </span>
            </button>
          ) : null}
        </div>
      ) : occupiedCount > 0 ? (
        <div className="shrink-0 border-t border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--kds-text-muted)]">
          Açık hesap için dolu bir masaya tıklayın.
        </div>
      ) : null}
    </div>
  );
}
