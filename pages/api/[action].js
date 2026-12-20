import express from "express";
import routes from "../../routes.cjs";
import storage from "../../lib/storage.cjs";
export const config = { api: { bodyParser: false, externalResolver: true } };
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(async (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  try {
    const router = express.Router();
    routes(router, await storage(res));
    router(req, res, next);
  } catch (e) {
    console.error(e.name);
    res.status(503).json({ error: "Storage unavailable" });
  }
});
export default function handler(req, res) {
  req.url =
    req.query.action === "catalog"
      ? "/catalog"
      : "/api/" + encodeURIComponent(req.query.action);
  return app(req, res);
}
