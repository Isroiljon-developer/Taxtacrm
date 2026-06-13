export const formatCurrencyUZS = (amount: number): string => {
  return new Intl.NumberFormat('uz-UZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' so\'m';
};

export const formatCurrencyUSD = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount) + ' $';
};

export const formatCurrency = (amountUSD: number, amountUZS?: number): string => {
  if (amountUZS !== undefined && amountUZS > 0) {
    return `${formatCurrencyUSD(amountUSD)} / ${formatCurrencyUZS(amountUZS)}`;
  }
  return formatCurrencyUSD(amountUSD);
};

export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('uz-UZ').format(num);
};

export const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('uz-UZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (date: string, time?: string): string => {
  const formattedDate = formatDate(date);
  return time ? `${formattedDate} ${time}` : formattedDate;
};

export const formatKuba = (kuba: number): string => {
  return `${formatNumber(kuba)} m³`;
};

export const getStatusLabel = (status: 'complete' | 'weOwe' | 'theyOwe' | 'inProgress'): string => {
  const labels = {
    complete: "To'liq racho't",
    weOwe: "Siz qarzdorsiz",
    theyOwe: "Kompaniya qarz",
    inProgress: "Jarayonda",
  };
  return labels[status];
};

export const getPaymentTypeLabel = (type: 'naqd' | 'karta' | 'otkazma'): string => {
  const labels = {
    naqd: "Naqd",
    karta: "Karta",
    otkazma: "O'tkazma",
  };
  return labels[type];
};
