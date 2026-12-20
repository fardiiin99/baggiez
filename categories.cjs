const groups = {
  "Shoulder Bags": ["arc", "sienna"],
  "Crossbody Bags": ["elara", "iris", "mini", "blush"],
  "Top Handle Bags": ["lumi", "mira", "pearl"],
  "Tote Bags": ["pippa"],
  "Barrel Bags": ["nora"],
  "Vanity Cases": ["remi", "vera", "case", "sky", "cherry"],
  Pouches: ["rio", "pouch"],
  Wallets: ["marlow"],
  Earrings: ["lyra"],
  Slides: ["sol"],
};
module.exports = Object.fromEntries(
  Object.entries(groups).flatMap(([name, ids]) => ids.map((id) => [id, name])),
);
