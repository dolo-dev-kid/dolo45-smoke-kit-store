// Trippe World — smoke kit store by Dolo45 (Legendary Legacy).
// Rolling trays, grinders, tobacco bottles, ashtrays — full kit or individual.
// Products + orders in MongoDB (dolo45_smoke_kit) when MONGODB_URI is set;
// in-memory seed fallback otherwise so the storefront always loads.
// Checkout is an order request (no payment processing yet).
// Admin at /admin, PIN from env ADMIN_PIN.
const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '';
const BLESSED_TOUCH_PIN = process.env.BLESSED_TOUCH_PIN || '';

const smallJson = express.json({ limit: '64kb' });
app.use((req, res, next) => (/\/photo$/.test(req.path) ? next() : smallJson(req, res, next)));
app.use(express.static(path.join(__dirname, 'public')));

// Catalog — real handmade product photos; prices and images editable in /admin.
const SEED = [
  { id: 'rolling-tray', name: 'Trippe World Rolling Tray', price: 25, tag: 'Tray', desc: 'Handmade resin rolling tray, poured and finished by hand — "I\'m a little high maintenance." Made to order in Pittsburgh; every piece is one of one.', image: '/img/photo/rolling-tray.jpg' },
  { id: 'grinder', name: 'Trippe World Grinder', price: 10, tag: 'Grinder', desc: 'Handmade resin grinder with real teeth and a glitter-leaf finish. Made to order in Pittsburgh; every piece is one of one.', image: '/img/photo/grinder.jpg' },
  { id: 'tobacco-bottle', name: 'Trippe World Tobacco Bottle', price: 10, tag: 'Storage', desc: 'Handmade resin hex jar to hold your tobacco and keep it fresh. Made to order in Pittsburgh; every piece is one of one.', image: '/img/photo/tobacco-bottle.jpg' },
  { id: 'ashtray', name: 'Trippe World Ashtray', price: 15, tag: 'Ashtray', desc: 'Handmade resin leaf ashtray with deep rests and a glitter finish. Made to order in Pittsburgh — colors vary, custom colors available; every piece is one of one.', image: '/img/photo/ashtray.jpg' },
  { id: 'll-dog-tank', name: 'Legendary Legacy Dog Tank', price: 25, tag: 'Legendary Legacy Dog Clothes', category: 'dog', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Legendary Legacy dog tank top. Sizes XS-3XL. Made to order — fulfilled by Gelato. Put your dog size in the order notes if unsure.', image: '/img/photo/ll-dog-clothes.jpg' },
  { id: 'll-dog-tshirt', name: 'Legendary Legacy Dog T-Shirt', price: 25, tag: 'Legendary Legacy Dog Clothes', category: 'dog', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Legendary Legacy dog t-shirt. Sizes XS-3XL. Made to order — fulfilled by Gelato.', image: '/img/photo/ll-dog-clothes.jpg' },
  { id: 'll-dog-hoodie', name: 'Legendary Legacy Dog Hoodie', price: 40, tag: 'Legendary Legacy Dog Clothes', category: 'dog', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Legendary Legacy dog hoodie — match your dog. Sizes XS-3XL. Made to order — fulfilled by Gelato.', image: '/img/photo/ll-dog-clothes.jpg' },
  { id: 'll-dog-fleece-hoodie', name: 'Legendary Legacy Dog Fleece Hoodie', price: 50, tag: 'Legendary Legacy Dog Clothes', category: 'dog', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Legendary Legacy fleece hooded sweatshirt for dogs. Sizes XS-3XL. Made to order — fulfilled by Gelato.', image: '/img/photo/ll-dog-clothes.jpg' },
  { id: 'll-dog-parka', name: 'Legendary Legacy Dog Parka', price: 60, tag: 'Legendary Legacy Dog Clothes', category: 'dog', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Legendary Legacy dog parka jacket for cold Pittsburgh days. Sizes XS-3XL. Made to order — fulfilled by Gelato.', image: '/img/photo/ll-dog-clothes.jpg' },
  { id: 'fso-low-top-shoes', name: 'FSO Low-Top Shoes', price: 80, tag: 'FSO Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'FSO low-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'fso-high-top-shoes', name: 'FSO High-Top Shoes', price: 100, tag: 'FSO Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'FSO high-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'rno-low-top-shoes', name: 'RNO Low-Top Shoes', price: 80, tag: 'RNO Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'RNO low-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'rno-high-top-shoes', name: 'RNO High-Top Shoes', price: 100, tag: 'RNO Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'RNO high-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'll-low-top-shoes', name: 'LL Low-Top Shoes', price: 80, tag: 'Legendary Legacy Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'LL low-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'll-high-top-shoes', name: 'LL High-Top Shoes', price: 100, tag: 'Legendary Legacy Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'LL high-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'trippe-low-top-shoes', name: 'Trippe Brand Low-Top Shoes', price: 80, tag: 'The Trippe Brand Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'Trippe Brand low-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'trippe-high-top-shoes', name: 'Trippe Brand High-Top Shoes', price: 100, tag: 'The Trippe Brand Shoes', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'Trippe Brand high-top shoes — Legendary Legacy family footwear, our brand only. US sizes 5-14. Order request through the cart.', image: '/img/photo/ll-shoes.jpg' },
  { id: 'fso-work-boots', name: 'FSO Work Boots', price: 125, tag: 'FSO Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'FSO rugged work-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'fso-classic-boots', name: 'FSO Classic Boots', price: 125, tag: 'FSO Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'FSO classic boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'fso-duck-boots', name: 'FSO Duck Boots', price: 125, tag: 'FSO Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'FSO waterproof duck-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'rno-work-boots', name: 'RNO Work Boots', price: 125, tag: 'RNO Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'RNO rugged work-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'rno-classic-boots', name: 'RNO Classic Boots', price: 125, tag: 'RNO Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'RNO classic boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'rno-duck-boots', name: 'RNO Duck Boots', price: 125, tag: 'RNO Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'RNO waterproof duck-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'll-work-boots', name: 'LL Work Boots', price: 125, tag: 'LL Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'LL rugged work-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'll-classic-boots', name: 'LL Classic Boots', price: 125, tag: 'LL Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'LL classic boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'll-duck-boots', name: 'LL Duck Boots', price: 125, tag: 'LL Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'LL waterproof duck-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'trippe-work-boots', name: 'Trippe Brand Work Boots', price: 125, tag: 'Trippe Brand Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'Trippe Brand rugged work-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'trippe-classic-boots', name: 'Trippe Brand Classic Boots', price: 125, tag: 'Trippe Brand Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'Trippe Brand classic boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'trippe-duck-boots', name: 'Trippe Brand Duck Boots', price: 125, tag: 'Trippe Brand Boots', category: 'shoes', sizes: ['5','6','7','8','9','10','11','12','13','14'], desc: 'Trippe Brand waterproof duck-boot style — Legendary Legacy family, our logos only. US sizes 5-14. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/rno-boots.jpg' },
  { id: 'rno-varsity-jacket', name: 'RNO Varsity Jacket', price: 161.42, customizeLastName: true, tag: 'R.N.O Varsity', category: 'varsity', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Navy Blue Body / Dark Gray Sleeves','Red/White'], desc: 'Varsity jacket in navy blue body / dark gray sleeves or red/white. Round RNO logo with EST. 2026 and Legendary Legacy logo. Customize it — put your last name above the RNO logo. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note.', image: '/img/photo/rno-varsity.jpg' },
  { id: 'nati-life-hoodie', name: 'Nati Life Hoodie — Black Sleeves', price: 40, tag: 'NATI LIFE', category: 'nati', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Black Sleeves'], desc: 'Nati Life hoodie with black sleeves, Nati Life logo top left breast, big logo on both the back of the hoodie and the back of the hood, helmet-style on the side of the hood, Legendary Legacy in fancy script on the pocket, and the Nati Life logo big on the back. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Fulfillment manual until created with our print partner.', image: '/img/photo/nati-life-hoodie.jpg' },
  { id: 'trippe-lick-me-ice-cream-hoodie', name: 'Trippe Brand "Lick Me Till Ice Cream" Hoodie', price: 98.72, tag: 'THE TRIPPE BRAND', category: 'trippe-lick', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Trippe Brand hoodie with the "Lick Me Till Ice Cream" design. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Fulfillment manual until created with our print partner.', image: '/img/photo/trippe-lick-me-ice-cream.jpg' },
  { id: 'trippe-lick-me-ice-cream-bomber', name: 'Trippe Brand "Lick Me Till Ice Cream" Bomber Jacket', price: 134.84, tag: 'THE TRIPPE BRAND', category: 'trippe-lick', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Trippe Brand bomber jacket with the "Lick Me Till Ice Cream" design. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Fulfillment manual until created with our print partner.', image: '/img/photo/trippe-lick-me-ice-cream.jpg' },
  { id: 'trippe-lick-me-ice-cream-varsity', name: 'Trippe Brand "Lick Me Till Ice Cream" Varsity Jacket', price: 161.42, tag: 'THE TRIPPE BRAND', category: 'trippe-lick', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'Trippe Brand varsity jacket with the "Lick Me Till Ice Cream" design. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Fulfillment manual until created with our print partner.', image: '/img/photo/trippe-lick-me-ice-cream.jpg' },
  { id: 'roots-revolutionary-hoodie', name: 'Legendary Legacy Roots Revolutionary Leaders Hoodie', price: 40, tag: 'LEGENDARY LEGACY', category: 'roots', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Black'], desc: 'Black Legendary Legacy hoodie honoring African American revolutionary, political leaders and activists — collage design front and back with MY ROOTS and the Legendary Legacy logo helmet-style on the hood. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Likeness rights to be confirmed before production. Fulfillment manual until created with our print partner.', image: '/img/photo/roots-revolutionary-hoodie.jpg' },
  { id: 'dont-sweat-small-shit-hoodie', name: 'Legendary Legacy Don\'t Sweat the Small Shit Hoodie', price: 40, tag: 'LEGENDARY LEGACY', category: 'roots', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Black'], desc: 'Black Legendary Legacy hoodie — Don\'t Sweat the Small Shit in white script, hoodie only. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Fulfillment manual until created with our print partner.', image: '/img/photo/dont-sweat-hoodie.jpg' },
  { id: 'side-mirrors-only-hoodie', name: 'Legendary Legacy Side Mirrors Only Hoodie', price: 40, tag: 'LEGENDARY LEGACY', category: 'roots', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Black'], desc: 'Black Legendary Legacy hoodie — SIDE MIRRORS ONLY, two yellowish cat eyes, No Looking Back! in bold fancy script on the front, mirror housing outer part on the sides of the hoodie (no glass), NO REAR VIEW MIRROR on the back. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Fulfillment manual until created with our print partner.', image: '/img/photo/side-mirrors-only-hoodie.jpg' },
  { id: 'trap-illustrated-hoodie', name: 'Trap Illustrated Hoodie', price: 40, tag: 'TRAP ILLUSTRATED', category: 'trap-illustrated', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Black'], desc: 'Black Trap Illustrated hoodie — magazine masthead front, Pittsburgh History The Real Story, gold crown, Education Not Promotion on the back. A Pittsburgh-born history brand telling the real story of the street era — education, not promotion. No drugs, no glorification: the rise, the cost, and the lesson. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Likeness rights to be confirmed before production. Fulfillment manual until created with our print partner.', image: '/img/photo/trap-illustrated-hoodie.jpg' },
  { id: 'rno-sod-memorial-hoodie', name: 'RNO Long Live Quinten Gooden RIP S.O.D Memorial Hoodie', price: 40, tag: 'R.N.O Memorial', category: 'rno-memorial', sizes: ['XS','S','M','L','XL','2XL','3XL'], colors: ['Black'], desc: 'RNO memorial hoodie honoring Quinten Gooden, RIP S.O.D — his photo on the front, RNO front side. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Family permission to be confirmed before production. Fulfillment manual until created with our print partner.', image: '/img/photo/rno-sod-memorial.jpg' },
  { id: 'rno-sod-memorial-varsity', name: 'RNO Long Live Quinten Gooden RIP S.O.D Memorial Varsity Jacket', price: 161.42, tag: 'R.N.O Memorial', category: 'rno-memorial', sizes: ['XS','S','M','L','XL','2XL','3XL'], desc: 'RNO memorial varsity jacket honoring Quinten Gooden, RIP S.O.D — his photo on the front, RNO front side. Sizes XS-3XL. ORDER REQUEST — do not pay until we confirm yours can be made. Send the request through the cart and wait for our confirmation before paying Chime/Venmo/OnePay with your order number in the note. Family permission to be confirmed before production. Fulfillment manual until created with our print partner.', image: '/img/photo/rno-sod-memorial.jpg' },
  { id: 'll-snapback', name: 'LL Snapback', price: 35, tag: 'Legendary Legacy Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'White', 'Gray', 'Gold'], desc: 'LL snapback — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'll-fitted', name: 'LL Fitted Hat', price: 40, tag: 'Legendary Legacy Hats', category: 'hats', sizes: ['7', '7 1/4', '7 3/8', '7 1/2', '7 5/8', '7 3/4', '8'], colors: ['Black', 'White', 'Gray', 'Gold'], desc: 'LL fitted hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'll-dad-hat', name: 'LL Dad Hat', price: 35, tag: 'Legendary Legacy Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'White', 'Gray', 'Gold'], desc: 'LL dad hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'rno-snapback', name: 'RNO Snapback', price: 35, tag: 'RNO Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'Red', 'White', 'Gray'], desc: 'RNO snapback — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'rno-fitted', name: 'RNO Fitted Hat', price: 40, tag: 'RNO Hats', category: 'hats', sizes: ['7', '7 1/4', '7 3/8', '7 1/2', '7 5/8', '7 3/4', '8'], colors: ['Black', 'Red', 'White', 'Gray'], desc: 'RNO fitted hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'rno-dad-hat', name: 'RNO Dad Hat', price: 35, tag: 'RNO Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'Red', 'White', 'Gray'], desc: 'RNO dad hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'fso-snapback', name: 'FSO Snapback', price: 35, tag: 'FSO Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'White', 'Gray', 'Red'], desc: 'FSO snapback — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'fso-fitted', name: 'FSO Fitted Hat', price: 40, tag: 'FSO Hats', category: 'hats', sizes: ['7', '7 1/4', '7 3/8', '7 1/2', '7 5/8', '7 3/4', '8'], colors: ['Black', 'White', 'Gray', 'Red'], desc: 'FSO fitted hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'fso-dad-hat', name: 'FSO Dad Hat', price: 35, tag: 'FSO Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'White', 'Gray', 'Red'], desc: 'FSO dad hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'trippe-snapback', name: 'Trippe Brand Snapback', price: 35, tag: 'Trippe Brand Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'Purple', 'Green', 'Rainbow'], desc: 'Trippe Brand snapback — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'trippe-fitted', name: 'Trippe Brand Fitted Hat', price: 40, tag: 'Trippe Brand Hats', category: 'hats', sizes: ['7', '7 1/4', '7 3/8', '7 1/2', '7 5/8', '7 3/4', '8'], colors: ['Black', 'Purple', 'Green', 'Rainbow'], desc: 'Trippe Brand fitted hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'trippe-dad-hat', name: 'Trippe Brand Dad Hat', price: 35, tag: 'Trippe Brand Hats', category: 'hats', sizes: ['One Size (adjustable)'], colors: ['Black', 'Purple', 'Green', 'Rainbow'], desc: 'Trippe Brand dad hat — our brand logo only. Pick size and color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/hats.jpg' },
  { id: 'll-skully', name: 'LL Winter Skully', price: 30, tag: 'Legendary Legacy Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'White', 'Gray', 'Gold'], desc: 'LL winter skully beanie — warm knit, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'll-pom-beanie', name: 'LL Pom Beanie', price: 35, tag: 'Legendary Legacy Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'White', 'Gray', 'Gold'], desc: 'LL winter pom beanie — warm knit with pom top, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'rno-skully', name: 'RNO Winter Skully', price: 30, tag: 'RNO Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'Red', 'White', 'Gray'], desc: 'RNO winter skully beanie — warm knit, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'rno-pom-beanie', name: 'RNO Pom Beanie', price: 35, tag: 'RNO Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'Red', 'White', 'Gray'], desc: 'RNO winter pom beanie — warm knit with pom top, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'fso-skully', name: 'FSO Winter Skully', price: 30, tag: 'FSO Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'White', 'Gray', 'Red'], desc: 'FSO winter skully beanie — warm knit, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'fso-pom-beanie', name: 'FSO Pom Beanie', price: 35, tag: 'FSO Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'White', 'Gray', 'Red'], desc: 'FSO winter pom beanie — warm knit with pom top, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'trippe-skully', name: 'Trippe Brand Winter Skully', price: 30, tag: 'Trippe Brand Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'Purple', 'Green', 'Rainbow'], desc: 'Trippe Brand winter skully beanie — warm knit, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'trippe-pom-beanie', name: 'Trippe Brand Pom Beanie', price: 35, tag: 'Trippe Brand Hats', category: 'hats', sizes: ['One Size (stretch)'], colors: ['Black', 'Purple', 'Green', 'Rainbow'], desc: 'Trippe Brand winter pom beanie — warm knit with pom top, our brand logo only. Pick your color. Order request through cart, pay Chime/Venmo/OnePay with order number in note. Fulfillment manual until created with print partner.', image: '/img/photo/skully.jpg' },
  { id: 'full-kit', name: 'The Full Trippe World Kit', price: 50, tag: 'Full Kit — Best Value', desc: 'The whole handmade resin kit: rolling tray, grinder, tobacco bottle and leaf ashtray together. Made to order in Pittsburgh. Save $10 vs buying separately.', image: '/img/photo/full-kit.jpg', bundle: true },
];

// Wesley's real product photos (base64 in photos-data.js — GitHub push is text-only).
const PHOTOS = require('./photos-data');
app.get('/img/photo/:name.jpg', (req, res) => {
  const b64 = PHOTOS[req.params.name];
  if (!b64) return res.status(404).end();
  res.set('Content-Type', 'image/jpeg').set('Cache-Control', 'public, max-age=86400')
    .send(Buffer.from(b64, 'base64'));
});

// --- storage: Mongo when configured, memory otherwise ---
let db = null;
async function getDb() {
  if (db) return db;
  if (!process.env.MONGODB_URI) return null;
  const { MongoClient } = require('mongodb');
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  db = client.db('dolo45_smoke_kit');
  return db;
}

let memProducts = SEED.map((p) => ({ ...p }));
let memOrders = [];

async function getProducts() {
  const d = await getDb().catch(() => null);
  if (!d) return memProducts.map(({ imageData, ...p }) => ({ inStock: true, ...p }));
  const col = d.collection('products');
  let docs = await col.find({}).toArray();
  if (!docs.length) {
    await col.insertMany(SEED.map((p) => ({ ...p })));
    docs = SEED;
  } else {
    const have = new Set(docs.map((p) => p.id));
    const missing = SEED.filter((p) => !have.has(p.id));
    if (missing.length) { await col.insertMany(missing.map((p) => ({ ...p }))); docs = docs.concat(missing); }
  }
  const order = Object.fromEntries(SEED.map((p, i) => [p.id, i]));
  const seedImage = Object.fromEntries(SEED.map((p) => [p.id, p.image]));
  const seedById = Object.fromEntries(SEED.map((p) => [p.id, p]));
  return docs.map(({ _id, imageData, ...p }) => {
    // Migrate the RNO varsity from its old Coming Soon / $0 Mongo doc to the priced red/white listing.
    const varsityFix = (p.id === 'trippe-lick-me-ice-cream-hoodie' || p.id === 'trippe-lick-me-ice-cream-bomber') ? { price: seedById[p.id].price, desc: seedById[p.id].desc } : (p.id === 'roots-revolutionary-hoodie') ? { desc: seedById[p.id].desc, image: seedById[p.id].image } : (p.id === 'nati-life-hoodie') ? { desc: seedById[p.id].desc } : (p.id === 'rno-varsity-jacket')
      ? { price: seedById[p.id].price, desc: seedById[p.id].desc, colors: seedById[p.id].colors, comingSoon: false } : {};
    return { inStock: true, ...p, ...varsityFix,
    // Replace old .svg placeholder images on existing Mongo docs with real merch photos.
    image: (p.image && p.image.endsWith('.svg') && seedImage[p.id]) ? seedImage[p.id] : p.image };
  })
    .sort((a, b) => (order[a.id] ?? 99) - (order[b.id] ?? 99));
}

async function saveProduct(id, fields) {
  const d = await getDb().catch(() => null);
  if (!d) {
    const p = memProducts.find((x) => x.id === id);
    if (!p) return null;
    Object.assign(p, fields);
    const { imageData, ...pub } = p;
    return pub;
  }
  await getProducts(); // ensure seeded
  await d.collection('products').updateOne({ id }, { $set: fields });
  return (await getProducts()).find((p) => p.id === id);
}

async function saveOrder(order) {
  setImmediate(()=>{ try{ const isBT=order.orderId.startsWith('BT-');
    if(!order.orderId.startsWith('IT-')) notify(isBT?'booking':'order',
      isBT?'📅 Blessed Touch booking':'🛒 New order',
      `${order.name} (${order.email})\n${order.items.map(i=>i.qty+'x '+i.name).join(', ')}\nTotal $${order.total} Ref ${order.orderId}\n${order.notes||''}`);
  }catch(e){} });
  const d = await getDb().catch(() => null);
  if (!d) { memOrders.unshift(order); return order; }
  await d.collection('orders').insertOne({ ...order });
  return order;
}

async function getOrders() {
  const d = await getDb().catch(() => null);
  if (!d) return memOrders;
  return d.collection('orders').find({}).sort({ createdAt: -1 }).limit(200).toArray()
    .then((docs) => docs.map(({ _id, ...o }) => o));
}

async function addProduct(product) {
  const d = await getDb().catch(() => null);
  if (!d) { memProducts.push(product); return product; }
  await getProducts();
  await d.collection('products').insertOne({ ...product });
  return product;
}

async function deleteProduct(id) {
  const d = await getDb().catch(() => null);
  if (!d) {
    const i = memProducts.findIndex((x) => x.id === id);
    if (i < 0) return false;
    memProducts.splice(i, 1); return true;
  }
  const r = await d.collection('products').deleteOne({ id });
  return r.deletedCount > 0;
}

async function setOrderStatus(orderId, status) {
  const d = await getDb().catch(() => null);
  if (!d) {
    const o = memOrders.find((x) => x.orderId === orderId);
    if (!o) return null;
    o.status = status; return o;
  }
  const r = await d.collection('orders').updateOne({ orderId }, { $set: { status } });
  if (!r.matchedCount) return null;
  return (await getOrders()).find((o) => o.orderId === orderId);
}

async function deleteOrder(orderId) {
  const d = await getDb().catch(() => null);
  if (!d) {
    const i = memOrders.findIndex((x) => x.orderId === orderId);
    if (i < 0) return false;
    memOrders.splice(i, 1); return true;
  }
  const r = await d.collection('orders').deleteOne({ orderId });
  return r.deletedCount > 0;
}

async function getProductPhoto(id) {
  const d = await getDb().catch(() => null);
  if (!d) return memProducts.find((x) => x.id === id)?.imageData || null;
  const doc = await d.collection('products').findOne({ id }, { projection: { imageData: 1 } });
  return doc?.imageData || null;
}

// Uploaded product photos (base64 JPEG stored on the product doc).
app.get('/img/product/:id.jpg', async (req, res) => {
  const b64 = await getProductPhoto(req.params.id).catch(() => null);
  if (!b64) return res.status(404).end();
  res.set('Content-Type', 'image/jpeg').set('Cache-Control', 'public, max-age=3600')
    .send(Buffer.from(b64, 'base64'));
});

// --- payment links (editable in admin; Chime tag + crypto links Wesley adds) ---
const DEFAULT_PAYMENT_LINKS = [
  { label: 'Pay with Chime', value: '$NHOLIFE' },
  { label: 'Pay with Venmo', value: 'https://venmo.com/u/Wesley-Robinson-110' },
  { label: 'Pay with OnePay', value: '@thetrippebrand' },
];
let memPaymentLinks = DEFAULT_PAYMENT_LINKS.map((l) => ({ ...l }));

async function getPaymentLinks() {
  const d = await getDb().catch(() => null);
  if (!d) return memPaymentLinks;
  const doc = await d.collection('settings').findOne({ _id: 'paymentLinks' });
  if (!doc || !Array.isArray(doc.links)) {
    await d.collection('settings').updateOne(
      { _id: 'paymentLinks' }, { $set: { links: DEFAULT_PAYMENT_LINKS } }, { upsert: true });
    return DEFAULT_PAYMENT_LINKS;
  }
  const links=doc.links; for(const d of DEFAULT_PAYMENT_LINKS) if(!links.some(l=>l.label===d.label)) links.push(d); return links;
}

async function savePaymentLinks(links) {
  const d = await getDb().catch(() => null);
  if (!d) { memPaymentLinks = links; return links; }
  await d.collection('settings').updateOne(
    { _id: 'paymentLinks' }, { $set: { links } }, { upsert: true });
  return links;
}

app.get('/api/payment-links', async (req, res) => {
  try { res.json({ links: await getPaymentLinks() }); }
  catch (e) { res.json({ links: DEFAULT_PAYMENT_LINKS }); }
});

// --- admin auth ---
const sessions = new Set();
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!ADMIN_PIN || !sessions.has(token)) return res.status(401).json({ error: 'unauthorized' });
  next();
}

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PIN) return res.status(503).json({ error: 'ADMIN_PIN not set on server' });
  if (String(req.body.pin || '') !== ADMIN_PIN) return res.status(401).json({ error: 'wrong PIN' });
  const token = crypto.randomBytes(24).toString('hex');
  sessions.add(token);
  res.json({ token });
});

app.get('/api/products', async (req, res) => {
  try { res.json({ products: await getProducts(), storage: process.env.MONGODB_URI ? 'mongo' : 'memory' }); }
  catch (e) { res.status(500).json({ error: 'could not load products' }); }
});

app.post('/api/orders', async (req, res) => {
  const { name, email, phone, address, notes, items } = req.body || {};
  if (!name || !email || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'name, email and at least one item are required' });
  }
  const products = await getProducts();
  const lines = [];
  let total = 0;
  for (const it of items) {
    const p = products.find((x) => x.id === it.id);
    const qty = Math.max(1, Math.min(99, parseInt(it.qty, 10) || 1));
    if (!p) return res.status(400).json({ error: `unknown product: ${it.id}` });
    if (p.inStock === false) return res.status(400).json({ error: `${p.name} is out of stock` });
    const size = p.sizes && p.sizes.includes(it.size) ? it.size : (p.sizes ? (p.sizes.includes('M') ? 'M' : p.sizes[0]) : undefined);
    const color = p.colors && p.colors.includes(it.color) ? it.color : (p.colors ? p.colors[0] : undefined);
    const customLastName = p.customizeLastName ? String(it.customLastName || '').trim().replace(/[^A-Za-z' -]/g, '').slice(0, 24) : undefined;
    lines.push({ id: p.id, name: (size ? p.name + ' (Size ' + size + ')' : p.name) + (color ? ' — Color: ' + color : '') + (customLastName ? ' — Last name above logo: ' + customLastName : ''), size, color, customLastName, price: p.price, qty, lineTotal: p.price * qty });
    total += p.price * qty;
  }
  const order = {
    orderId: 'LL-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    name: String(name).slice(0, 120), email: String(email).slice(0, 160),
    phone: String(phone || '').slice(0, 40), address: String(address || '').slice(0, 300),
    notes: String(notes || '').slice(0, 500),
    items: lines, total, status: 'new', createdAt: new Date().toISOString(),
  };
  try { await saveOrder(order); } catch (e) { return res.status(500).json({ error: 'could not save order' }); }
  res.json({ ok: true, orderId: order.orderId, total });
});

app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  res.json({ orders: await getOrders() });
});

app.put('/api/admin/payment-links', requireAdmin, async (req, res) => {
  if (!Array.isArray(req.body.links)) return res.status(400).json({ error: 'links list required' });
  const links = req.body.links.slice(0, 20)
    .map((l) => ({
      label: String(l.label || '').trim().slice(0, 60),
      value: String(l.value || '').trim().slice(0, 300),
    }))
    .filter((l) => l.label && l.value);
  res.json({ links: await savePaymentLinks(links) });
});

app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  const [orders, products] = await Promise.all([getOrders(), getProducts()]);
  const norm = (o) => (o.status === 'order-request' || !o.status ? 'new' : o.status);
  res.json({
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => norm(o) === 'new').length,
    revenue: Math.round(orders.filter((o) => norm(o) !== 'cancelled')
      .reduce((s, o) => s + (Number(o.total) || 0), 0) * 100) / 100,
    productCount: products.length,
    storage: process.env.MONGODB_URI ? 'mongo' : 'memory',
  });
});

