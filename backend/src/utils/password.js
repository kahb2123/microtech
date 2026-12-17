const bcrypt = require("bcryptjs");
const config = require("../config/env");

const hashPassword = (password) =>
  bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);

const comparePassword = (plain, hash) => bcrypt.compare(plain, hash);

module.exports = { hashPassword, comparePassword };
