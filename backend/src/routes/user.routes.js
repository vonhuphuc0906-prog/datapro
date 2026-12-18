const express = require('express');
const router = express.Router();

const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth'); // chỉnh tên export nếu auth.js export khác
const { authorize } = require('../middlewares/role');   // chỉnh tên export nếu role.js export khác

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', userController.listUsers);
router.get('/:id', userController.getUserById);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.patch('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;
