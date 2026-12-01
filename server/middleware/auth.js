const { User } = require("../models");
const { isObjectId } = require("../validate");

// Завантажує користувача із сесії (id зберігається в підписаній cookie)
async function attachUser(req, res, next) {
  try {
    const id = req.session && req.session.userId;
    if (id && isObjectId(id)) {
      const user = await User.findById(id).lean();
      if (user) req.user = { id: String(user._id), email: user.email, full_name: user.full_name, role: user.role };
      else req.session = null; // користувача видалено — очищуємо сесію
    }
    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Потрібно увійти в обліковий запис" });
  next();
}

const requireRole = role => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Потрібно увійти в обліковий запис" });
  if (req.user.role !== role) return res.status(403).json({ error: "Недостатньо прав" });
  next();
};

// Захист від CSRF: змінювальні запити з браузера мають приходити з того ж джерела (host)
// або з дозволеного списку. У хмарі клієнт і API мають одну адресу, тому Origin збігається з Host.
function checkOrigin(allowed) {
  return (req, res, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      const origin = req.headers.origin;
      if (origin) {
        let ok = allowed.includes(origin);
        if (!ok) {
          try { ok = new URL(origin).host === req.headers.host; } catch { ok = false; }
        }
        if (!ok) return res.status(403).json({ error: "Джерело запиту не дозволено" });
      }
    }
    next();
  };
}

module.exports = { attachUser, requireAuth, requireRole, checkOrigin };
