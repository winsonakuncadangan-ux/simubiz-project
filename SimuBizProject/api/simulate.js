const { calculateBusinessScenario } = require('../business-tools.cjs');

module.exports = function simulateHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan metode POST.' });
  try {
    const result = calculateBusinessScenario(req.body || {});
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Input simulasi tidak valid.' });
  }
};
