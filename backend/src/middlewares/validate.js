function validatePositiveIntId(paramName = 'id') {
  return (req, res, next) => {
    const raw = req.params[paramName];
    const num = Number(raw);
    if (!Number.isInteger(num) || num <= 0) {
      return res.status(400).json({
        success: false,
        message: `Tham so ${paramName} phai la so nguyen duong`,
      });
    }
    req.params[paramName] = num;
    return next();
  };
}

function validateRequiredFields(fields = []) {
  return (req, res, next) => {
    const missing = fields.filter((field) => {
      const val = req.body[field];
      return val === undefined || val === null || String(val).trim() === '';
    });

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Thieu truong bat buoc: ${missing.join(', ')}`,
      });
    }
    return next();
  };
}

module.exports = {
  validatePositiveIntId,
  validateRequiredFields,
};
