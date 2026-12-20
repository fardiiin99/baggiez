const fs = require("fs"),
  crypto = require("crypto"),
  z = require("zlib"),
  db = new (process.getBuiltinModule("node:sqlite").DatabaseSync)(
    process.env.DB || "store.db",
  );
db.exec("CREATE TABLE IF NOT EXISTS records(k TEXT PRIMARY KEY,v TEXT)");
const get = (k) =>
    JSON.parse(
      db.prepare("SELECT v FROM records WHERE k=?").get(k)?.v || "null",
    ),
  put = (k, v) =>
    db
      .prepare("INSERT OR REPLACE INTO records VALUES (?,?)")
      .run(k, JSON.stringify(v)),
  list = (k) =>
    db
      .prepare("SELECT v FROM records WHERE k GLOB ? ORDER BY rowid DESC")
      .all(k + "/*")
      .map((x) => JSON.parse(x.v)),
  id = () => crypto.randomBytes(12).toString("hex");
if (!fs.existsSync("admin.key")) fs.writeFileSync("admin.key", id());
const key = fs.readFileSync("admin.key", "utf8").trim();
module.exports = { db, get, put, list, key };
