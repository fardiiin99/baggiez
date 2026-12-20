const defaults = require("./categories.cjs");
module.exports = function catalog({ get, list }) {
  const products = Object.create(null);
  for (const p of require("./collection.cjs"))
    products[p.id] = structuredClone(p);
  for (let p of list("product")) products[p.id] = p;
  for (const p of Object.values(products))
    p.category ||= defaults[p.id] || "Other";
  let settings = get("settings") || {
    brand: "Baggiez",
    logo: "/baggiez.jpg",
    banner: "/main.webp",
    mobile: "/portrait.webp",
    announcement: "Welcome to Baggiez",
    secondaryBanner: "/second.webp",
    shipping: 80,
    story:
      "Explore our collection of everyday bags, travel essentials and accessories.",
    returns:
      "For an exchange or return, submit your order number and details through Complaint.",
    privacy:
      "Your contact and delivery information is stored to fulfill orders and resolve support requests.",
    terms: "Payment is due on delivery. Orders are subject to availability.",
    blog: "Travel light with a compact crossbody for essentials and a foldable tote for extras.",
  };
  return { products, settings };
};
