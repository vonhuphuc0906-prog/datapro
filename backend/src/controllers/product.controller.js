const productService = require('../services/product.service');

async function getProducts(req, res, next) {
  try {
    const data = await productService.listProducts(req.query);
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    return next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID san pham khong hop le',
      });
    }

    const product = await productService.getProductById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay san pham',
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { categoryId, sku, name, price, stock, description, imageUrl } = req.body;
    if (!categoryId || !sku || !name || price === undefined || Number(price) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Thieu categoryId, sku, name hoac price khong hop le',
      });
    }

    const created = await productService.createProduct({
      categoryId,
      sku,
      name,
      description,
      price,
      stock,
      imageUrl,
    });

    return res.status(201).json({
      success: true,
      message: 'Them san pham thanh cong',
      data: created,
    });
  } catch (err) {
    return next(err);
  }
}
async function deleteProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID san pham khong hop le',
      });
    }

    const deleted = await productService.deleteProduct(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay san pham',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Xoa san pham thanh cong',
      data: deleted,
    });
  } catch (err) {
    return next(err);
  }
}
module.exports = { getProducts, getProductById, createProduct ,deleteProduct};


