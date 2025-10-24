const express = require('express');
const mysql = require('mysql2');
const path = require("path");
const createApiRouter = require("./api");
const createAuthRouter = require("./auth");
const { requireAuth } = require("./jwtAuth");
const app = express();

const PORT = 3000;
// 连接mysql数据库
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '050718',
  database: 'imagecontrol'
});
const db = pool.promise();

pool.getConnection((err, connection) => {
  if (err) {
    console.error('数据库连接失败:', err);
  } else {
    console.log('成功连接到数据库');
    connection.release(); // 释放连接
  }
});

app.use(express.json());

// 静态提供上传图片
const uploadsRoot = path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadsRoot));

app.get('/', (req, res) => {
  res.send('Image Manager Backend is running');
});

app.use('/api', createApiRouter({ db, uploadsRoot, requireAuth }));

app.use('/auth', createAuthRouter(db));

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
