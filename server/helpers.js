const { isObjectId } = require("./validate");

// Express 4 не перехоплює помилки async-обробників, тому передаємо їх у next()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function idParam(req, res) {
  if (!isObjectId(req.params.id)) {
    res.status(400).json({ error: "Некоректний ідентифікатор" });
    return null;
  }
  return req.params.id;
}

const validationFail = (res, errors) =>
  res.status(422).json({ error: "Помилка валідації", errors });

module.exports = { wrap, idParam, validationFail };
