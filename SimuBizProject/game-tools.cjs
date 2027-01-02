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
    variableCostPerUnit: numberField(input.variableCostPerUnit ?? fallback.variableCostPerUnit ?? 0, 'Biaya variabel per unit', { min: 0, max: 10000000, integer: true }),
    dailyCost: numberField(input.dailyCost ?? fallback.dailyCost, 'Modal operasional harian', { min: 0, max: 100000000, integer: true }),
    targetUnitsPerDay: input.targetUnitsPerDay == null ? null : numberField(input.targetUnitsPerDay, 'Target unit harian', { min: 0, max: 5000, integer: true }),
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

  // If the user has entered a sales scenario, distribute that target across
  // operating hours; otherwise use the clearly labelled deterministic demo.
  const hours = Math.max(1, settings.closingHour - settings.openingHour);
  const target = settings.targetUnitsPerDay == null ? null : Math.min(settings.stock, settings.targetUnitsPerDay);
  const weights = Array.from({ length: hours }, (_, index) => {
    const hour = settings.openingHour + index + 1;
    return (hour >= 9 && hour <= 11) || (hour >= 15 && hour <= 19) ? 2 : 1;
  });
  const weightTotal = weights.reduce((sum, value) => sum + value, 0);
  let targetRemaining = target;
  for (let hour = settings.openingHour + 1; hour <= settings.closingHour; hour += 1) {
    const peakHour = (hour >= 9 && hour <= 11) || (hour >= 15 && hour <= 19);
    const scenarioDemand = 1 + Math.floor(random() * (peakHour ? 6 : 3));
    const index = hour - settings.openingHour - 1;
    const planned = target == null ? scenarioDemand : (index === hours - 1 ? targetRemaining : Math.floor(target * weights[index] / weightTotal));
    const units = Math.min(stockRemaining, planned);
    if (target != null) targetRemaining -= units;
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
      netEstimate: revenue - unitsSold * settings.variableCostPerUnit - settings.dailyCost,
      stockRemaining,
    },
    disclaimer: 'Permintaan adalah skenario game demo, bukan data atau prediksi pasar.',
  };
}

module.exports = { normalizePixelSettings, simulatePixelBusinessDay };
