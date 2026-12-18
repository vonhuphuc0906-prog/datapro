function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Loi rang buoc PostgreSQL (unique, foreign key, check)
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'Du lieu bi trung lap (unique constraint)',
    });
  }

  if (err.code === '23503' || err.code === '23514' || err.code === 'P0001') {
    return res.status(400).json({
      success: false,
      message: err.message || 'Du lieu khong hop le hoac vi pham rang buoc CSDL',
    });
  }
  if (err.code === '23001') {
    return res.status(400).json({
      success: false,
      message: 'Khong the xoa khach hang vi da co don hang lien quan',
    });
  }
  
  return res.status(500).json({
    success: false,
    message: 'Loi he thong may chu',
  });
}

module.exports = { errorHandler };