app.put('/api/admin/orders/:orderId/status', requireAdmin, async (req, res) => {
  const status = String(req.body.status || '');
  if (!['new', 'confirmed', 'fulfilled', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'invalid status' });
  }
  const order = await setOrderStatus(req.params.orderId, status);
  if(order&&(status==='confirmed'||status==='fulfilled')) notify('payment','💰 Order '+status,`${order.name} $${order.total} Ref ${order.orderId}`);
  if (!order) return res.status(404).json({ error: 'order not found' });
  res.json({ order });
});

app.delete('/api/admin/orders/:orderId', requireAdmin, async (req, res) => {
  if (!(await deleteOrder(req.params.orderId))) return res.status(404).json({ error: 'order not found' });
  res.json({ ok: true });
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 120);
  if (typeof req.body.tag === 'string') fields.tag = req.body.tag.slice(0, 40);
  if (typeof req.body.inStock === 'boolean') fields.inStock = req.body.inStock;
  const price = Number(req.body.price);
  if (!name || !Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: 'name and a valid price are required' });
  }
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'product';
  const existing = await getProducts();
  let id = base, n = 2;
  while (existing.some((p) => p.id === id)) id = `${base}-${n++}`;
  const product = {
    id, name, price: Math.round(price * 100) / 100,
    tag: String(req.body.tag || 'New').slice(0, 40),
    desc: String(req.body.desc || '').slice(0, 500),
    image: '/img/photo/full-kit.jpg', inStock: true,
  };
  await addProduct(product);
  res.json({ product });
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  if (!(await deleteProduct(req.params.id))) return res.status(404).json({ error: 'product not found' });
  res.json({ ok: true });
});

