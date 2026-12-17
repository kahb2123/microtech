const success = (res, data, message = "Success", status = 200) =>
  res.status(status).json({ success: true, message, data });

const error = (res, message = "Error", status = 400, errors = null) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  return res.status(status).json(response);
};

module.exports = { success, error };
