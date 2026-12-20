const collection = [
  [
    "case",
    "Bordeaux Vanity Case",
    "Burgundy",
    "A deep burgundy case with a curved top handle and two contrasting gold-tone zip pulls.",
  ],
  [
    "mini",
    "Olive Quilted Mini",
    "Olive",
    "Diamond quilting and a fine chain strap give this olive mini its distinctive shape.",
  ],
  [
    "arc",
    "Aria Shoulder Bag",
    "Caramel",
    "A slim baguette silhouette with a curved shoulder strap and a small turn clasp.",
  ],
  [
    "pearl",
    "Pearl Envelope Mini",
    "Ivory",
    "An ivory envelope flap framed by a rounded handle and a fine chain.",
  ],
  [
    "sky",
    "Skye Vanity Case",
    "Ice blue",
    "A soft blue box silhouette with rounded corners and a matching carry handle.",
  ],
  [
    "blush",
    "Rose Chain Mini",
    "Blush",
    "Soft pink quilting with a gold-tone chain and a squared flap.",
  ],
  [
    "pouch",
    "Riviera Zip Pouch",
    "Cream",
    "A cream pouch with a curved zip, navy stripe and red piping.",
  ],
  [
    "cherry",
    "Cherry Vanity Case",
    "Cherry red",
    "A bright red zip-around case with a low handle and gold-tone hardware.",
  ],
];
module.exports = collection.map(([id, title, name, description]) => ({
  id,
  title,
  description,
  images: ["/" + id + ".webp"],
  variants: [{ name, stock: 5, price: 1000, was: 0, image: 0 }],
}));
const arrivals = [
  [
    "lumi",
    "Lumi Ruched Mini",
    "Soft folds run from the rounded base to the padded handle. A curved zip follows the opening, with a long matching pull for easy access.",
    [
      [17, "Blush pink"],
      [16, "Ivory"],
      [18, "Cherry red"],
      [19, "Camel"],
      [20, "Mist blue"],
      [21, "Espresso"],
    ],
  ],
  [
    "mira",
    "Mira Top Handle Mini",
    "A compact trapeze shape with a single curved handle. Two slim tabs meet at the turn lock, and the fine stitching follows the edges of the flap.",
    [
      [9, "Butter yellow"],
      [10, "Pale lilac"],
      [11, "Rose pink"],
      [12, "Powder blue"],
      [13, "Black"],
      [15, "Cream"],
    ],
  ],
  [
    "sienna",
    "Sienna Longline Shoulder Bag",
    "Two slender handles sit above a wide flap with a polished clasp. The low, elongated shape and trailing side ties give this shoulder bag its distinctive profile.",
    [
      [3, "Burgundy"],
      [4, "Pearl white"],
      [5, "Black"],
    ],
  ],
  [
    "marlow",
    "Marlow Tab Wallet",
    "A slim rectangular wallet with a tonal pattern and a rounded tab. Contrast stitching frames the smooth tab, finished with a small gold-tone accent.",
    [
      [1, "Tan and chestnut"],
      [2, "Espresso and black"],
    ],
  ],
  [
    "lyra",
    "Lyra Pavé Studs",
    "A pair of silver-tone studs with two interlocking curves. Rows of small clear stones catch the light along the edges.",
    [[8, "Silver tone", 6, 7]],
  ],
];
module.exports = arrivals
  .map(([id, title, description, options]) => ({
    id,
    title,
    description,
    images: options.map(([n]) => "/drop/" + n + ".webp"),
    variants: options.map(([n, name, ...extra], image) => ({
      name,
      image,
      price: 1000,
      stock: 5,
      was: 0,
      originals: [n, ...extra].map((k) => "/drop/original-" + k + ".webp"),
    })),
  }))
  .concat(module.exports);
module.exports = require("./next.cjs").concat(module.exports);