// Photo upload: JSON { dataUrl } -> resize/compress server-side -> base64 in Mongo.
app.post('/api/admin/products/:id/photo', requireAdmin,
  express.json({ limit: '12mb' }), async (req, res) => {
    try {
      const m = /^data:image\/[a-z+.-]+;base64,(.+)$/i.exec(String(req.body.dataUrl || ''));
      if (!m) return res.status(400).json({ error: 'send an image file' });
      const Jimp = require('jimp');
      const img = await Jimp.read(Buffer.from(m[1], 'base64'));
      if (img.bitmap.width > 1000 || img.bitmap.height > 1000) img.scaleToFit(1000, 1000);
      img.quality(82);
      const jpeg = await img.getBufferAsync(Jimp.MIME_JPEG);
      const image = `/img/product/${req.params.id}.jpg?v=${Date.now()}`;
      const updated = await saveProduct(req.params.id, { imageData: jpeg.toString('base64'), image });
      if (!updated) return res.status(404).json({ error: 'product not found' });
      res.json({ ok: true, image, bytes: jpeg.length });
    } catch (e) {
      res.status(400).json({ error: 'could not process that image — try a JPG or PNG photo' });
    }
  });

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const fields = {};
  if (typeof req.body.name === 'string' && req.body.name.trim()) fields.name = req.body.name.trim().slice(0, 120);
  if (typeof req.body.desc === 'string') fields.desc = req.body.desc.slice(0, 500);
  if (typeof req.body.image === 'string' && req.body.image.trim()) fields.image = req.body.image.trim().slice(0, 500);
  if (typeof req.body.tag === 'string') fields.tag = req.body.tag.slice(0, 40);
  if (typeof req.body.inStock === 'boolean') fields.inStock = req.body.inStock;
  const price = Number(req.body.price);
  if (Number.isFinite(price) && price >= 0) fields.price = Math.round(price * 100) / 100;
  const updated = await saveProduct(req.params.id, fields);
  if (!updated) return res.status(404).json({ error: 'product not found' });
  res.json({ product: updated });
});



