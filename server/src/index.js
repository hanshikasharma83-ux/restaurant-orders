require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const connectDb = require('./config/db');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', require('./routes/orderList'));
app.use('/api/orders', require('./routes/collaborators'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/dashboard', require('./routes/dashboard'));
// In production the React app is built into client/dist and served from here,
// so the whole app lives at one address. Any page address that is not an API
// call is answered with the React app, which handles its own routes.
const path = require('path');
const fs = require('fs');
const clientDist = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Central error handler. express-async-errors makes Express 4 forward errors
// thrown inside async route handlers here, instead of hanging the request.
app.use((err, req, res, next) => {
  console.error(`${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;
connectDb()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });