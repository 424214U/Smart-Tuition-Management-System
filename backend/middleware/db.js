const mongoose = require('mongoose');

// Middleware to ensure Mongoose is connected before handling requests.
// If not connected, return 503 so callers (frontend / Postman) get a fast, meaningful response
// instead of Mongoose buffering and timing out.

function ensureDbConnected(req, res, next) {
  // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState === 1) return next();
  // If we're connecting, give a meaningful message
  if (mongoose.connection.readyState === 2) {
    return res.status(503).json({ message: 'Database connecting, please retry shortly.' });
  }
  return res.status(503).json({ message: 'Database not available. Check server logs or connection.' });
}

module.exports = { ensureDbConnected };