// --- notifications: log + webhook + SMS (Twilio) when env set ---
// Env: ALERT_PHONE (Wesley, never hardcoded/displayed), TWILIO_ACCOUNT_SID,
// TWILIO_AUTH_TOKEN, TWILIO_FROM, optional ALERT_WEBHOOK_URL.
let memNotifications=[];
async function notify(type,title,detail){
  const n={type,title,detail:String(detail||'').slice(0,600),createdAt:new Date().toISOString(),sms:'not-configured'};
  try{ const d=await getDb().catch(()=>null);
    if(process.env.ALERT_WEBHOOK_URL){ await fetch(process.env.ALERT_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(n)}).catch(()=>{}); n.sms='webhook'; }
    const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:tok,TWILIO_FROM:from,ALERT_PHONE:to}=process.env;
    if(sid&&tok&&from&&to){
      const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,{method:'POST',
        headers:{Authorization:'Basic '+Buffer.from(sid+':'+tok).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({From:from,To:to,Body:`${title}\n${n.detail}`.slice(0,320)})});
      n.sms=r.ok?'sent':'failed';
    }
    if(d) await d.collection('notifications').insertOne({...n}); else memNotifications.unshift(n);
  }catch(e){ console.log('notify',type,title); }
  return n;
}
app.get('/api/admin/notifications',requireAdmin,async(req,res)=>{
  const d=await getDb().catch(()=>null);
  if(!d) return res.json({notifications:memNotifications.slice(0,100)});
  const docs=await d.collection('notifications').find({}).sort({createdAt:-1}).limit(100).toArray();
  res.json({notifications:docs.map(({_id,...n})=>n)});});
