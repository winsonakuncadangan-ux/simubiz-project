function numberField(value, name, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw new Error(`${name} tidak valid.`);
  }
  return n;
}

function normalizePixelSettings(input = {}, fallback = {}) {
  const openingHour = numberField(input.openingHour ?? fallback.openingHour, 'Jam buka', { min: 0, max: 22, integer: true });
  const closingHour = numberField(input.closingHour ?? fallback.closingHour, 'Jam tutup', { min: openingHour + 1, max: 23, integer: true });
  return {
    openingHour,
    closingHour,
    stock: numberField(input.stock ?? fallback.stock, 'Stok harian', { min: 1, max: 5000, integer: true }),
    pricePerUnit: numberField(input.pricePerUnit ?? fallback.pricePerUnit, 'Harga jual', { min: 1000, max: 10000000, integer: true }),
    dailyCost: numberField(input.dailyCost ?? fallback.dailyCost, 'Modal operasional harian', { min: 0, max: 100000000, integer: true }),
  };
}

function createSeededRandom(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function simulatePixelBusinessDay(input = {}, seed = 1) {
  const settings = normalizePixelSettings(input);
  const random = createSeededRandom(seed);
  let stockRemaining = settings.stock;
  let unitsSold = 0;
  let revenue = 0;
  const hourlySales = [];

  // Demo demand is an explicit game scenario, not a market forecast.
  for (let hour = settings.openingHour + 1; hour <= settings.closingHour; hour += 1) {
    const peakHour = (hour >= 9 && hour <= 11) || (hour >= 15 && hour <= 19);
    const scenarioDemand = 1 + Math.floor(random() * (peakHour ? 6 : 3));
    const units = Math.min(stockRemaining, scenarioDemand);
    hourlySales.push({ hour, units });
    stockRemaining -= units;
    unitsSold += units;
    revenue += units * settings.pricePerUnit;
  }

  return {
    settings,
    hourlySales,
    totals: {
      unitsSold,
      revenue,
      dailyCost: settings.dailyCost,
      netEstimate: revenue - settings.dailyCost,
      stockRemaining,
    },
    disclaimer: 'Permintaan adalah skenario game demo, bukan data atau prediksi pasar.',
  };
}

module.exports = { normalizePixelSettings, simulatePixelBusinessDay };
