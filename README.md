# Baggiez

Next.js storefront and admin for [Baggiez](https://baggiez-alpha.vercel.app). Product pages are server rendered with canonical links, Open Graph previews and structured product data. Legacy hash links redirect in the browser.

## Development

Use Node 24 and npm. Run npm ci, then npm run dev. Open http://localhost:3000/shop or http://localhost:3000/admin. The first local request creates admin.key and store.db if missing. Keep both private. Local changes stay on this computer.

Run npm run build and then npm test with Chrome installed. The tests use a temporary database on port 3017. Run npm start to serve the build.

## Production

The existing Vercel project uses ADMIN_KEY and BLOB_READ_WRITE_TOKEN. Keep both server-side. Use the same private store for production redeployments. Use separate storage for any test deployment. A fresh store starts with the product defaults in collection.cjs, next.cjs and categories.cjs. Saved records override defaults. The API reads and conditionally writes store.json, including inventory, accounts, sessions and orders. This single-file design is intended for small catalogs and low write volume.

Update lib/paths.js and public/robots.txt if changing the canonical domain. The sitemap is at /sitemap.xml. Deploy from the linked project using vercel deploy --prod.

## Operations

Use /admin to edit product images, price and stock per color, categories, delivery fees, discount codes, branding and order status. Orders use cash on delivery. Confirm shoe sizes before dispatch. Handle returns, restocking and customer messages manually. Keep backups of private storage. Never commit credentials, databases or exports.
