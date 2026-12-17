const { error } = require("../utils/apiResponse");

const errorHandler = (err, req, res, next) => {
  console.error(err);
  const status = err.statusCode || 500;
  const message = err.message || "Internal server error";
  return error(res, message, status);
};

module.exports = { errorHandler };
