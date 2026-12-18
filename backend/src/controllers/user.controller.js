const userService = require('../services/user.service');

async function listUsers(req, res, next) {
  try {
    const users = await userService.findAllUsers(req.query.search);
    return res.json({
      success: true,
      data: users,
    });
  } catch (err) {
    return next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    const user = await userService.findUserById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay user',
      });
    }
    return res.json({
      success: true,
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const fullName = req.body.fullName || req.body.full_name;
    const { email, password, role = 'STAFF' } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Thieu fullName, email hoac password',
      });
    }

    const created = await userService.createUserRecord({ fullName, email, password, role });
    return res.status(201).json({
      success: true,
      message: 'Tao user thanh cong',
      data: created,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const fullName = req.body.fullName || req.body.full_name;
    const { email, role, password } = req.body;

    const updated = await userService.updateUserRecord(req.params.id, {
      fullName,
      email,
      role,
      password,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay user',
      });
    }

    return res.json({
      success: true,
      message: 'Cap nhat user thanh cong',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const deleted = await userService.deleteUserRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Khong tim thay user',
      });
    }
    return res.json({
      success: true,
      message: 'Xoa user thanh cong',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
