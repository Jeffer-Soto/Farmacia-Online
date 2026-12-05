/** Converts SQL decimal values (returned as either strings or numbers) to cents. */
export function moneyToCents(amount: string | number): number {
  const normalized =
    typeof amount === 'number' ? amount.toFixed(2) : amount.trim();
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) throw new TypeError('El importe recibido no es válido.');

  const cents =
    Number(match[2]) * 100 + Number((match[3] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(cents))
    throw new RangeError('El importe excede el rango permitido.');
  return match[1] ? -cents : cents;
}
