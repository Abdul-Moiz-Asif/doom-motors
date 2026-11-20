# DOOM MOTORS — Master Technical Specification (SehgalMotors.pk Clone)

## 1. Brand & Design System

- **Brand Name:** DOOM MOTORS (`DOOMMOTORS.PK`)
- **Contact:** `Sales@doommotors.pk`, Helpline `03111-222357`
- **Palette:**
  - Primary Yellow: `#FFB800` (`doom-yellow`)
  - Primary Black: `#111111` (`doom-black`)
  - Accent Lime/Green Banner Gradient: `from-[#A8D92A] to-[#58B318]`
  - WhatsApp Green: `#25D366`
  - Surface White: `#FFFFFF`, Muted Gray: `#F5F5F5`, Danger Red: `#DC2626`
- **Typography:** Bold condensed headings (`Inter` / `Montserrat` sans-serif), clean tabular numerals for PKR prices (`Rs. 15,000`).
- **Fixed Layout Elements (Exact SehgalMotors.pk Parity):**
  1. Top slim black bar: `Need Help? Call 03111-222357` + dismiss button.
  2. Sticky `#FFB800` header: Left hamburger drawer button, Center `DOOMMOTORS.PK` pill logo (white bold text with yellow `.PK` inside black circle), Right search icon + cart bag icon with live item count badge.
  3. Slide-out Left Mega-Menu Drawer with Search input + 13 categories:
     `SALE 🔥`, `LED & Lighting`, `EXTERIOR`, `INTERIOR`, `CAR CARE`, `MODIFICATIONS`, `GADGETS`, `PAINT PROTECTION FILMS`, `PERFORMANCE`, `UTILITIES`, `WHEEL`, `PERFUME & FRAGRANCES`, `KEYCHAINS & POUCH`.
  4. Mobile Sticky Bottom Navigation (5 items): `Home`, `Category`, raised circular black/metallic `SALE` button in center, `Cart` (with badge), `Account`.
  5. Floating bottom-right support launcher (placeholder button in Phase 1; replaced/paired with Chatwoot widget in Phase 2).
  6. Footer: Contact block + blue `Products on Demand` CTA button, two-column links (`Store Locator`, `PPF Prices`, `Car Make Model Variant`, `Track Shipment`, `Blogs`, `FAQ & Help Center`, `Cancellation Policy`, `Refunds & Exchanges`, `Corporate Orders`), and `4.7 ★ Customers rate us 4.7/5 based on 20,458 reviews` trust bar.

## 2. MongoDB Mongoose Schemas (`server/models/`)

### `User.js`

