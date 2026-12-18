const orderService = require('../services/order.service');

async function getOrders(req, res, next) {
  try {
    if (req.user?.role === 'CUSTOMER') {
      const data = await orderService.listOrders({ ...req.query, customerId: req.user.id });
      return res.status(200).json({ success: true, ...data });
    }

    const data = await orderService.listOrders(req.query);
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (err) {
    return next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID don hang khong hop le',
      });
    }

    const order = await orderService.getOrderById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay don hang',
      });
    }

    if (req.user?.role === 'CUSTOMER' && order.customer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Ban khong co quyen xem don hang nay',
      });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (err) {
    return next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const { customerId, note, items } = req.body;

    // Customer tự đặt → lấy id từ token. Admin đặt hộ → lấy từ body.
    const finalCustomerId = req.user?.role === 'CUSTOMER'
      ? req.user.id
      : customerId;

    if (!finalCustomerId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Can co customerId va danh sach items (>= 1 san pham)',
      });
    }

    const order = await orderService.createOrder({
      customerId: finalCustomerId,
      createdBy: req.user?.role === 'ADMIN' ? req.user.id : null,
      note,
      items,
    });

    return res.status(201).json({
      success: true,
      message: 'Tao don hang thanh cong',
      data: order,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID don hang khong hop le',
      });
    }

    if (!status || !String(status).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui long cung cap status moi',
      });
    }

    const updated = await orderService.updateOrderStatus(id, status);
    return res.status(200).json({
      success: true,
      message: 'Cap nhat trang thai don hang thanh cong',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteOrder(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID don hang khong hop le',
      });
    }

    const deleted = await orderService.deleteOrder(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay don hang',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Xoa don hang thanh cong',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  deleteOrder,
};
