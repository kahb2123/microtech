const jwt = require("jsonwebtoken");
const config = require("../config/env");

const signToken = (payload, expiresIn = config.JWT_EXPIRES_IN) =>
  jwt.sign(payload, config.JWT_SECRET, { expiresIn });

const verifyToken = (token) => jwt.verify(token, config.JWT_SECRET);

module.exports = { signToken, verifyToken };