- `name`: String (required)
- `email`: String (required, unique, lowercase)
- `password`: String (required, bcrypt hashed)
- `phone`: String (required, e.g., `03001234567`)
- `role`: String, enum `['customer', 'admin']`, default `'customer'`
- `address`: `{ street, city, postalCode }`
- `garage`: `[{ make: String, model: String, year: Number }]` (User's saved cars)
- `wishlist`: `[{ type: ObjectId, ref: 'Product' }]`
- `timestamps: true`

### `Product.js`

- `title`: String (required)
- `slug`: String (required, unique)
- `sku`: String (required, unique)
- `category`: String (required — must match one of the 13 menu categories)
- `subCategory`: String (e.g., `Backlights & Backlamps`, `LED Headlights`, `5D Floor Mats`)
- `price`: Number (required, PKR)
- `compareAtPrice`: Number (optional, for SALE strikethrough)
- `onSale`: Boolean (default false)
- `stock`: Number (default 10)
- `images`: `[{ url: String, publicId: String }]` (Cloudinary)
- `description`: String (required)
- `specs`: `[{ label: String, value: String }]`
- `compatibleCars`: `[{ make: String, model: String, yearFrom: Number, yearTo: Number }]`
- `isUniversal`: Boolean (default false)
- `featured`: Boolean (default false)
- `rating`: Number (default 4.7)
- `timestamps: true`

### `Order.js`

- `orderNumber`: String (unique, auto-generated e.g. `DM-2026-0001`)
- `user`: ObjectId ref `User` (optional for guest checkout)
- `customer`: `{ name, email, phone, address, city }` (required)
- `items`: `[{ product: ObjectId ref 'Product', title, price, quantity, image }]`
- `subtotal`: Number
- `shippingFee`: Number (default 250, free over Rs. 5,000)
- `totalAmount`: Number
- `paymentMethod`: String, enum `['COD', 'Card_Simulated']`, default `'COD'`
- `status`: String, enum `['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled']`, default `'Pending'`
- `invoiceUrl`: String (Cloudinary PDF URL)
- `invoicePublicId`: String
- `emailSent`: Boolean (default false)
- `timestamps: true`

### `Branch.js`

- `name`: String (e.g., `Lahore Accessories Store`, `Multan PPF & Detailing Studio`)
- `city`: String (e.g., `Lahore`, `Rawalpindi`, `Faisalabad`, `Multan`, `Sialkot`)
- `type`: String, enum `['Accessories', 'PPF & Detailing']`
- `address`: String
- `hours`: String (default `'Open 10:00 AM – 9:00 PM, all week'`)
- `phones`: `[String]` (2 direct line numbers)
- `whatsapp`: String
- `mapUrl`: String
- `image`: String
- `timestamps: true`

### `PPFPackage.js`

- `vehicleTier`: String (e.g., `Hatchback (Alto / Cultus / Swift)`, `Sedan (Civic / Corolla / City)`, `SUV / Crossover (Sportage / Fortuner / Revo)`)
- `filmType`: String (e.g., `Clear Gloss TPU`, `Matte Stealth TPU`, `Coloured PPF`)
- `warrantyYears`: Number (e.g., 5, 7, 10)
- `price`: Number (PKR, starting from 130000)
- `features`: `[String]`
- `timestamps: true`

### `DemandRequest.js`

- `customerName`: String (required)
- `phone`: String (required)
- `email`: String
- `carMake`: String (required)
- `carModel`: String (required)
- `carYear`: String
- `productNeeded`: String (required)
- `status`: String, enum `['Open', 'Sourced', 'Closed']`, default `'Open'`
- `timestamps: true`

## 3. REST API Contract (`/api/...`, Port 5000)

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/garage`, `DELETE /api/auth/garage/:id`, `POST /api/auth/wishlist/:productId`
- **Products:** `GET /api/products` (query params: `search`, `category`, `subCategory`, `make`, `model`, `year`, `minPrice`, `maxPrice`, `onSale`, `featured`, `sort`, `page`, `limit`), `GET /api/products/car-options` (returns distinct makes/models for fitment dropdowns), `GET /api/products/:slug`, `POST /api/products` (admin + multipart images), `PUT /api/products/:id` (admin), `DELETE /api/products/:id` (admin)
- **Orders:** `POST /api/orders` (creates order → generates PDF → uploads to Cloudinary → emails via Brevo → non-blocking POST to `N8N_ORDER_WEBHOOK_URL` if set), `GET /api/orders/my` (auth), `GET /api/orders/track/:orderNumber` (public), `GET /api/orders` (admin), `PATCH /api/orders/:id/status` (admin), `POST /api/orders/:id/resend-invoice` (admin)
- **Branches & PPF:** `GET /api/branches`, `POST /api/branches` (admin), `DELETE /api/branches/:id` (admin), `GET /api/ppf`, `POST /api/ppf` (admin)
- **Demand Requests:** `POST /api/demand` (public), `GET /api/demand` (admin), `PATCH /api/demand/:id` (admin)
- **Admin Stats & Users:** `GET /api/admin/stats` (admin), `GET /api/admin/users` (admin)
- **Health/Test:** `GET /api/health`, `POST /api/test/email` (admin or dev-only Brevo verification)

## 4. Frontend Routes (`client/`, Port 5173)

- **Public:** `/`, `/category/:categoryName`, `/products`, `/product/:slug`, `/ppf`, `/stores`, `/track`, `/cart`, `/checkout`, `/login`, `/register`
- **User Panel (Protected):** `/account` (tabs: Profile, My Garage, My Orders + Invoice PDF downloads, Wishlist)
- **Admin Panel (Admin Role Only):** `/admin` (tabs: Overview & AI Insights, Products CRUD, Orders & Invoices, Branches & PPF, Products on Demand, Users)
