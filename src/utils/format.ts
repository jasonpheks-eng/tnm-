export function formatKwacha(amount: number, showDecimals = true): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return `K${formatted}`;
}

export function formatMK(amount: number): string {
  return `MWK ${amount.toLocaleString('en-US')}`;
}

export function generateTxRef(prefix = 'MW'): string {
  const rand = Math.floor(10000000 + Math.random() * 90000000);
  return `${prefix}26${rand}`;
}

export function generateCashoutToken(): string {
  const part = () => Math.floor(1000 + Math.random() * 9000);
  return `${part()}-${part()}-${part()}`;
}

export function generateEscomToken(): string {
  const part = () => Math.floor(1000 + Math.random() * 9000);
  return `${part()}-${part()}-${part()}-${part()}-${part()}`;
}

export function computeTransferFee(amount: number, channel: string): number {
  if (amount <= 0) return 0;
  if (channel === 'MobiWallet') {
    if (amount <= 2000) return 50;
    if (amount <= 10000) return 150;
    if (amount <= 50000) return 350;
    return 650;
  }
  if (channel.toLowerCase().includes('bank')) {
    if (amount <= 10000) return 350;
    if (amount <= 50000) return 650;
    return 1200;
  }
  if (amount <= 10000) return 250;
  if (amount <= 50000) return 500;
  return 950;
}

export function computeCashoutFee(amount: number): number {
  if (amount <= 0) return 0;
  if (amount <= 2500) return 150;
  if (amount <= 10000) return 450;
  if (amount <= 30000) return 950;
  if (amount <= 100000) return 1850;
  return 2900;
}
