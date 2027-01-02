const { matchBusinessPatterns, calculateBusinessScenario } = require('./business-tools.cjs');
const { normalizePixelSettings, simulatePixelBusinessDay } = require('./game-tools.cjs');

const matchDeclaration = {
  name: 'matchBusinessPatterns',
  description: 'Mencocokkan minat, sumber daya, modal, dan waktu pengguna dengan pola usaha katalog. Jangan membuat klaim permintaan pasar atau keuntungan.',
  parameters: {
    type: 'OBJECT',
    properties: {
      budget: { type: 'NUMBER', description: 'Modal tersedia dalam rupiah.' },
      interests: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Minat/keterampilan pengguna.' },
      resources: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Peralatan/tempat/pemasok yang tersedia.' },
      availableHours: { type: 'NUMBER', description: 'Jam tersedia per hari.' },
      category: { type: 'STRING', description: 'Kategori usaha pilihan pengguna, bila ada.' },
    },
    required: ['budget', 'interests', 'resources', 'availableHours'],
  },
};

const calculateDeclaration = {
  name: 'calculateBusinessScenario',
  description: 'Menghitung omzet, biaya, laba operasi, titik impas, dan estimasi balik biaya awal dari asumsi yang telah ditinjau dan disetujui pengguna.',
  parameters: {
    type: 'OBJECT',
    properties: {
      businessName: { type: 'STRING' },
      businessDescription: { type: 'STRING' },
      businessType: { type: 'STRING' },
      category: { type: 'STRING' },
      availableCapital: { type: 'NUMBER' },
      startupCost: { type: 'NUMBER' },
      pricePerUnit: { type: 'NUMBER' },
      variableCostPerUnit: { type: 'NUMBER' },
      fixedMonthly: { type: 'NUMBER' },
      operatingDays: { type: 'NUMBER' },
      capacityPerDay: { type: 'NUMBER' },
      unitsPerDay: {
        type: 'OBJECT',
        properties: {
          low: { type: 'NUMBER' },
          base: { type: 'NUMBER' },
          high: { type: 'NUMBER' },
        },
      },
    },
    required: ['businessName', 'availableCapital', 'startupCost', 'pricePerUnit', 'variableCostPerUnit', 'fixedMonthly', 'operatingDays', 'capacityPerDay'],
  },
};

const pixelPlanDeclaration = {
  name: 'proposePixelBusinessPlan',
  description: 'Menyusun rencana operasional game dari tujuan pengguna dan pengaturan saat ini. Hanya ubah jam buka/tutup, stok, harga, dan biaya harian. Jangan memprediksi jumlah pembeli atau keuntungan.',
  parameters: {
    type: 'OBJECT',
    properties: {
      openingHour: { type: 'INTEGER', description: 'Jam mulai buka, 0 sampai 22.' },
      closingHour: { type: 'INTEGER', description: 'Jam tutup, lebih besar dari jam buka dan maksimal 23.' },
      stock: { type: 'INTEGER', description: 'Stok yang disiapkan untuk satu hari, 1 sampai 5000 unit.' },
      pricePerUnit: { type: 'INTEGER', description: 'Harga jual per unit dalam rupiah.' },
      variableCostPerUnit: { type: 'INTEGER', description: 'Biaya variabel per unit dalam rupiah.' },
      dailyCost: { type: 'INTEGER', description: 'Biaya operasional harian dalam rupiah.' },
      targetUnitsPerDay: { type: 'INTEGER', description: 'Target skenario pengguna per hari jika ada data, bukan permintaan pasar.' },
    },
    required: ['openingHour', 'closingHour', 'stock', 'pricePerUnit', 'dailyCost'],
  },
};

const pixelSimulationDeclaration = {
  name: 'simulateApprovedPixelDay',
  description: 'Menjalankan satu hari skenario usaha pixel berdasarkan pengaturan yang sudah disetujui pengguna.',
  parameters: { type: 'OBJECT', properties: {} },
};

function replyText(response) {
  return (response?.candidates?.[0]?.content?.parts || [])
    .filter(part => typeof part.text === 'string')
    .map(part => part.text)
    .join('\n').trim();
}

async function callGemini({ apiKey, model, system, user, declaration, execute }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const first = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      tools: [{ functionDeclarations: [declaration] }],
      toolConfig: { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: [declaration.name] } },
      generationConfig: { temperature: 0.2 },
    }),
  });
  const firstData = await first.json();
  if (!first.ok) throw new Error(firstData?.error?.message || `Gemini API gagal (${first.status}).`);
  const modelContent = firstData?.candidates?.[0]?.content;
  const call = modelContent?.parts?.find(part => part.functionCall)?.functionCall;
  if (!call || call.name !== declaration.name) throw new Error('Agen tidak meminta tool yang diharapkan. Coba lagi dengan input lebih jelas.');
  const toolResult = execute(call.args || {});
  const second = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [
        { role: 'user', parts: [{ text: user }] },
        modelContent,
        { role: 'user', parts: [{ functionResponse: { name: declaration.name, response: { result: toolResult } } }] },
      ],
      generationConfig: { temperature: 0.2 },
    }),
  });
  const secondData = await second.json();
  if (!second.ok) throw new Error(secondData?.error?.message || `Gemini API gagal setelah tool (${second.status}).`);
  return { toolResult, explanation: replyText(secondData) };
}

