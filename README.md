# Trippe World — Smoke Kit Store by Dolo45

Rolling trays, grinders, tobacco bottles and ashtrays — the full kit or individual pieces. 21+ only.

- Storefront: product grid, product detail, cart, order-request checkout (no online payment yet).
- Admin: `/admin` (PIN from `ADMIN_PIN` env var) — view orders, edit product names/prices/photo URLs.
- Storage: MongoDB (`dolo45_smoke_kit` database) when `MONGODB_URI` is set; in-memory seed fallback otherwise.
- Run: `npm install && npm start`

## Blessed Touch Detailing (Polo)
- Page: `/blessed-touch` — packages/rates, hours, photos, Google review link, booking requests (saved as orders, `BT-` reference).
- Polo admin: `/blessed-touch/admin` — PIN from `BLESSED_TOUCH_PIN` env var (Wesley: your main `ADMIN_PIN` also works there, so you can fix anything). Edit rates/packages, add/change photo URLs, hours, address, Google review link and listing link.
- Data: MongoDB `settings` doc `blessedTouch` in `dolo45_smoke_kit` (in-memory fallback without `MONGODB_URI`). API: `GET /api/blessed-touch`, `POST /api/blessed-touch/admin/login`, `PUT /api/blessed-touch/admin`.
- Google review link set in Polo admin shows on the Blessed Touch page and the hub Blessed Touch section.
