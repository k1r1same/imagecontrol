const express = require('express');
const mysql = require('mysql2');

const app = express();

const PORT = 3000;


// 解析 JSON 请求体（为以后预留）
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Image Manager Backend is running');
});

// 获取图片列表（假数据）
app.get('/api/images', (req, res) => {
  res.json([
    { id: 1, name: 'image_1.jpg' },
    { id: 2, name: 'image_2.jpg' },
    { id: 3, name: 'image_3.jpg' }
  ]);
});

// 上传图片（不处理文件，只做占位）
app.post('/api/upload', (req, res) => {
  res.json({ message: 'Upload endpoint (not implemented)' });
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