app.post('/api/visit',(req,res)=>{ const page=String(req.body.page||'/').slice(0,120);
  const ref=String(req.body.referrer||'direct').slice(0,200);
  notify('visit','👀 Visitor online',`Page: ${page}\nFrom: ${ref}`); res.json({ok:true}); });
app.post('/api/it-quote',async(req,res)=>{ const {name,email,service,notes}=req.body||{};
  if(!name||!email) return res.status(400).json({error:'name and email required'});
  const order={orderId:'IT-'+crypto.randomBytes(3).toString('hex').toUpperCase(),name:String(name).slice(0,120),
    email:String(email).slice(0,160),phone:'',address:'',notes:('IT QUOTE '+(service||'')+' '+String(notes||'')).slice(0,500),
    items:[{id:'it-quote',name:'IT Quote: '+String(service||'General').slice(0,80),price:0,qty:1,lineTotal:0}],total:0,status:'new',createdAt:new Date().toISOString()};
  await saveOrder(order); notify('it-quote','🛠 IT quote request',`${order.name} (${order.email})\n${order.notes}\nRef ${order.orderId}`);
  res.json({ok:true,orderId:order.orderId}); });

// --- Blessed Touch Detailing (Polo admin; Wesley admin PIN also works) ---
const DEFAULT_BT = {
  name: 'Blessed Touch Detail L.L.C', address: '20 Curtin Ave, Pittsburgh, PA',
  listingUrl: 'https://meta.ai?place_id=851662517677705', reviewUrl: '',
  hours: 'Monday: 10:00 AM – 8:30 PM\nTuesday: 10:00 AM – 8:30 PM\nWednesday: 10:00 AM – 9:30 PM\nThursday: 10:00 AM – 8:30 PM\nFriday: 9:00 AM – 8:30 PM\nSaturday: 11:30 AM – 7:00 PM',
  photos: [],
  packages: [
    { id:'car-wash', name:'Regular Car Wash', price:100, desc:'Car wash package.' },
    { id:'car-full', name:'Car Full In-and-Out', price:175, desc:'Full inside-and-out package for cars.' },
    { id:'suv-wash', name:'SUV Regular Wash', price:150, desc:'Regular wash for SUVs.' },
    { id:'suv-full', name:'SUV Full In-and-Out', price:250, desc:'Full inside-and-out package for SUVs.' },
  ]};
