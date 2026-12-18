const express = require('express');
const {
  getProducts,
  getProductById,
  createProduct,
  deleteProduct,
} = require('../controllers/product.controller');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', authenticate, createProduct);
router.delete('/:id', authenticate, deleteProduct);

module.exports = router;

