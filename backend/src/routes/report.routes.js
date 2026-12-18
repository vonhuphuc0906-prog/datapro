const express = require('express');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const {
  getRevenueReport,
  getTopProductsReport,
  getCustomerSpendingReport,
  getDailyRevenueReport,
  getLowStockReport,
} = require('../controllers/report.controller');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/revenue', getRevenueReport);
router.get('/top-products', getTopProductsReport);
router.get('/customer-spending', getCustomerSpendingReport);
router.get('/daily-revenue', getDailyRevenueReport);
router.get('/low-stock', getLowStockReport);

module.exports = router;