let memBT = JSON.parse(JSON.stringify(DEFAULT_BT));
async function getBT(){ const d=await getDb().catch(()=>null); if(!d) return memBT;
  const doc=await d.collection('settings').findOne({_id:'blessedTouch'});
  if(!doc||!doc.data){ await d.collection('settings').updateOne({_id:'blessedTouch'},{$set:{data:DEFAULT_BT}},{upsert:true}); return DEFAULT_BT; }
  return {...DEFAULT_BT,...doc.data}; }
async function saveBT(data){ const d=await getDb().catch(()=>null); if(!d){memBT=data;return data;}
  await d.collection('settings').updateOne({_id:'blessedTouch'},{$set:{data}},{upsert:true}); return data; }
const poloSessions=new Set();
function requirePolo(req,res,next){ const t=(req.headers.authorization||'').replace('Bearer ','');
  if(!poloSessions.has(t)&&!sessions.has(t)) return res.status(401).json({error:'unauthorized'}); next(); }
app.get('/api/blessed-touch', async(req,res)=>{ try{res.json(await getBT());}catch(e){res.json(DEFAULT_BT);} });
const pinHash=pin=>crypto.createHash('sha256').update('bt:'+pin).digest('hex');
let memPinHash='';
async function poloPinOk(pin){ const d=await getDb().catch(()=>null);
  let stored=memPinHash;
  if(d){ const doc=await d.collection('settings').findOne({_id:'blessedTouchPin'}); stored=doc?.hash||''; }
  if(stored) return pinHash(pin)===stored;
  return pin===(BLESSED_TOUCH_PIN||'0000'); }
