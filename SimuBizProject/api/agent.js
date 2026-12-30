const { handleAgent } = require('../agent.cjs');

module.exports = async function agentHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan metode POST.' });
  try {
    const result = await handleAgent(req.body || {});
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Permintaan agen tidak dapat diproses.' });
  }
};
