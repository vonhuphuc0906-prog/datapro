function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Chua xac thuc nguoi dung',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Ban khong co quyen thuc hien thao tac nay',
      });
    }

    return next();
  };
}

module.exports = { authorize };
