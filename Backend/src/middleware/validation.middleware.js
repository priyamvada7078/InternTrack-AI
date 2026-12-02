const { validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const firstMessage = errors.array()[0]?.msg || "Validation failed";
    return res.status(400).json({
      success: false,
      message: firstMessage,
      errors: errors.array(),
    });
  }

  next();
};

module.exports = validate;
