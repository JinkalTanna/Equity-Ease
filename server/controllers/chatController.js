const chatService = require('../services/chatService');

const requestLog = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 12;

const askPortfolioAssistant = async (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (!message || message.length > 1200) return res.status(400).json({ message: 'Please send a question between 1 and 1,200 characters.' });
  const now = Date.now();
  const recent = (requestLog.get(req.user.id) || []).filter((timestamp) => now - timestamp < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return res.status(429).json({ message: 'Please wait a minute before sending more questions.' });
  recent.push(now);
  requestLog.set(req.user.id, recent);
  try {
    const result = await chatService.ask(req.user.id, message);
    res.json({ ...result, generatedAt: new Date().toISOString() });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message || 'Unable to answer right now.' });
  }
};

const getChatStatus = (req, res) => res.json({ available: Boolean(process.env.GEMINI_API_KEY), provider: 'Gemini' });
module.exports = { askPortfolioAssistant, getChatStatus };