app.post('/api/blessed-touch/admin/login',async(req,res)=>{ const pin=String(req.body.pin||'');
  if(!(await poloPinOk(pin))&&(!ADMIN_PIN||pin!==ADMIN_PIN))
    return res.status(401).json({error:'wrong PIN'});
  const token=crypto.randomBytes(24).toString('hex'); poloSessions.add(token); res.json({token}); });
app.post('/api/blessed-touch/admin/pin',requirePolo,async(req,res)=>{
  const pin=String(req.body.pin||''); if(!/^\d{4,8}$/.test(pin)) return res.status(400).json({error:'PIN must be 4-8 digits'});
  memPinHash=pinHash(pin); const d=await getDb().catch(()=>null);
  if(d) await d.collection('settings').updateOne({_id:'blessedTouchPin'},{$set:{hash:memPinHash}},{upsert:true});
  res.json({ok:true}); });
app.put('/api/blessed-touch/admin', requirePolo, async(req,res)=>{
  const b=req.body||{}; const cur=await getBT();
  const cleanUrl=u=>{u=String(u||'').trim().slice(0,500); return /^https?:\/\//i.test(u)?u:'';};
  const data={...cur,
    address:String(b.address??cur.address).slice(0,200),
    hours:String(b.hours??cur.hours).slice(0,1000),
    reviewUrl:cleanUrl(b.reviewUrl??cur.reviewUrl),
    listingUrl:cleanUrl(b.listingUrl??cur.listingUrl),
    photos:Array.isArray(b.photos)?b.photos.map(cleanUrl).filter(Boolean).slice(0,24):cur.photos,
    packages:Array.isArray(b.packages)&&b.packages.length?b.packages.slice(0,20).map((x,i)=>({
      id:String(x.id||('pkg-'+(i+1))).replace(/[^a-z0-9-]/gi,'-').slice(0,40),
      name:String(x.name||'Package').slice(0,100),
      price:Math.max(0,Math.round((Number(x.price)||0)*100)/100),
      desc:String(x.desc||'').slice(0,300)})).filter(x=>x.name):cur.packages};
  res.json(await saveBT(data)); });
app.get('/blessed-touch/admin',(req,res)=>res.sendFile(path.join(__dirname,'public','blessed-touch-admin.html')));

app.post('/api/bookings', async (req, res) => {
  const { name, email, phone, address, notes, package: pkg } = req.body || {};
  const bt = await getBT().catch(()=>DEFAULT_BT);
  const found = bt.packages.find(x=>x.id===pkg);
  if (!name || !email || !found) return res.status(400).json({ error: 'name, email and package are required' });
  const pname = 'Blessed Touch - ' + found.name, price = found.price;
  const order = { orderId: 'BT-' + crypto.randomBytes(3).toString('hex').toUpperCase(), name: String(name).slice(0,120), email: String(email).slice(0,160), phone: String(phone||'').slice(0,40), address: String(address||'').slice(0,300), notes: ('BOOKING REQUEST ' + String(notes||'')).slice(0,500), items: [{ id: pkg, name: pname, price, qty: 1, lineTotal: price }], total: price, status: 'new', createdAt: new Date().toISOString() };
  try { await saveOrder(order); } catch(e){ return res.status(500).json({ error: 'could not save booking' }); }
  res.json({ ok: true, orderId: order.orderId, total: price });
});
app.get('/blessed-touch', (req, res) => res.sendFile(path.join(__dirname, 'public', 'blessed-touch.html')));
app.get('/health', (req, res) => res.json({ ok: true, service: 'dolo45-smoke-kit-store' }));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

app.listen(PORT, () => console.log(`smoke-kit-store listening on ${PORT}`));
