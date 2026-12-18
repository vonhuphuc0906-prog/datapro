const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Shop Online API - Lap trinh CSDL',
    version: '1.0.0',
    description: 'Tai lieu API cho he thong ban hang truc tuyen (PostgreSQL + Express)',
  },
  servers: [
    {
      url: 'http://localhost:3000/api',
      description: 'Local development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'Kiem tra trang thai API va CSDL',
        security: [],
        responses: {
          200: { description: 'Hoat dong binh thuong' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Dang nhap lay JWT token',
        security: [],
        responses: {
          200: { description: 'Dang nhap thanh cong' },
          401: { description: 'Sai thong tin dang nhap' },
        },
      },
    },
    '/categories': {
      get: {
        summary: 'Danh sach danh muc',
        security: [],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        summary: 'Them danh muc moi',
        responses: { 201: { description: 'Da tao' } },
      },
    },
    '/customers': {
      get: {
        summary: 'Danh sach khach hang',
        responses: { 200: { description: 'OK' } },
      },
      post: {
        summary: 'Them khach hang moi',
        responses: { 201: { description: 'Da tao' } },
      },
    },
    '/products': {
      get: {
        summary: 'Danh sach san pham',
        security: [],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        summary: 'Them san pham moi',
        responses: { 201: { description: 'Da tao' } },
      },
    },
    '/orders': {
      post: {
        summary: 'Tao don hang (goi sp_create_order)',
        responses: { 201: { description: 'Tao don thanh cong' } },
      },
    },
    '/reports/revenue': {
      get: {
        summary: 'Bao cao doanh thu theo danh muc',
        responses: { 200: { description: 'OK' } },
      },
    },
    '/reports/top-products': {
      get: {
        summary: 'Bao cao top san pham ban chay',
        responses: { 200: { description: 'OK' } },
      },
    },
    '/reports/customer-spending': {
      get: {
        summary: 'Bao cao chi tieu theo khach hang',
        responses: { 200: { description: 'OK' } },
      },
    },
  },
};

module.exports = { swaggerSpec };
