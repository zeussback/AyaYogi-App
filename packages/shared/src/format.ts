/**
 * Formats an integer amount in kurus as Turkish Lira (e.g. 18500 -> '₺185,00').
 */
export function formatKurus(kurus: number): string {
  if (!Number.isFinite(kurus)) {
    throw new RangeError('Amount must be a finite number');
  }

  const rounded = Math.round(kurus);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);

  const lira = Math.floor(abs / 100);
  const remainderKurus = abs % 100;

  const liraStr = String(lira).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const kurusStr = String(remainderKurus).padStart(2, '0');

  return `${sign}₺${liraStr},${kurusStr}`;
}
