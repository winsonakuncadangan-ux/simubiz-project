const patterns = [
  { id: 'snack-preorder', name: 'Camilan rumahan pre-order', tags: ['memasak', 'produksi', 'pre-order'], resources: ['alat masak dasar', 'akses dapur'], costs: ['bahan per porsi', 'kemasan per porsi', 'gas/listrik'], capacityUnit: 'porsi' },
  { id: 'drink-preorder', name: 'Minuman rumahan pre-order', tags: ['minuman', 'produksi', 'pre-order'], resources: ['alat minum dasar', 'akses tempat persiapan'], costs: ['bahan per gelas', 'kemasan per gelas', 'es dan listrik'], capacityUnit: 'gelas' },
  { id: 'reseller-durable', name: 'Reseller produk tahan lama', tags: ['jualan', 'reseller', 'online'], resources: ['pemasok', 'saluran penjualan'], costs: ['harga beli per unit', 'kemasan', 'biaya platform/pengiriman'], capacityUnit: 'unit' },
];

function numberField(value, name, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw new Error(`${name} tidak valid.`);
  }
  return n;
}

function matchBusinessPatterns(profile = {}) {
  const budget = numberField(profile.budget, 'Modal', { min: 0 });
  const interests = Array.isArray(profile.interests) ? profile.interests.map(x => String(x).toLowerCase()) : [];
  const resources = Array.isArray(profile.resources) ? profile.resources.map(x => String(x).toLowerCase()) : [];
  const availableHours = numberField(profile.availableHours ?? 0, 'Waktu tersedia', { min: 0, max: 24 });
  const ranked = patterns.map(pattern => {
    const matchedTags = pattern.tags.filter(tag => interests.some(item => item.includes(tag) || tag.includes(item)));
    const matchedResources = pattern.resources.filter(item => resources.some(resource => resource.includes(item) || item.includes(resource)));
    const score = matchedTags.length * 2 + matchedResources.length;
    return {
      id: pattern.id,
      name: pattern.name,
      score,
      matchReasons: [...matchedTags.map(tag => `Minat terkait ${tag}`), ...matchedResources.map(item => `Sumber daya cocok: ${item}`)],
      resourcesToCheck: pattern.resources.filter(item => !matchedResources.includes(item)),
      costCategories: pattern.costs,
      capacityUnit: pattern.capacityUnit,
      note: budget > 0 ? 'Kecukupan modal belum dinilai karena kebutuhan modal tiap usaha harus diisi atau diverifikasi terlebih dahulu.' : 'Masukkan kisaran modal untuk membantu meninjau kecocokan.',
      availableHours,
    };
  }).sort((a, b) => b.score - a.score);
  return ranked.slice(0, 3);
}

function calculateBusinessScenario(input = {}) {
  const name = String(input.businessName || '').trim().slice(0, 80) || 'Usaha simulasi';
  const availableCapital = numberField(input.availableCapital, 'Modal tersedia');
  const startupCost = numberField(input.startupCost, 'Biaya awal');
  const price = numberField(input.pricePerUnit, 'Harga jual per unit', { min: 1 });
  const variableCost = numberField(input.variableCostPerUnit, 'Biaya variabel per unit');
  const fixedMonthly = numberField(input.fixedMonthly, 'Biaya tetap bulanan');
  const operatingDays = numberField(input.operatingDays, 'Hari operasional', { min: 1, max: 31, integer: true });
  const capacity = numberField(input.capacityPerDay, 'Kapasitas harian', { min: 1, max: 100000, integer: true });
  const sales = input.unitsPerDay || {};
  const margin = price - variableCost;
  if (margin <= 0) throw new Error('Harga jual harus lebih besar daripada biaya variabel per unit.');
  const low = numberField(sales.low, 'Asumsi penjualan skenario Rendah', { min: 0, max: capacity, integer: true });
  const base = numberField(sales.base, 'Asumsi penjualan skenario Sedang', { min: 0, max: capacity, integer: true });
  const high = numberField(sales.high, 'Asumsi penjualan skenario Tinggi', { min: 0, max: capacity, integer: true });
  if (low > base || base > high) throw new Error('Urutan penjualan harus rendah ≤ sedang ≤ tinggi.');

  const scenarios = ['low', 'base', 'high'].map((key, index) => {
    const label = ['Rendah', 'Sedang', 'Tinggi'][index];
    const unitsPerDay = numberField(sales[key], `Asumsi penjualan skenario ${label}`, { min: 0, max: capacity, integer: true });
    const unitsMonthly = unitsPerDay * operatingDays;
    const revenue = price * unitsMonthly;
    const variableCosts = variableCost * unitsMonthly;
    const contribution = (price - variableCost) * unitsMonthly;
    const netProfit = contribution - fixedMonthly;
    return { key, label, unitsPerDay, unitsMonthly, revenue, variableCosts, fixedMonthly, netProfit };
  });

  const breakEvenUnitsMonthly = Math.ceil(fixedMonthly / margin);
  return {
    businessName: name,
    assumptions: { availableCapital, startupCost, pricePerUnit: price, variableCostPerUnit: variableCost, fixedMonthly, operatingDays, capacityPerDay: capacity, unitsPerDay: sales },
    startupCapitalGap: Math.max(0, startupCost - availableCapital),
    breakEvenUnitsMonthly,
    breakEvenUnitsPerDay: Math.ceil(breakEvenUnitsMonthly / operatingDays),
    scenarios: scenarios.map(s => ({ ...s, paybackMonths: s.netProfit > 0 ? Number((startupCost / s.netProfit).toFixed(1)) : null })),
    disclaimer: 'Estimasi berdasarkan asumsi yang dimasukkan. Hasil bukan prediksi permintaan pasar atau jaminan keuntungan.',
  };
}

module.exports = { matchBusinessPatterns, calculateBusinessScenario };
