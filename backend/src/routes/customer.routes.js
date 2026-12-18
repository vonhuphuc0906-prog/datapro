const express = require('express');
const { authenticate } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const {
  registerCustomer,
  loginCustomer,
  getCustomers,
  getMyCustomer,
  updateMyCustomer,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customer.controller');

const router = express.Router();

// --- PUBLIC (không cần token) ---
router.post('/register', registerCustomer);
router.post('/login', loginCustomer);

// --- Cần đăng nhập ---
router.use(authenticate);

router.get('/me', authorize('CUSTOMER'), getMyCustomer);
router.put('/me', authorize('CUSTOMER'), updateMyCustomer);

router.get('/', authorize('ADMIN'), getCustomers);
router.get('/:id', authorize('ADMIN'), getCustomerById);
router.post('/', authorize('ADMIN'), createCustomer);
router.put('/:id', authorize('ADMIN'), updateCustomer);
router.delete('/:id', authorize('ADMIN'), deleteCustomer);

module.exports = router;
