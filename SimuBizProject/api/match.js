const { matchBusinessPatterns } = require('../business-tools.cjs');

module.exports = function matchHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan metode POST.' });
  try {
    return res.status(200).json({ patterns: matchBusinessPatterns(req.body || {}) });
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Profil belum valid.' });
  }
};
