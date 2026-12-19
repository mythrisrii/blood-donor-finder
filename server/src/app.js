const express = require('express');
const cors = require('cors');
const donorRoutes = require('./routes/donorRoutes');
const requestRoutes = require('./routes/requestRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The Express app is built here WITHOUT listening on a port,
// so tests can use it directly (see tests/*.test.js).
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/donors', donorRoutes);
app.use('/api/requests', requestRoutes);

// These two must come LAST.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
