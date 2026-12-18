const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testDbConnection } = require('./src/config/db');
const { swaggerSpec } = require('./src/config/swagger');
const { errorHandler } = require('./src/middlewares/errorHandler');

const authRoutes = require('./src/routes/auth.routes');
const categoryRoutes = require('./src/routes/category.routes');
const customerRoutes = require('./src/routes/customer.routes');
const productRoutes = require('./src/routes/product.routes');
const orderRoutes = require('./src/routes/order.routes');
const reportRoutes = require('./src/routes/report.routes');
const userRoutes = require('./src/routes/user.routes');
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', async (req, res) => {
  try {
    await testDbConnection();
    return res.status(200).json({
      success: true,
      message: 'API va PostgreSQL hoat dong binh thuong',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Khong ket noi duoc PostgreSQL',
    });
  }
});

// Xem nhanh spec OpenAPI / Swagger JSON
app.get('/api/docs.json', (req, res) => {
  return res.status(200).json(swaggerSpec);
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Khong tim thay endpoint',
  });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server dang chay tai http://localhost:${PORT}`);
});
