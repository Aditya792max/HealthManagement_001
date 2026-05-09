const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const createAccessToken = (payload) =>
  jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m',
  });

const createRefreshToken = (payload) =>
  jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d',
  });

const generateTokenPair = (payload) => ({
  accessToken: createAccessToken(payload),
  refreshToken: createRefreshToken(payload),
});

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = {
  createAccessToken,
  createRefreshToken,
  generateTokenPair,
  hashToken,
};
