const defaults = require("./categories.cjs");
const crypto = require("crypto"),
  z = require("zlib");
module.exports = function routes(
  app,
  { get, put, list, key, db, commit = async () => {} },
) {
  const id = () => crypto.randomBytes(12).toString("hex");
  const { products, settings: initial } = require("./catalog.cjs")({
    get,
    list,
  });
  let settings = initial;
  let cache;

  app.get("/catalog", (q, r) => {
    cache ??= z.gzipSync(
      JSON.stringify(Object.values(products).filter((p) => !p.hidden)),
    );
    r.set({
      "Content-Encoding": "gzip",
      "Content-Type": "application/json",
    }).send(cache);
  });
  const check = (b, m = "Invalid input") => {
      if (!b) throw Error(m);
    },
    hash = (pw, s) => crypto.scryptSync(pw, s, 32).toString("hex"),
    money = (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e8;
  app.post("/api/:action", async (q, r) => {
    try {
      check(
        q.is("application/json") &&
          (!q.headers.origin ||
            new URL(q.headers.origin).host === q.headers.host),
      );
      let a = q.params.action,
        b = q.body,
        token = q.headers.cookie?.match(/(?:^|; )sid=(\w+)/)?.[1],
        session = get("session/" + token),
        user = session?.until > Date.now() ? session.user : null,
        admin = user === "admin",
        email = String(b.email || "")
          .trim()
          .toLowerCase(),
        out = true;
      function login(name) {
        let t = id();
        put("session/" + t, { user: name, until: Date.now() + 86400000 });
        r.cookie("sid", t, {
          secure: !!process.env.VERCEL,
          httpOnly: true,
          sameSite: "strict",
        });
      }
      if (a === "state")
        out = {
          settings,
          user,
          orders:
            user && !admin ? list("order").filter((o) => o.user === user) : [],
          reviews: list("review")
            .filter((x) => x.approved)
            .map(({ email, ...x }) => x),
        };
      else if (a === "logout") {
        if (session) put("session/" + token, null);
        r.clearCookie("sid");
      } else if (a === "admin") {
        check(key && b.password === key, "Incorrect key");
        login("admin");
      } else if (["login", "register"].includes(a)) {
        check(
          /^.+@.+\..+$/.test(email) && b.password?.length >= 8,
          "Enter an email and at least 8 password characters",
        );
        let u = get("user/" + email);
        if (a === "register") {
          check(!u, "Email already registered");
          let salt = id();
          put("user/" + email, { email, salt, hash: hash(b.password, salt) });
        } else
          check(u && u.hash === hash(b.password, u.salt), "Incorrect login");
        login(email);
      } else if (a === "track") {
        let o = get("order/" + b.id);
        check(o && o.phone === b.phone, "Order and phone do not match");
        out = o;
      } else if (a === "support" || a === "newsletter" || a === "review") {
        check(email.includes("@"));
        if (a === "review")
          check(
            user === email &&
              products[b.product] &&
              b.message &&
              [1, 2, 3, 4, 5].includes(+b.rating),
          );
        let k = a === "newsletter" ? email : id();
        put(a + "/" + k, {
          id: k,
          email,
          message: b.message,
          product: b.product,
          rating: b.rating,
          date: new Date().toLocaleDateString(),
          status: "Open",
        });
      } else if (a === "checkout") {
        check(
          b.name?.trim() &&
            b.address?.trim() &&
            /^\+?[0-9]{8,15}$/.test(b.phone) &&
            b.items?.length,
          "Check your delivery details",
        );
        let changed = new Map(),
          total = 0,
          items = b.items.map(({ id, i, n, size }) => {
            let p = changed.get(id) || structuredClone(products[id]),
              v = p?.variants[i];
            check(
              p &&
                !p.hidden &&
                v &&
                Number.isInteger(i) &&
                money(n) &&
                n &&
                v.price > 0 &&
                v.stock >= n,
              "Item unavailable or insufficient stock",
            );
            if (p.requiresSize)
              check(
                typeof size === "string" && size.trim() && size.length <= 24,
                "Please enter your shoe size",
              );
            v.stock -= n;
            changed.set(id, p);
            total += v.price * n;
            return {
              id,
              i,
              n,
              title: p.title,
              variant: p.requiresSize ? v.name + " · " + size.trim() : v.name,
              price: v.price,
            };
          });
        const coupon = get("coupon");
        let discount = b.code && coupon?.code === b.code ? coupon.percent : 0;
        check(!b.code || discount, "Invalid discount code");
        total =
          Math.round((total * (100 - discount)) / 100) + settings.shipping;
        check(total === b.total, "Total changed. Refresh and check your cart.");
        out = {
          id: id().slice(0, 12),
          date: new Date().toISOString(),
          user: admin ? null : user,
          name: b.name,
          address: b.address,
          phone: b.phone,
          items,
          total,
          status: "Pending",
          discount,
        };
        db.exec("BEGIN");
        for (let [k, p] of changed) put("product/" + k, p);
        put("order/" + out.id, out);
        db.exec("COMMIT");
        Object.assign(products, Object.fromEntries(changed));
        cache = null;
      } else if (a === "coupon") {
        let c = get("coupon");
        check(c?.code && c.code === b.code, "Invalid coupon");
        out = c.percent;
      } else {
        check(admin, "Admin login required");
        if (a === "dashboard")
          out = {
            orders: list("order"),
            support: list("support"),
            customers: list("user").map((x) => x.email),
            newsletter: list("newsletter"),
            reviews: list("review"),
            hidden: Object.values(products).filter((p) => p.hidden),
            coupon: get("coupon") || { code: "", percent: 0 },
          };
        else if (a === "settings") {
          check(money(b.shipping) && b.brand);
          put(a, b);
          settings = b;
        } else if (a === "discount") {
          check(money(b.percent) && b.percent <= 100);
          put("coupon", b);
        } else if (a === "product") {
          check(
            b.title &&
              b.images.length &&
              b.variants.length &&
              b.variants.every(
                (v) =>
                  v.name && money(v.price) && money(v.stock) && money(v.was),
              ),
          );
          b.id = b.id || id();
          const name =
            String(b.category || "")
              .trim()
              .replace(/\s+/g, " ") ||
            defaults[b.id] ||
            "Other";
          check(
            name.length <= 50 && !name.includes("/"),
            "Use a category up to 50 characters without slashes",
          );
          b.category =
            Object.values(products).find(
              (p) => p.category.toLowerCase() === name.toLowerCase(),
            )?.category || name;
          put("product/" + b.id, b);
          products[b.id] = b;
          cache = null;
        } else if (a === "update") {
          check(["order", "support", "review"].includes(b.type));
          let k = b.type + "/" + b.id,
            x = get(k);
          check(x);
          put(k, { ...x, status: b.status, approved: b.status === "Approved" });
        } else check(false);
      }
      await commit();
      r.json(out);
    } catch (e) {
      if (db.isTransaction) db.exec("ROLLBACK");
      r.status(400).json({ error: e.message });
    }
  });
};
