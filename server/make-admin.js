// Призначення ролі admin: npm run make-admin -- user@example.com
require("dotenv").config();
const mongoose = require("mongoose");
const { User } = require("./models");

async function main() {
  const email = (process.argv[2] || "").trim().toLowerCase();
  if (!email) throw new Error("Вкажіть email: npm run make-admin -- user@example.com");
  await mongoose.connect(process.env.MONGODB_URI);
  const res = await User.updateOne({ email }, { $set: { role: "admin" } });
  console.log(res.matchedCount ? `Користувача ${email} призначено адміністратором` : "Користувача не знайдено");
  await mongoose.disconnect();
}

main().catch(err => { console.error(err.message); process.exit(1); });
