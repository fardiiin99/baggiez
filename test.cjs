const { chromium } = require("playwright-core"),
  fs = require("fs"),
  assert = require("node:assert/strict");
process.env.PORT = "3017";
process.env.DB = require("path").join(
  require("os").tmpdir(),
  "baggiez-test-" + require("crypto").randomUUID() + ".db",
);
process.on("exit", () => {
  try {
    fs.unlinkSync(process.env.DB);
  } catch {}
});

(async () => {
  const next = require("next")({ dev: false });
  await next.prepare();
  await new Promise((resolve) =>
    require("http")
      .createServer(next.getRequestHandler())
      .listen(3017, "127.0.0.1", resolve),
  );
  let browser = await chromium.launch({ channel: "chrome", headless: true }),
    p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  p.setDefaultTimeout(10000);
  p.on("pageerror", console.error);
  const click = (name) =>
      p
        .getByRole("button", { name, exact: true })
        .or(p.getByRole("link", { name, exact: true }))
        .first()
        .click(),
    fill = (k, v) => p.locator("[name=" + k + "]").fill(v),
    url = "http://127.0.0.1:3017/",
    visit = async (h) => {
      await p.goto(url + h.replace("product/", "products/"));
      await p.waitForSelector("body[data-ready]");
    };
  await p.goto(url + "#product/lumi");
  await p.waitForURL(url + "products/lumi");
  const html = await (await p.request.get(url + "products/lumi")).text();
  assert(
    html.includes("Lumi Ruched Mini") && html.includes("application/ld+json"),
  );
  assert.equal(
    (await p.request.get(url + "products/fakeproduct")).status(),
    404,
  );
  await visit("");
  await p.waitForSelector(".campaign");
  assert.equal(await p.locator("article").count(), 8);
  assert.equal(await p.title(), "Baggiez");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "desktop.png" });
  assert.equal(
    (await p.request.post(url + "api/dashboard", { data: {} })).status(),
    400,
  );

  const catalog = await (await p.request.get(url + "catalog")).json();
  const groups = [...new Set(catalog.map((p) => p.category))];
  assert.equal(groups.length, 10);
  await p
    .locator(".categoryShelf")
    .getByText("Tote Bags", { exact: true })
    .click();
  await p.waitForSelector("h1:text-is('Tote Bags')");
  for (const category of groups) {
    await p.getByLabel("Filter by category").selectOption({ label: category });
    assert.deepEqual(
      await p.locator("article .title").allTextContents(),
      catalog.filter((p) => p.category === category).map((p) => p.title),
    );
  }
  const arrivals = catalog.filter((p) => p.variants[0].originals);
  assert.equal(arrivals.length, 13);
  assert.equal(arrivals.flatMap((p) => p.variants).length, 65);
  for (const product of arrivals) {
    await visit("product/" + product.id);
    await p.locator(".thumbs button").nth(1).click();
    for (const v of product.variants) {
      assert.equal(v.price, 1000);
      assert.equal(v.stock, 5);

      await p
        .getByRole("button", { name: v.name, exact: true })
        .and(p.locator(".option"))
        .click();
      assert.equal(
        await p.locator(".large").getAttribute("src"),
        v.originals[0],
      );
      await p.locator(".large").evaluate((img) => img.decode());
      await p.locator(".thumbs button").first().click();
      assert.equal(
        await p.locator(".large").getAttribute("src"),
        product.images[v.image],
      );
      await p.locator(".large").evaluate((img) => img.decode());
      await p.locator(".thumbs button").nth(1).click();
    }
  }
  await click("Enlarge photo");
  await click("Zoom in");
  await click("Close photo");
  const admin = await browser.newContext();
  await admin.request.post(url + "api/admin", {
    data: { password: fs.readFileSync("admin.key", "utf8") },
  });
  let created = await admin.request.post(url + "api/product", {
    data: {
      id: "fixture",
      title: "Test product",

      images: ["/baggiez.jpg"],
      variants: [{ name: "Default", stock: 5, price: 100, was: 0, image: 0 }],
    },
  });
  assert(created.ok());
  await p.reload();
  await visit("product/fixture");
  await click("Add to cart");
  await click("Checkout");
  await fill("name", "Tester");
  await fill("phone", "01700000000");
  await fill("address", "Test address");
  await click("Place order · Cash on delivery");
  let id = (await p.locator(".box b").innerText()).split(" ")[1];
  await visit("admin");
  await fill("password", fs.readFileSync("admin.key", "utf8"));
  await click("Sign in");
  await click("Orders");
  await p.locator("select").selectOption("Shipped");
  await p.waitForSelector("text=/Order .*Shipped/");
  await click("Products");
  await p.getByRole("button", { name: "Edit", exact: true }).last().click();
  await p.locator('input[list="category-options"]').fill("Test Accessories");
  await click("Save product");
  await p
    .getByLabel("Filter by category")
    .selectOption({ label: "Test Accessories" });
  assert.equal(await p.locator("main .row").count(), 1);
  await click("Sign out");
  await visit("track");
  await fill("id", id);
  await fill("phone", "01700000000");
  await p.locator("main form button").click();
  await p.waitForSelector("text=/Order .*Shipped/");
  await p.setViewportSize({ width: 390, height: 844 });
  await visit("");
  await p.waitForSelector("article");
  await p.waitForTimeout(500);

  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const post = async (a, data) => p.request.post(url + "api/" + a, { data });
  assert.equal(
    (
      await post("register", {
        email: "test@example.org",
        password: "example123",
      })
    ).status(),
    200,
  );
  assert.equal(
    (
      await post("support", { email: "test@example.org", message: "test" })
    ).status(),
    200,
  );
  assert.equal(
    (await post("discount", { code: "FIVE", percent: 5 })).status(),
    400,
  );
  await post("admin", { password: fs.readFileSync("admin.key", "utf8") });
  await post("discount", { code: "FIVE", percent: 5 });
  assert.equal(await (await post("coupon", { code: "FIVE" })).json(), 5);
  const item = { id: "fixture", i: 0, n: 1 },
    body = {
      items: [item],
      phone: "01700000000",
      name: "test",
      address: "sample",
      total: 1,
    };
  assert.equal((await post("checkout", body)).status(), 400);
  item.n = 999;
  assert.equal((await post("checkout", body)).status(), 400);
  assert.equal((await (await post("dashboard", {})).json()).orders.length, 1);
  await visit("product/sol");
  assert(
    await p
      .getByRole("button", { name: "Add to cart", exact: true })
      .isDisabled(),
  );
  await p.getByPlaceholder("e.g. EU 38").fill("EU 38");
  await click("Add to cart");
  await p.waitForSelector("text=/Emerald .*EU 38/");
  const shoe = { ...body, items: [{ id: "sol", i: 0, n: 1 }], total: 1080 };
  assert.equal((await post("checkout", shoe)).status(), 400);
  shoe.items[0].size = "EU 38";
  assert.equal(
    (await (await post("checkout", shoe)).json()).items[0].variant,
    "Emerald · EU 38",
  );
  const ids = [
    "case",
    "mini",
    "arc",
    "pearl",
    "sky",
    "blush",
    "pouch",
    "cherry",
  ];
  const items = ids.map((id) => ({ id, i: 0, n: 1 }));
  const order = await post("checkout", { ...body, items, total: 8080 });
  assert.equal(order.status(), 200);
  assert.equal((await order.json()).items.length, 8);
  const updated = await (await p.request.get(url + "catalog")).json();
  for (const id of ids) {
    const v = updated.find((x) => x.id === id).variants[0];
    assert.equal(v.stock, 4);
    assert.equal(v.price, 1000);
  }
  await browser.close();
  console.log("Passed");
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
