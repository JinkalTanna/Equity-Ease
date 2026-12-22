require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

// Middleware
app.use(helmet()); // Set security HTTP headers
const corsOrigins = process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin: corsOrigins?.length ? corsOrigins : true }));
app.use(morgan('dev')); // Logger
app.use(express.json()); // Body parser for JSON
app.use(express.urlencoded({ extended: true })); // URL encoded data

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/portfolio', require('./routes/portfolioRoutes'));
app.use('/api/market', require('./routes/marketRoutes'));
app.use('/api', require('./routes/alertRoutes')); // mounts /api/watchlist and /api/alerts
app.use('/api/recommendations', require('./routes/recommendationRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));

// Background Jobs
const cron = require('node-cron');
const alertService = require('./services/alertService');

// Basic route for testing
app.get('/', (req, res) => {
    res.send('Stock Portfolio API is running...');
});

// Error Handling Middleware
app.use((err, req, res, next) => {
    console.error(err.stack);

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(statusCode).json({
        success: false,
        statusCode,
        message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
    cron.schedule('*/5 * * * *', () => {
        alertService.checkAlerts().catch((error) => {
            console.error('Alert check failed:', error.message);
        });
    });

    app.listen(PORT, () => {
        console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
}

module.exports = app;
