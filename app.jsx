import React, { useState as state, useEffect } from "react";
import { href } from "./lib/paths";
import {
  UserRound,
  ShoppingBag,
  Search,
  Menu,
  X,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Truck,
  RefreshCcw,
  Headphones,
  Trash2,
} from "lucide-react";
export default function createStore({ items, settings, route }) {
  let all = items,
    s = { settings, orders: [], reviews: [], user: null },
    dash = {},
    refresh,
    cart = [],
    favorites = [];
  const cash = (n) => "৳ " + n.toLocaleString("en-US"),
    find = (id) => all.find((p) => p.id === id),
    save = () => {
      localStorage.cart = JSON.stringify(cart);
      localStorage.favorites = JSON.stringify(favorites);
      refresh();
    },
    go = (p) => location.assign(href(p)),
    photo = (u, w = 600) =>
      u?.includes("cdn.shopify.com") ? u + "&width=" + w : u;
  async function api(a, b = {}) {
    const res = await fetch("/api/" + a, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(b),
      }),
      x = await res.json();
    if (!res.ok) throw Error(x.error);
    return x;
  }
  function Button({ to, children, ...rest }) {
    return (
      <a href={href(to)} {...rest}>
        {children}
      </a>
    );
  }
  function Form({ fields = [], send, label = "Submit", children }) {
    let [msg, set] = state(""),
      [busy, wait] = state(false);
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          let f = e.currentTarget;
          wait(true);
          try {
            let result = await send(Object.fromEntries(new FormData(f)));
            set(result || "Saved");
            if (result) f.reset();
          } catch (err) {
            set(err.message);
          } finally {
            wait(false);
          }
        }}
      >
        {fields.map((k) => (
          <label key={k}>
            {k}
            {["message", "address"].includes(k) ? (
              <textarea name={k} required />
            ) : (
              <input
                name={k}
                required
                type={["email", "password"].includes(k) ? k : "text"}
              />
            )}
          </label>
        ))}
        {children}
        <button disabled={busy} className="solid">
          {busy ? "Please wait…" : label}
        </button>
        <output>{msg}</output>
      </form>
    );
  }
  function Price({ v }) {
    if (!v.price) return <div className="soon">Unavailable</div>;
    return (
      <div className="price">
        {cash(v.price)} {v.was > v.price && <del>{cash(v.was)}</del>}
      </div>
    );
  }
  function Card({ p }) {
    let [i, pick] = state(-1),
      v = p.variants[Math.max(i, 0)],
      liked = favorites.includes(p.id),
      url = photo(
        p.images[v.image] && i >= 0 ? p.images[v.image] : p.images[0],
      );
    return (
      <article>
        <div className="shot">
          <Button to={"product/" + p.id + (i >= 0 ? "/" + i : "")}>
            <img
              loading="lazy"
              src={url}
              alt={p.title}
              onError={(e) => {
                if (!e.target.dataset.retry) {
                  e.target.dataset.retry = "1";
                  e.target.src = photo(p.images[0]);
                }
              }}
            />
          </Button>
          {v.was > v.price && (
            <small>Save {Math.round(100 - (100 * v.price) / v.was)}%</small>
          )}
          <button
            aria-label="Save item"
            className="like"
            onClick={() => {
              favorites = liked
                ? favorites.filter((x) => x !== p.id)
                : [...favorites, p.id];
              save();
            }}
          >
            <Heart size={19} fill={liked ? "black" : "none"} />
          </button>
          <Button
            className="quick"
            aria-label="View options"
            to={"product/" + p.id + (i >= 0 ? "/" + i : "")}
          >
            <Plus />
          </Button>
        </div>
        <Button
          className="title"
          to={"product/" + p.id + (i >= 0 ? "/" + i : "")}
        >
          {p.title}
        </Button>
        <Price v={v} />
        {p.variants.map((v, j) => (
          <button
            key={j}
            className={"dot " + (i === j ? "selected" : "")}
            style={{
              backgroundImage:
                "url(" + photo(p.images[v.image] || p.images[0], 80) + ")",
            }}
            aria-label={v.name}
            title={v.name}
            onClick={() => pick(j)}
          />
        ))}
      </article>
    );
  }
  function Grid({ items }) {
    return (
      <div className="grid">
        {items.map((p) => (
          <Card key={p.id} p={p} />
        ))}
      </div>
    );
  }
  function Rail({ items, title }) {
    let [pos, set] = state(0),
      [width, resize] = state(1280),
      n = width < 760 ? 2 : width < 1100 ? 3 : 4;
    useEffect(() => {
      let change = () => {
        resize(innerWidth);
        set(0);
      };
      change();
      window.addEventListener("resize", change);
      return () => removeEventListener("resize", change);
    }, []);
    return (
      <section>
        <h2>{title}</h2>
        {items.length ? (
          <div className="rail">
            <button
              aria-label="Previous"
              disabled={items.length <= n}
              onClick={() => set(pos ? pos - 1 : Math.max(0, items.length - n))}
            >
              <ChevronLeft />
            </button>
            <Grid items={items.slice(pos, pos + n)} />
            <button
              aria-label="Next"
              disabled={items.length <= n}
              onClick={() => set(pos + n >= items.length ? 0 : pos + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        ) : (
          <Slots count={n} />
        )}
        <Button className="outline" to="shop">
          View all
        </Button>
      </section>
    );
  }

  function categories(items = all) {
    return [...new Set(items.map((p) => p.category))]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }
  function CategoryFilter({ items = all, value, onChange }) {
    return (
      <select
        aria-label="Filter by category"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">All categories</option>
        {categories(items).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    );
  }
  function CategoryShelf() {
    return (
      <section className="categoryShelf">
        <h2>Shop by category</h2>
        <div>
          {categories().map((name) => {
            const p = all.find((p) => p.category === name);
            return (
              <Button key={name} to={"shop/" + name}>
                <img loading="lazy" src={photo(p.images[0], 350)} alt="" />
                {name}
              </Button>
            );
          })}
        </div>
      </section>
    );
  }
  function Home() {
    let [tab, set] = state(0),
      c = s.settings;
    return (
      <>
        {c.banner || c.mobile ? (
          <Button className="hero" to="shop">
            <picture>
              <source media="(max-width:700px)" srcSet={c.mobile || c.banner} />
              <img src={c.banner || c.mobile} alt={c.announcement} />
            </picture>
            {c.banner === "/main.webp" && (
              <span className="campaign">
                <small>BAGGIEZ COLLECTION</small>
                <strong>The Vanity Edit</strong>
                <b>Explore collection →</b>
              </span>
            )}
          </Button>
        ) : (
          <div className="blank lead" aria-hidden="true" />
        )}
        <div className="ticker">
          <div>
            {Array(12)
              .fill("  ✦  " + c.announcement + "     ")
              .join("")}
          </div>
        </div>
        <Rail
          key={tab}
          title={["Prime Drop", "New In", "Trend"].map((t, i) => (
            <button
              key={t}
              className={tab === i ? "active" : ""}
              onClick={() => set(i)}
            >
              {t}
            </button>
          ))}
          items={
            tab === 1
              ? all.slice(0, 8)
              : tab === 2
                ? all.filter((_, i) => i % 2 === 1)
                : all.slice(0, 12)
          }
        />
        {c.secondaryBanner ? (
          <Button
            className="hero olive"
            to={
              c.secondaryBanner === "/second.webp" && find("mini")
                ? "product/mini"
                : "shop"
            }
          >
            <img src={c.secondaryBanner} alt="Shop collection" />
            {c.secondaryBanner === "/second.webp" && (
              <span className="campaign">
                <small>THE MINI SERIES</small>
                <strong>Olive in focus</strong>
                <b>Discover the mini →</b>
              </span>
            )}
          </Button>
        ) : (
          <div className="blank secondary" aria-hidden="true" />
        )}
        <CategoryShelf />
        <Rail
          title="Just Landed"
          items={all.length > 4 ? all.slice(4, 16) : all}
        />

        <section>
          <h2>Our Story</h2>
          {c.story}
        </section>
      </>
    );
  }
  function Shop({ page, initial }) {
    const [category, change] = state(initial || "");
    let [q, type] = state(""),
      [sort, order] = state(""),
      [limit, more] = state(24),
      [stock, filter] = state(false),
      [max, cap] = state("");
    let items = all.filter(
      (p) =>
        (!category || p.category === category) &&
        (page !== "favorites" || favorites.includes(p.id)) &&
        [p.title, p.category, ...p.variants.map((v) => v.name)]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        p.variants.some(
          (v) =>
            (!stock || v.stock) &&
            (!max || v.price <= +max) &&
            (page !== "sale" || v.was > v.price),
        ),
    );
    if (page === "new")
      items.sort((a, b) => (b.rank ?? 1000) - (a.rank ?? 1000));
    if (sort)
      items.sort((a, b) => +sort * (a.variants[0].price - b.variants[0].price));
    return (
      <main>
        <h1>
          {
            {
              sale: "Sale",
              new: "New Arrivals",
              shop: category || "Shop",
              search: "Search",
              favorites: "Saved items",
            }[page]
          }
        </h1>
        <div className="filters">
          <CategoryFilter
            value={category}
            onChange={(name) => {
              change(name);
              if (page === "shop")
                history.replaceState(
                  history.state,
                  "",
                  href(name ? "shop/" + name : "shop"),
                );
            }}
          />
          <input
            autoFocus={page === "search"}
            placeholder="Search products"
            value={q}
            onChange={(e) => type(e.target.value)}
          />
          <input
            placeholder="Max price"
            type="number"
            onChange={(e) => cap(e.target.value)}
          />
          <select onChange={(e) => order(e.target.value)}>
            <option value="">Featured</option>
            <option value="1">Price low to high</option>
            <option value="-1">Price high to low</option>
          </select>
          <label>
            <input type="checkbox" onChange={() => filter(!stock)} /> In stock
          </label>
          {items.length} {items.length === 1 ? "product" : "products"}
        </div>
        {!items.length && (
          <p className="empty">
            {all.length ? "No matching products." : "No products available."}
          </p>
        )}
        <Grid items={items.slice(0, limit)} />
        {limit < items.length && (
          <button className="outline" onClick={() => more(limit + 24)}>
            Load more
          </button>
        )}
      </main>
    );
  }
  function Product({ p, choice }) {
    let [i, pick] = state(
        Number.isInteger(Number(choice)) && p.variants[Number(choice)]
          ? Number(choice)
          : Math.max(
              0,
              p.variants.findIndex((v) => v.stock),
            ),
      ),
      [n, qty] = state(1),
      v = p.variants[i];
    const [requested, setRequested] = state("");
    const size = requested.trim();
    function add(dest) {
      if (p.requiresSize && !size) return;
      const same = cart.filter((x) => x.id === p.id && x.i === i);
      let row = same.find((x) => (x.size || "") === size);
      if (n + same.reduce((t, x) => t + x.n, 0) > v.stock)
        return alert("Insufficient stock");
      if (row) row.n += n;
      else cart.push({ id: p.id, i, n, size });
      save();
      go(dest);
    }
    return (
      <main>
        <div className="split">
          <Gallery
            p={p}
            i={i}
            select={(j) => {
              pick(j);
              qty(1);
            }}
          />
          <div>
            <Button className="categoryLink" to={"shop/" + p.category}>
              {p.category}
            </Button>
            <h1>{p.title}</h1>
            <Price v={v} />
            <p>Color • {v.name}</p>
            {p.variants.map((x, j) => (
              <button
                className={"option " + (j === i ? "chosen" : "")}
                key={j}
                onClick={() => {
                  pick(j);

                  qty(1);
                }}
              >
                {x.name}
              </button>
            ))}
            {v.price > 0 ? (
              <>
                {p.requiresSize && (
                  <label>
                    Requested shoe size
                    <input
                      value={requested}
                      onChange={(e) => setRequested(e.target.value)}
                      maxLength={24}
                      placeholder="e.g. EU 38"
                      required
                    />
                    <small>Size subject to confirmation before dispatch.</small>
                  </label>
                )}
                <p>{v.stock} available</p>
                <Counter n={n} max={v.stock} change={qty} />
                <button
                  disabled={!v.stock || (p.requiresSize && !size)}
                  className="solid"
                  onClick={() => add("cart")}
                >
                  Add to cart
                </button>
                <button
                  disabled={!v.stock || (p.requiresSize && !size)}
                  className="outline"
                  onClick={() => add("checkout")}
                >
                  Buy now
                </button>
              </>
            ) : (
              <p>This item is currently unavailable.</p>
            )}
            <details open>
              <summary>Description</summary>
              {p.description}
            </details>
            <details>
              <summary>Shipping & returns</summary>
              {cash(s.settings.shipping)} delivery. {s.settings.returns}
            </details>
            <details>
              <summary>Reviews</summary>
              {s.reviews
                .filter((x) => x.product === p.id)
                .map((x) => (
                  <p key={x.id}>
                    {x.rating} ★ {x.message}
                  </p>
                ))}
              {s.user && s.user !== "admin" ? (
                <Form
                  fields={["message"]}
                  label="Submit review"
                  send={(b) =>
                    api("review", { ...b, product: p.id, email: s.user }).then(
                      () => "Awaiting approval",
                    )
                  }
                >
                  <select name="rating">
                    {[5, 4, 3, 2, 1].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Form>
              ) : (
                <Button to="account">Sign in to review</Button>
              )}
            </details>
          </div>
        </div>
        <Rail
          title="You may also like"
          items={all.filter((x) => x.id !== p.id).slice(0, 12)}
        />
      </main>
    );
  }
  function Counter({ n, max, change }) {
    return (
      <span className="counter">
        <button disabled={n <= 1} onClick={() => change(n - 1)}>
          −
        </button>
        {n}
        <button disabled={n >= max} onClick={() => change(n + 1)}>
          +
        </button>
      </span>
    );
  }
  function Order({ o }) {
    return (
      <div className="box">
        <b>
          Order {o.id} • {o.status}
        </b>
        <p>{new Date(o.date).toLocaleString()}</p>
        {o.items.map((x, i) => (
          <p key={i}>
            {x.n} × {x.title} ({x.variant})
          </p>
        ))}
        {cash(o.total)} • Cash on delivery
        <p>
          {o.name} · {o.phone} · {o.address}
        </p>
      </div>
    );
  }
  function Cart({ checkout }) {
    let [code, apply] = state(""),
      [percent, discount] = state(0),
      [done, finish] = state(null);
    if (done)
      return (
        <main>
          <h1>Thank you for your order</h1>
          <p>Save your order number for tracking.</p>
          <Order o={done} />
          <Button to="">Continue shopping</Button>
        </main>
      );
    if (!cart.length)
      return (
        <main>
          <h1>Your cart is empty</h1>
          <Button className="outline" to="shop">
            Continue shopping
          </Button>
        </main>
      );
    let sub = cart.reduce(
        (t, x) => t + x.n * find(x.id).variants[x.i].price,
        0,
      ),
      total = Math.round(sub * (1 - percent / 100)) + s.settings.shipping;
    return (
      <main className="medium">
        <h1>{checkout ? "Checkout" : "Your cart"}</h1>
        {cart.map((x, j) => {
          let p = find(x.id),
            v = p.variants[x.i];
          return (
            <div className="row" key={j}>
              <img
                width="82"
                src={photo(p.images[v.image] || p.images[0], 160)}
              />
              <Button to={"product/" + x.id + "/" + x.i}>
                {p.title}
                <br />
                {v.name}
                {x.size && " · " + x.size}
              </Button>
              <Counter
                n={x.n}
                max={
                  v.stock -
                  cart
                    .filter((y) => y !== x && y.id === x.id && y.i === x.i)
                    .reduce((t, y) => t + y.n, 0)
                }
                change={(n) => {
                  x.n = n;
                  save();
                }}
              />
              {cash(v.price * x.n)}
              <button
                aria-label="Remove"
                onClick={() => {
                  cart.splice(j, 1);
                  save();
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          );
        })}
        <p>
          Subtotal {cash(sub)} · Delivery {cash(s.settings.shipping)}
        </p>
        {checkout && (
          <Form
            fields={["code"]}
            label="Apply coupon"
            send={async (b) => {
              discount(await api("coupon", b));
              apply(b.code);
              return "Coupon applied";
            }}
          />
        )}
        <h3>
          Total {cash(total)} {percent > 0 && "(" + percent + "% off)"}
        </h3>
        {checkout ? (
          <Form
            fields={["name", "phone", "address"]}
            label="Place order · Cash on delivery"
            send={async (b) => {
              let o = await api("checkout", { ...b, items: cart, total, code });
              finish(o);
              cart = [];
              save();
              await load();
            }}
          />
        ) : (
          <Button className="solid" to="checkout">
            Checkout
          </Button>
        )}
      </main>
    );
  }

  async function load() {
    let [data, items] = await Promise.all([
      api("state"),
      fetch("/catalog").then((r) => r.json()),
    ]);
    s = data;
    all = items;
    if (s.user === "admin") dash = await api("dashboard");
    cart = cart.filter((x) => find(x.id)?.variants[x.i]);

    refresh?.();
  }
  async function action(a, b) {
    await api(a, b);
    await load();
  }
  function Account({ page }) {
    let [o, set] = state(null);
    if (page === "track")
      return (
        <>
          <Form
            fields={["id", "phone"]}
            label="Track order"
            send={async (b) => {
              set(await api("track", b));
              return "Order found";
            }}
          />
          {o && <Order o={o} />}
        </>
      );
    if (page === "support")
      return (
        <Form
          fields={["email", "message"]}
          label="Send complaint"
          send={(b) =>
            api("support", b).then(() => "Your complaint has been recorded.")
          }
        />
      );
    if (s.user)
      return (
        <>
          <p>{s.user}</p>
          {s.user === "admin" && <Button to="admin">Open admin</Button>}
          <button className="outline" onClick={() => action("logout")}>
            Sign out
          </button>
          {s.orders.map((o) => (
            <Order key={o.id} o={o} />
          ))}
        </>
      );
    let reg = page === "register",
      admin = page === "admin";
    return (
      <>
        <Form
          fields={admin ? ["password"] : ["email", "password"]}
          label={reg ? "Create account" : "Sign in"}
          send={(b) => action(admin ? "admin" : reg ? "register" : "login", b)}
        />
        {!admin && (
          <Button to={reg ? "account" : "register"}>
            {reg ? "Sign in" : "Create account"}
          </Button>
        )}
      </>
    );
  }
  function Editor({ item, close }) {
    let [p, set] = state(item),
      edit = (k, v) => set({ ...p, [k]: v });
    return (
      <Form
        send={async () => {
          await action("product", p);
          close();
        }}
        label="Save product"
      >
        <button type="button" onClick={close}>
          ← Back to products
        </button>
        <label>
          Category
          <input
            required
            list="category-options"
            placeholder="Choose or type a new category"
            maxLength={50}
            value={p.category || ""}
            onChange={(e) => edit("category", e.target.value)}
          />
        </label>
        <datalist id="category-options">
          {categories([...all, ...dash.hidden]).map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {["title", "description"].map((k) => (
          <label key={k}>
            {k}
            <textarea
              required={k !== "description"}
              value={p[k]}
              onChange={(e) => edit(k, e.target.value)}
            />
          </label>
        ))}
        <label>
          Image URLs, one per line
          <textarea
            required
            value={p.images.join("\n")}
            onChange={(e) => {
              set({ ...p, rank: 999, images: e.target.value.split("\n") });
            }}
          />
        </label>
        {p.variants.map((v, i) => (
          <div className="row" key={i}>
            {["name", "price", "was", "stock", "image"].map((k) => (
              <label key={k}>
                {k === "image"
                  ? "Photo index (0 first)"
                  : k === "was"
                    ? "Original price"
                    : k}
                <input
                  required
                  type={k === "name" ? "text" : "number"}
                  value={v[k]}
                  onChange={(e) =>
                    edit(
                      "variants",
                      p.variants.map((x, j) =>
                        i === j
                          ? {
                              ...x,
                              [k]:
                                k === "name" ? e.target.value : +e.target.value,
                            }
                          : x,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            edit("variants", [
              ...p.variants,
              { name: "", price: 0, was: 0, stock: 0, image: 0 },
            ])
          }
        >
          + Add variant
        </button>
        <label>
          <input
            type="checkbox"
            checked={!!p.hidden}
            onChange={() => edit("hidden", !p.hidden)}
          />{" "}
          Archive product
        </label>
      </Form>
    );
  }
  function Admin() {
    let [tab, select] = state("Overview"),
      [q, type] = state(""),
      [item, edit] = state(null),
      [count, more] = state(30),
      [category, change] = state(""),
      products = [...all, ...dash.hidden].filter(
        (p) =>
          (!category || p.category === category) &&
          p.title.toLowerCase().includes(q.toLowerCase()),
      ),
      orders = dash.orders,
      typeName = { Orders: "order", Complaints: "support", Reviews: "review" }[
        tab
      ];
    return (
      <main>
        <h1>Store admin</h1>
        <div className="tabs">
          {[
            "Overview",
            "Products",
            "Orders",
            "Customers",
            "Complaints",
            "Reviews",
            "Newsletter",
            "Discounts",
            "Settings",
          ].map((t) => (
            <button
              key={t}
              className={t === tab ? "chosen" : ""}
              onClick={() => {
                select(t);
                change("");
                edit(null);
                type("");
              }}
            >
              {t}
            </button>
          ))}
          <button onClick={() => action("logout")}>Sign out</button>
        </div>
        {tab === "Overview" && (
          <>
            <div className="row">
              <h3>{all.length} active products</h3>
              <h3>{orders.length} orders</h3>
              <h3>
                {cash(
                  orders
                    .filter((o) => o.status === "Delivered")
                    .reduce((t, o) => t + o.total, 0),
                )}{" "}
                delivered
              </h3>
              <h3>
                {dash.support.filter((x) => x.status === "Open").length} open
                complaints
              </h3>
            </div>
            <h2>Recent orders</h2>
            {orders.slice(0, 5).map((o) => (
              <Order key={o.id} o={o} />
            ))}
          </>
        )}
        {tab === "Products" &&
          (item ? (
            <Editor
              item={item}
              close={() => {
                edit(null);
                change("");
                type("");
              }}
            />
          ) : (
            <>
              <CategoryFilter
                items={[...all, ...dash.hidden]}
                value={category}
                onChange={change}
              />
              <input
                value={q}
                placeholder="Search products"
                onChange={(e) => type(e.target.value)}
              />
              <button
                className="outline"
                onClick={() =>
                  edit({
                    title: "",
                    category,

                    description: "",
                    images: [],
                    variants: [
                      { name: "Default", stock: 1, price: 0, was: 0, image: 0 },
                    ],
                  })
                }
              >
                Add product
              </button>
              {products.slice(0, count).map((p) => (
                <div className="row" key={p.id}>
                  <img width="54" src={photo(p.images[0], 100)} />
                  {p.title} · {p.category} · {cash(p.variants[0].price)} ·{" "}
                  {p.hidden
                    ? "Archived"
                    : p.variants.reduce((n, v) => n + v.stock, 0) + " units"}
                  <button onClick={() => edit(p)}>Edit</button>
                </div>
              ))}
              {count < products.length && (
                <button onClick={() => more(count + 30)}>More</button>
              )}
            </>
          ))}
        {typeName &&
          (tab === "Orders"
            ? orders
            : tab === "Reviews"
              ? dash.reviews
              : dash.support
          ).map((o) => (
            <div key={o.id} className="box">
              {tab === "Orders" ? (
                <Order o={o} />
              ) : (
                <p>
                  {o.date} · {o.email} · {o.product} {o.rating} {o.message}
                </p>
              )}
              <select
                value={o.status}
                onChange={(e) =>
                  action("update", {
                    type: typeName,
                    id: o.id,
                    status: e.target.value,
                  })
                }
              >
                {(tab === "Orders"
                  ? [
                      "Pending",
                      "Confirmed",
                      "Shipped",
                      "Delivered",
                      "Cancelled",
                      "Returned",
                    ]
                  : tab === "Reviews"
                    ? ["Open", "Approved", "Rejected"]
                    : ["Open", "Resolved"]
                ).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          ))}
        {tab === "Customers" && dash.customers.map((x) => <p key={x}>{x}</p>)}
        {tab === "Newsletter" &&
          dash.newsletter.map((x) => <p key={x.email}>{x.email}</p>)}
        {["Settings", "Discounts"].includes(tab) && (
          <Form
            key={tab}
            send={(b) =>
              action(
                tab === "Settings" ? "settings" : "discount",
                tab === "Settings"
                  ? { ...b, shipping: +b.shipping }
                  : { ...b, percent: +b.percent },
              )
            }
            label="Save changes"
          >
            {Object.entries(tab === "Settings" ? s.settings : dash.coupon).map(
              ([k, v]) => (
                <label key={k}>
                  {k}
                  <textarea defaultValue={v} name={k} />
                </label>
              ),
            )}
          </Form>
        )}
      </main>
    );
  }
  const pages = {
    account: "My account",
    admin: "Admin login",
    register: "Create account",
    support: "Complaint",
    track: "Track order",
    story: "Our Story",
    returns: "Exchange & Return Policy",
    privacy: "Privacy Policy",
    terms: "Terms & Conditions",
    blog: "Blogs",
    faq: "FAQs",
  };
  function App() {
    let [, render] = state(0),
      [menu, toggle] = state(false),
      [page, key, choice] = route.split("/"),
      c = s.settings;
    refresh = () => render((x) => x + 1);
    useEffect(() => {
      function legacy() {
        if (location.hash.length > 1) {
          try {
            location.replace(href(decodeURIComponent(location.hash.slice(1))));
          } catch {}
        }
      }
      legacy();
      document.body.dataset.ready = "true";
      window.addEventListener("hashchange", legacy);
      try {
        cart = JSON.parse(localStorage.cart || "[]").filter(
          (x) => find(x.id)?.variants[x.i],
        );
        favorites = JSON.parse(localStorage.favorites || "[]");
      } catch {}
      refresh();
      api("state")
        .then(async (data) => {
          if (data.user === "admin") dash = await api("dashboard");
          s = data;
          refresh();
        })
        .catch(console.error);
      return () => window.removeEventListener("hashchange", legacy);
    }, []);
    return (
      <>
        <div className="announcement">
          <Button to="shop">{c.announcement}</Button>
          <div>
            <Button to="track">Track order</Button>
            <Button to="support">Complaint</Button>
          </div>
        </div>
        <header>
          <nav>
            <button
              aria-label="Shop menu"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
              <span>
                Shop <ChevronDown size={14} />
              </span>
            </button>
            <Button to="new">New Arrivals</Button>
            <Button to="sale">Sale</Button>
          </nav>
          <Button className="logo" to="">
            {c.logo === "/baggiez.jpg" && c.brand === "Baggiez" ? (
              <span className="brand" aria-label="Baggiez">
                <span>
                  <img src={c.logo} alt="B" />
                </span>
                aggiez
              </span>
            ) : c.logo ? (
              <img src={c.logo} alt={c.brand} />
            ) : (
              c.brand
            )}
          </Button>
          <nav>
            <Button aria-label="Account" to="account">
              <UserRound />
            </Button>
            <Button aria-label="Search" to="search">
              <Search />
            </Button>
            <Button aria-label="Cart" to="cart">
              <ShoppingBag />
              {cart.length > 0 && (
                <sup>{cart.reduce((a, x) => a + x.n, 0)}</sup>
              )}
            </Button>
          </nav>
        </header>
        {menu && (
          <aside onClick={() => toggle(false)}>
            <div>
              {[
                ["shop", "Shop all"],
                ["new", "New Arrivals"],
                ["sale", "Sale"],
                ...categories().map((name) => ["shop/" + name, name]),
                ["favorites", "Saved items"],
                ["account", "My account"],
                ["track", "Track order"],
                ["support", "Complaint"],
              ].map(([k, t]) => (
                <Button key={k} to={k}>
                  {t}
                </Button>
              ))}
            </div>
          </aside>
        )}
        <div key={route} className="content">
          {!page ? (
            <Home />
          ) : page === "admin" && s.user === "admin" ? (
            <Admin />
          ) : pages[page] ? (
            <main className="medium">
              <h1>{pages[page]}</h1>
              {c[page] ||
                (page === "faq" ? (
                  <>
                    <details>
                      <summary>How do I pay?</summary>Cash on delivery
                    </details>
                    <details>
                      <summary>How do I track my order?</summary>Use your order
                      ID and phone number on the Track order page.
                    </details>
                  </>
                ) : (
                  <Account page={page} />
                ))}
            </main>
          ) : page === "product" && find(key) ? (
            <Product p={find(key)} choice={choice} />
          ) : ["cart", "checkout"].includes(page) ? (
            <Cart checkout={page === "checkout"} />
          ) : (
            <Shop page={page} initial={key} />
          )}
        </div>
        <section className="benefits">
          <div>
            <Truck /> Nationwide delivery
          </div>
          <Button to="returns">
            <RefreshCcw /> Exchanges & returns
          </Button>
          <Button to="support">
            <Headphones /> Customer support
          </Button>
        </section>
        <footer>
          <div>
            <h3>{c.brand}</h3>
            {c.story}
          </div>
          <div>
            <h3>Customer care</h3>
            {Object.entries(pages)
              .filter(([k]) => !["register", "admin"].includes(k))
              .map(([k, t]) => (
                <Button key={k} to={k}>
                  {t}
                </Button>
              ))}
            <Button to="favorites">Saved items</Button>
          </div>
          <div>
            <h3>Newsletter</h3>
            <Form
              fields={["email"]}
              label="Subscribe"
              send={(b) => api("newsletter", b).then(() => "Subscribed")}
            />
          </div>
        </footer>
      </>
    );
  }
  function Slots({ count }) {
    return (
      <div className="grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="blank slot" />
        ))}
      </div>
    );
  }
  function Gallery({ p, i, select }) {
    const v = p.variants[i],
      originals = v.originals || [];
    const [view, setView] = state(-1);
    const dialog = React.useRef(null);
    const [zoom, setZoom] = state(false);
    const original = view >= 0 && (originals[view] || originals[0]);
    const url = original || p.images[v.image] || p.images[0];
    const label = p.title + " · " + v.name;
    const choices = originals.length
      ? [p.images[v.image], ...originals]
      : p.images;
    const [manual, setManual] = state(null);
    const src = manual || url;
    return (
      <div className="gallery">
        <button
          className="enlarge"
          aria-label="Enlarge photo"
          onClick={() => {
            setZoom(false);
            dialog.current.showModal();
          }}
        >
          <img
            className={"large " + (original ? "actual" : "")}
            src={photo(src, 1200)}
            alt={label}
          />
          <Plus />
        </button>
        <div className="thumbs">
          {choices.map((u, j) => (
            <button
              key={u + j}
              aria-pressed={src === u}
              onClick={() => {
                if (originals.length) {
                  setView(j - 1);
                  setManual(null);
                } else {
                  let index = p.variants.findIndex((x) => x.image === j);
                  if (index >= 0) select(index);
                  setManual(u);
                }
              }}
            >
              <img width="74" src={photo(u, 150)} alt="" />
              {originals.length
                ? j === 0
                  ? "Studio"
                  : j === 1
                    ? "Original"
                    : "View " + j
                : "Photo " + (j + 1)}
            </button>
          ))}
        </div>
        <dialog
          ref={dialog}
          className="viewer"
          aria-label={label}
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current.close();
          }}
        >
          <button
            className="closePhoto"
            aria-label="Close photo"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
          <div className="pan" key={String(zoom)}>
            <button
              aria-label={zoom ? "Zoom out" : "Zoom in"}
              className={zoom ? "magnified" : ""}
              onClick={() => setZoom(!zoom)}
            >
              <img className={original ? "actual" : ""} src={src} alt={label} />
            </button>
          </div>
        </dialog>
      </div>
    );
  }

  return App;
}
