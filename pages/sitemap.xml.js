import storage from "../lib/storage.cjs";
import catalog from "../catalog.cjs";
import { href, origin } from "../lib/paths";
export async function getServerSideProps({ res }) {
  const { products } = catalog(await storage(res));
  const items = Object.values(products).filter((p) => !p.hidden);
  const paths = [
    "",
    "shop",
    "new",
    "story",
    "faq",
    "returns",
    "privacy",
    "terms",
    "blog",
    ...new Set(items.map((p) => "shop/" + p.category)),
    ...items.map((p) => "product/" + p.id),
  ];
  res.setHeader("Content-Type", "application/xml");
  res.end(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths
        .map((p) => "<url><loc>" + origin + href(p) + "</loc></url>")
        .join("") +
      "</urlset>",
  );
  return { props: {} };
}
export default function Sitemap() {
  return null;
}
