const express = require("express");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derivedKey}`;
}

function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || !password) return false;
  if (typeof storedHash !== "string" || !storedHash) return false;

  // stored format: scrypt$<salt>$<derivedKey>
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [algo, salt, expectedKey] = parts;
  if (algo !== "scrypt") return false;
  if (!salt || !expectedKey) return false;

  const actualKey = crypto.scryptSync(password, salt, 64).toString("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(actualKey, "hex"), Buffer.from(expectedKey, "hex"));
  } catch {
    return false;
  }
}

module.exports = function createAuthRouter(db) {
  const router = express.Router();
  router.post("/login", async (req, res) => {
    try {
      const { username, password } = req.body || {};
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ message: "用户名不能为空" });
      }
      if (typeof password !== "string" || !password) {
        return res.status(400).json({ message: "密码不能为空" });
      }
      const normalizedUsername = username.trim();
      const [rows] = await db.query(
        "SELECT id, username, email, password_hash FROM users WHERE username = ? LIMIT 1",
        [normalizedUsername]
      );
      const user = Array.isArray(rows) ? rows[0] : null;
      if (!user) {
        return res.status(401).json({ message: "用户名不存在" });
      }
      const ok = verifyPassword(password, user.password_hash);
      if (!ok) {
        return res.status(401).json({ message: "密码错误!" });
      }
      const token = jwt.sign(
        { sub: user.id, username: user.username, email: user.email },
        JWT_SECRET,
        { expiresIn: "3h" }
      );
      console.log(`User logged in: ${normalizedUsername} (${user.email})`);
      return res.json({ message: "登录成功", token });
    } catch (err) {
      console.error("login failed:", err);
      return res.status(500).json({ message: "登录失败，请稍后重试" });
    }
  });

  router.post("/register", async (req, res) => {
  try {
    const { username, email, password, confirmPassword } = req.body || {};
    if (typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ message: '用户名不能为空' });
    }
    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ message: '邮箱不能为空' });
    }
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ message: '密码不能为空' });
    }
    if (typeof confirmPassword !== 'string' || !confirmPassword) {
      return res.status(400).json({ message: '确认密码不能为空' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: '两次密码输入不一致' });
    }
    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim();
    // 查重
    const [usernameRows] = await db.query(
      'SELECT id FROM users WHERE username = ? LIMIT 1',
      [normalizedUsername]
    );
    if (Array.isArray(usernameRows) && usernameRows.length > 0) {
      return res.status(409).json({ message: '用户名已存在' });
    }
    // 查重
    const [emailRows] = await db.query(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );
    if (Array.isArray(emailRows) && emailRows.length > 0) {
      return res.status(409).json({ message: '邮箱已被注册' });
    }

    const passwordHash = hashPassword(password);
    const [result] = await db.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [normalizedUsername, normalizedEmail, passwordHash]
    );

    const userId = result && typeof result === 'object' ? result.insertId : undefined;
    const token = jwt.sign(
      { sub: userId, username: normalizedUsername, email: normalizedEmail },
      JWT_SECRET,
      { expiresIn: '3h' }
    );
    console.log(`User registered: ${normalizedUsername} (${normalizedEmail})`);
    return res.json({ message: '注册成功', token });
  } catch (err) {
    if (err && typeof err === 'object') {
      const code = err.code;
      if (code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: '用户名或邮箱已存在' });
      }
      if (code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
        return res.status(400).json({ message: '用户名不符合数据库约束' });
      }
    }
    console.error('register failed:', err);
    return res.status(500).json({ message: '注册失败，请稍后重试' });
  }
  });

  return router;
};


