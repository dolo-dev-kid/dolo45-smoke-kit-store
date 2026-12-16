# Legendary Legacy Smoke Kit Store — Dolo45

Rolling trays, grinders, tobacco bottles and ashtrays — the full kit or individual pieces. 21+ only.

- Storefront: product grid, product detail, cart, order-request checkout (no online payment yet).
- Admin: `/admin` (PIN from `ADMIN_PIN` env var) — view orders, edit product names/prices/photo URLs.
- Storage: MongoDB (`dolo45_smoke_kit` database) when `MONGODB_URI` is set; in-memory seed fallback otherwise.
- Run: `npm install && npm start`
