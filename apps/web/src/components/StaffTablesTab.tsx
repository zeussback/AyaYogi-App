import { Clock, KeyRound, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  canReleaseTable,
  formatKurus,
  TABLE_ZONE_LABELS,
  TABLE_ZONES,
  type OrderDto,
  type StaffRole,
  type TableStaffView,
  type TableZone,
} from '@ayayogi/shared';
import { formatElapsedTR } from '../utils/time';
import { Modal } from './Modal';
import { TableStatusBadge } from './StatusBadge';

type ZoneFilter = 'all' | TableZone;

interface StaffTablesTabProps {
  tables: TableStaffView[];
  orders: OrderDto[];
  role: StaffRole;
  releasingTableId: string | null;
  onReleaseTable: (tableId: string) => Promise<void>;
}

export function StaffTablesTab({
  tables,
  orders,
  role,
  releasingTableId,
  onReleaseTable,
}: StaffTablesTabProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [confirmTable, setConfirmTable] = useState<TableStaffView | null>(null);

  const allowRelease = canReleaseTable(role);
  const filtered =
    zoneFilter === 'all' ? tables : tables.filter((t) => t.zone === zoneFilter);

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Masa bölge filtreleri"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={zoneFilter === 'all'}
          onClick={() => setZoneFilter('all')}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold ${
            zoneFilter === 'all'
              ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)]'
          }`}
        >
          Tümü ({tables.filter((t) => t.status === 'occupied').length} Dolu)
        </button>
        {TABLE_ZONES.map((zone) => (
          <button
            key={zone}
            type="button"
            role="tab"
            aria-selected={zoneFilter === zone}
            onClick={() => setZoneFilter(zone)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold ${
              zoneFilter === zone
                ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)]'
            }`}
          >
            {TABLE_ZONE_LABELS[zone]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((table) => {
          const tableOrders = table.activeSession
            ? orders.filter((o) => o.sessionId === table.activeSession!.id)
            : [];

          return (
            <article
              key={table.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${
                table.status === 'occupied'
                  ? 'border-[#d6b9ae] bg-[var(--bg-surface)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-ink)]">
                      {table.name}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {TABLE_ZONE_LABELS[table.zone]} · {table.capacity} kişilik
                    </p>
                  </div>
                  <TableStatusBadge status={table.status} />
                </div>

                {table.activeSession ? (
                  <div className="mt-3 space-y-2 rounded-xl bg-[var(--bg-sand)] p-3 text-xs">
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Oturuş: {formatElapsedTR(table.activeSession.openedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--text-ink)] tabular-nums">
                        <KeyRound className="h-3.5 w-3.5 text-[var(--accent-aegean)]" />
                        Kod: {table.activeSession.joinCode}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                      <span className="text-[var(--text-muted)]">
                        {table.activeSession.orderCount === 0
                          ? 'Henüz sipariş yok'
                          : `${table.activeSession.orderCount} sipariş`}
                      </span>
                      <span className="text-sm font-bold text-[var(--text-ink)] tabular-nums">
                        {formatKurus(table.activeSession.totalKurus)}
                      </span>
                    </div>

                    {tableOrders.length > 0 ? (
                      <ul className="space-y-1 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                        {tableOrders.slice(0, 3).map((ord) => (
                          <li key={ord.id} className="truncate">
                            •{' '}
                            {ord.items
                              .map((it) => `${it.quantity}× ${it.name}`)
                              .join(', ')}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[var(--text-muted)]">
                    Müşteri seçimi için hazır.
                  </p>
                )}
              </div>

              {table.status === 'occupied' && allowRelease ? (
                <button
                  type="button"
                  disabled={releasingTableId === table.id}
                  onClick={() => setConfirmTable(table)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-terracotta)] bg-white px-3 py-2 text-xs font-semibold text-[var(--accent-terracotta)] hover:bg-[#fdf1ed] disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Masayı Müsait Yap
                </button>
              ) : null}
            </article>
          );
        })}
      </div>

      <Modal
        open={confirmTable !== null}
        onClose={() => setConfirmTable(null)}
        title={confirmTable ? `${confirmTable.name} Müsait Yapılsın mı?` : ''}
        description="Bu işlem mevcut masa oturumunu ve 4 haneli masa kodunu geçersiz kılar."
      >
        {confirmTable ? (
          <div className="space-y-4">
            <p className="rounded-xl bg-[var(--bg-sand)] p-3 text-sm text-[var(--text-ink)]">
              Masadaki müşteriler kalktıysa veya hesap kapatıldıysa masayı tekrar
              müşteri seçimine açabilirsiniz.
              {confirmTable.activeSession ? (
                <span className="mt-1 block font-semibold tabular-nums">
                  Toplam Adisyon: {formatKurus(confirmTable.activeSession.totalKurus)}
                </span>
              ) : null}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTable(null)}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-ink)] hover:bg-[var(--bg-sand)]"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={releasingTableId === confirmTable.id}
                onClick={async () => {
                  const targetId = confirmTable.id;
                  await onReleaseTable(targetId);
                  setConfirmTable(null);
                }}
                className="flex-1 rounded-xl bg-[var(--accent-terracotta)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ad4c2d] disabled:opacity-60"
              >
                {releasingTableId === confirmTable.id
                  ? 'Kapatılıyor...'
                  : 'Evet, Müsait Yap'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