async function handleAgent(body = {}, options = {}) {
  const action = body.action;
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY || '';
  const model = options.model || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  if (action === 'match') {
    const profile = body.profile || {};
    if (!apiKey) return {
      mode: 'local',
      patterns: matchBusinessPatterns(profile),
      explanation: 'Mode lokal: Gemini belum dikonfigurasi. Daftar ini dicocokkan dengan aturan tag katalog dan belum memakai AI.',
    };
    const { toolResult, explanation } = await callGemini({
      apiKey, model,
      system: 'Kamu adalah asisten eksplorasi ide UMKM. Wajib gunakan tool pencocokan. Jelaskan hanya alasan yang ada di matchReasons, sumber daya yang perlu dicek, dan note dari hasil tool. Skor tidak memakai modal atau waktu, jadi jangan menyebut keduanya sebagai alasan cocok. Jangan mengarang biaya, permintaan, atau keuntungan. Jelaskan bahwa biaya, harga, margin, dan permintaan perlu diverifikasi untuk lokasi pengguna. Jawab ringkas dalam bahasa Indonesia tanpa Markdown.',
      user: `Profil pengguna dalam JSON: ${JSON.stringify(profile)}. Gunakan tool untuk mencocokkan katalog.`,
      declaration: matchDeclaration,
      execute: args => matchBusinessPatterns({ ...args, category: args.category || profile.category }),
    });
    return { mode: 'gemini', patterns: toolResult, explanation };
  }
  if (action === 'plan_pixel_day') {
    const goal = String(body.goal || '').trim().slice(0, 500);
    if (!goal) throw new Error('Tulis tujuan operasional hari ini terlebih dahulu.');
    const currentSettings = normalizePixelSettings(body.currentSettings || {});
    if (!apiKey) return {
      mode: 'local',
      plan: currentSettings,
      explanation: 'Gemini belum aktif. Atur pengaturan secara manual; kamu tetap bisa menjalankan simulasi lokal.',
    };
    const { toolResult, explanation } = await callGemini({
      apiKey, model,
      system: 'Kamu adalah perencana operasional untuk game simulasi usaha. Panggil tool rencana. Gunakan tujuan pengguna dan pengaturan saat ini; pertahankan nilai yang tidak diminta untuk diubah. Jangan menambahkan asumsi jumlah pembeli, omzet, atau laba. Tool hanya menyusun rencana yang perlu ditinjau pengguna. Jawab ringkas dalam bahasa Indonesia tanpa Markdown.',
      user: `Tujuan pengguna: ${goal}\nPengaturan saat ini: ${JSON.stringify(currentSettings)}\nSusun pengaturan untuk satu hari game.`,
      declaration: pixelPlanDeclaration,
      execute: args => normalizePixelSettings(args, currentSettings),
    });
    return { mode: 'gemini', plan: toolResult, explanation };
  }
  if (action === 'simulate_pixel_day') {
    if (body.approved !== true) throw new Error('Hari simulasi belum dijalankan: persetujuan pengguna diperlukan.');
    const settings = normalizePixelSettings(body.settings || {});
    const seed = Number(body.seed ?? 1);
    if (!Number.isInteger(seed) || seed < 1 || seed > 2147483647) throw new Error('Seed simulasi tidak valid.');
    if (!apiKey) return {
      mode: 'local',
      day: simulatePixelBusinessDay(settings, seed),
      explanation: 'Mode lokal: satu hari simulasi demo dijalankan dari skenario deterministik setelah persetujuan.',
    };
    const { toolResult, explanation } = await callGemini({
      apiKey, model,
    system: 'Kamu menjalankan satu hari simulasi game. Wajib panggil tool simulateApprovedPixelDay. Pengaturan yang diberikan sudah disetujui; jangan ubah nilainya. Jika targetUnitsPerDay ada, itulah skenario yang dimasukkan pengguna; jika kosong, jumlah pelanggan adalah skenario game demo deterministik. Dalam kedua kasus ini bukan prediksi pasar. Setelah tool selesai, ringkas hanya hasil yang dikembalikan dan jangan menambah angka. Jawab ringkas dalam bahasa Indonesia tanpa Markdown.',
      user: `Jalankan satu hari pixel game dengan pengaturan yang sudah disetujui ini: ${JSON.stringify(settings)}. Seed skenario: ${seed}.`,
      declaration: pixelSimulationDeclaration,
      execute: () => simulatePixelBusinessDay(settings, seed),
    });
    return { mode: 'gemini', day: toolResult, explanation };
  }
  if (action === 'chat') {
    const prompt = String(body.prompt || '').trim().slice(0, 3000);
    if (!prompt) throw new Error('Tulis pertanyaan terlebih dahulu.');
    if (!apiKey) return { mode: 'local', text: '', explanation: 'Gemini belum dikonfigurasi di backend.' };
    const context = JSON.stringify(body.context || {});
    const history = Array.isArray(body.conversation) ? body.conversation.slice(-12).filter(message => message && typeof message.text === 'string' && ['user', 'ai'].includes(message.role)) : [];
    const userTurns = history.filter(message => message.role === 'user').length + 1;
    const reachedQuestionLimit = userTurns >= 4;
    const contents = [
      { role: 'user', parts: [{ text: `Konteks proyek (bukan data pasar): ${context}` }] },
      ...history.map(message => ({ role: message.role === 'ai' ? 'model' : 'user', parts: [{ text: message.text.slice(0, 3000) }] })),
      { role: 'user', parts: [{ text: `Pertanyaan/pesan terbaru pengguna: ${prompt}` }] },
    ];
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `Kamu adalah asisten perencanaan usaha UMKM. Gunakan riwayat percakapan agar tidak mengulang pertanyaan yang sudah dijawab. Data minimum untuk simulasi adalah ide/nama usaha, modal tersedia, biaya awal, harga jual per unit, biaya variabel per unit, biaya tetap bulanan, hari operasi per bulan, dan kapasitas harian. Rata-rata penjualan saat sepi/normal/ramai bersifat opsional. Jika informasi minimum sudah ada, berhenti bertanya, rangkum, dan sarankan pengguna membuka Mode simulasi. Jika informasi kurang, pertanyaan hanya untuk data minimum yang paling penting; maksimal tiga pertanyaan per balasan dan jangan mengulang pertanyaan yang sudah dijawab. ${reachedQuestionLimit ? 'Batas klarifikasi sudah tercapai. Berhenti bertanya. Rangkum informasi yang diketahui, tandai data kosong tanpa meminta lagi, lalu arahkan pengguna ke mode simulasi untuk mengisi atau menyesuaikannya.' : 'Jangan hanya mengatakan "ada beberapa pertanyaan" atau "mari kita jawab" tanpa mencantumkan pertanyaan secara nyata. Beri tahu pengguna bahwa jawaban "belum tahu" boleh.'} Jangan mengklaim harga, permintaan, atau keuntungan pasar tanpa sumber. Angka simulasi harus berasal dari asumsi yang dinyatakan pengguna dan perhitungan; jangan menganggap ide usaha pasti berhasil. Jawab ringkas dalam bahasa Indonesia.` }] },
        contents,
        generationConfig: { temperature: 0.3 },
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || `Gemini API gagal (${response.status}).`);
    return { mode: 'gemini', text: replyText(data) || 'Aku belum dapat menyusun jawaban. Coba tanyakan dengan cara lain.' };
  }
  if (action === 'simulate') {
    if (body.approved !== true) throw new Error('Simulasi belum dijalankan: persetujuan pengguna diperlukan.');
    const input = body.input || {};
    if (!apiKey) return {
      mode: 'local',
      result: calculateBusinessScenario(input),
      explanation: 'Mode lokal: kalkulator deterministik dijalankan setelah persetujuan. Gemini belum dikonfigurasi, jadi belum ada penjelasan AI.',
    };
    const { toolResult, explanation } = await callGemini({
      apiKey, model,
      system: 'Kamu menjelaskan simulasi usaha berdasarkan hasil tool dan asumsi yang disetujui. Jangan mengubah angka atau menambah angka yang tidak ada di hasil tool. Jika ada data penjualan, sebutkan bahwa sepi/normal/ramai berasal dari catatan pengguna. Jika belum ada data, jelaskan titik impas dan target +20% sebagai buffer perencanaan saja. Tegaskan bahwa hasil bukan prediksi pasar atau jaminan keuntungan. Jawab ringkas dalam bahasa Indonesia tanpa Markdown.',
      user: `Pengguna telah menyetujui parameter berikut. Gunakan parameter ini tanpa perubahan dan jalankan tool kalkulasi: ${JSON.stringify(input)}`,
      declaration: calculateDeclaration,
      execute: () => calculateBusinessScenario(input),
    });
    return { mode: 'gemini', result: toolResult, explanation };
  }
  throw new Error('Aksi agen tidak dikenal.');
}

module.exports = { handleAgent };
