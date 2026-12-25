const { query } = require("../config/db");
const { signToken } = require("../utils/jwt");
const { hashPassword, comparePassword } = require("../utils/password");
const { success, error } = require("../utils/apiResponse");
const path = require("path");

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return error(res, "Email and password required", 400);

    const [users] = await query("SELECT u.*, r.name as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.email = ?", [email]);
    if (!users.length) return error(res, "Invalid credentials", 401);
    const user = users[0];
    if (!user.is_active) return error(res, "Account deactivated", 403);

    const match = await comparePassword(password, user.password_hash);
    if (!match) return error(res, "Invalid credentials", 401);

    await query("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?", [user.id]);

    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role_name || `role_${user.role_id}`,
      role_id: user.role_id,
      first_name: user.first_name,
      last_name: user.last_name,
    });

    const [permRows] = await query(
      `SELECT p.name as permission FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = ?`,
      [user.role_id]
    );
    const permissions = permRows.map((r) => r.permission);

    await query(
      "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address) VALUES (?, ?, ?, ?, ?)",
      [user.id, "login", "users", user.id, req.ip]
    );

    return success(res, {
      token,
      user: {
        id: user.id,
        name: `${user.first_name} ${user.last_name}`,
        email: user.email,
        avatar_url: user.avatar_url,
        role_id: user.role_id,
        role_name: user.role_name || `role_${user.role_id}`,
        permissions,
      },
    }, "Login successful");
  } catch (err) { next(err); }
};

const me = async (req, res, next) => {
  try {
    const [users] = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.role_id, u.is_active, r.name as role_name
       FROM users u LEFT JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [req.user.id]
    );
    if (!users.length) return error(res, "User not found", 404);
    const user = users[0];

    const [permRows] = await query(
      `SELECT p.name as permission FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = ?`,
      [user.role_id]
    );

    return success(res, {
      user: {
        id: user.id,
        name: `${user.first_name} ${user.last_name}`,
        email: user.email,
        phone: user.phone,
        avatar_url: user.avatar_url,
        role_id: user.role_id,
        role_name: user.role_name || `role_${user.role_id}`,
        is_active: user.is_active,
        permissions: permRows.map((r) => r.permission),
      },
    });
  } catch (err) { next(err); }
};

const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address) VALUES (?, ?, ?, ?, ?)",
        [req.user.id, "logout", "users", req.user.id, req.ip]
      );
    }
    return success(res, null, "Logged out");
  } catch (err) { next(err); }
};

const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    if (typeof current_password !== "string" || typeof new_password !== "string" || !current_password || !new_password) {
      return error(res, "Current and new password are required", 400);
    }
    if (new_password.length < 8) {
      return error(res, "New password must be at least 8 characters", 400);
    }

    const [users] = await query("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
    if (!users.length) return error(res, "User not found", 404);
    if (!(await comparePassword(current_password, users[0].password_hash))) {
      return error(res, "Current password is incorrect", 400);
    }
    if (await comparePassword(new_password, users[0].password_hash)) {
      return error(res, "New password must be different from current password", 400);
    }

    const passwordHash = await hashPassword(new_password);
    await query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, req.user.id]);
    return success(res, null, "Password changed successfully");
  } catch (err) { next(err); }
};

const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) return error(res, "Profile photo is required", 400);
    const avatarUrl = `/uploads/${path.basename(req.file.filename)}`;
    await query("UPDATE users SET avatar_url = ? WHERE id = ?", [avatarUrl, req.user.id]);
    return success(res, { avatar_url: avatarUrl }, "Profile photo updated");
  } catch (err) { next(err); }
};

module.exports = { login, me, logout, changePassword, updateAvatar };
