import Head from "next/head";
import { useMemo } from "react";
import storage from "../lib/storage.cjs";
import catalog from "../catalog.cjs";
import createStore from "../app.jsx";
import { href, origin } from "../lib/paths";
const names = {
  shop: "Shop",
  new: "New Arrivals",
  sale: "Sale",
  search: "Search",
  favorites: "Saved items",
  cart: "Cart",
  checkout: "Checkout",
  account: "My account",
  admin: "Store admin",
  register: "Register",
  support: "Contact us",
  track: "Track order",
  story: "Our story",
  returns: "Returns",
  privacy: "Privacy",
  terms: "Terms",
  blog: "Blog",
  faq: "FAQs",
};
export async function getServerSideProps({ params, res }) {
  const parts = params.path || [],
    [page, key, color] = parts;
  if (page === "product" && key)
    return {
      redirect: { destination: href(parts.join("/")), permanent: true },
    };
  if (
    (page && page !== "products" && !Object.hasOwn(names, page)) ||
    parts.length > (page === "products" ? 3 : page === "shop" ? 2 : 1)
  )
    return { notFound: true };
  const { products, settings } = catalog(await storage(res));
  const items = Object.values(products).filter((p) => !p.hidden);
  if (
    page === "products" &&
    (!products[key] ||
      products[key].hidden ||
      (color !== undefined && !products[key].variants[+color]))
  )
    return { notFound: true };
  if (page === "shop" && key && !items.some((p) => p.category === key))
    return { notFound: true };
  if (page === "products") parts[0] = "product";
  res.setHeader("Cache-Control", "private, no-store");
  return { props: { items, settings, route: parts.join("/") } };
}
export default function Page(props) {
  const { route, items, settings: c } = props;
  const Store = useMemo(() => createStore(props), [props]);
  const [page, key, choice] = route.split("/");
  const p = page === "product" ? items.find((x) => x.id === key) : null;
  const title = page
    ? (p?.title || key || names[page]) + " | " + c.brand
    : c.brand;
  const url = origin + href(p ? "product/" + key : route);
  const description = p?.description || c[page] || c.story;
  const image = new URL(
    p?.images[p.variants[+choice]?.image] ||
      p?.images[0] ||
      c.banner ||
      c.logo ||
      "/baggiez.jpg",
    origin,
  ).href;
  const schema = p && {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    image,
    description,
    category: p.category,
    offers: p.variants.map((v, i) => ({
      "@type": "Offer",
      url: url + "/" + i,
      name: v.name,
      price: v.price,
      priceCurrency: "BDT",
      availability:
        "https://schema.org/" + (v.stock ? "InStock" : "OutOfStock"),
    })),
  };
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <link rel="icon" href="/baggiez.jpg" />
        {[
          "account",
          "checkout",
          "admin",
          "cart",
          "register",
          "track",
          "favorites",
          "search",
          "support",
        ].includes(page) && <meta name="robots" content="noindex,nofollow" />}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={image} />
        <meta property="og:url" content={url} />
        <meta property="og:type" content={p ? "product" : "website"} />
        <meta name="twitter:card" content="summary_large_image" />
        {schema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
            }}
          />
        )}
      </Head>
      <Store />
    </>
  );
}
