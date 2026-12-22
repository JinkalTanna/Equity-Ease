const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { askPortfolioAssistant, getChatStatus } = require('../controllers/chatController');

const router = express.Router();
router.get('/status', protect, getChatStatus);
router.post('/', protect, askPortfolioAssistant);
module.exports = router;
