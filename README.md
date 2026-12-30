# TechFusion Tools — React + Express + MongoDB

This project keeps the existing React storefront and connects its catalogue and admin panel to a MongoDB-backed Express API.

## 1. Requirements
- Node.js 20.19+ (or a current Node.js LTS release)
- MongoDB Atlas account or a local MongoDB server
- npm

## 2. Configure MongoDB and the admin account
1. Create a MongoDB database named `techfusion_tools` (the database name in the connection string can be changed).
2. In the `server` folder, copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to your MongoDB connection string.
4. Set `JWT_SECRET` to a long random secret (at least 32 characters).
5. Set `ADMIN_USERNAME` and a unique `ADMIN_PASSWORD` (at least 12 characters).
6. Keep `.env` private. Never commit it or share it publicly.

Example PowerShell command from the project root:
```powershell
Copy-Item server/.env.example server/.env
```
Then edit `server/.env` with your real values. Do not use the example password in production.

## 3. Install dependencies
Open a terminal in the project root:
```bash
npm install
```
Open a second terminal in the server folder:
```bash
cd server
npm install
```

## 4. Start the application (two terminals)
Terminal 1 — backend:
```bash
cd server
npm run dev
```
The API runs at `http://localhost:5000`.

Terminal 2 — React frontend:
```bash
npm run dev
```
Open `http://localhost:5173`.

Admin panel: `http://localhost:5173/admin.html`
Use the username and password configured in `server/.env`.

## 5. First database startup
When the database is empty, the backend imports the products from `public/products.json` once. It also creates the configured admin account if it does not already exist. Later restarts do not overwrite your database catalogue.

## 6. Admin features
- JWT-protected admin login (8-hour token)
- Add products with image uploads (JPG, PNG, WEBP, GIF; max 5 MB)
- Edit product details and optionally replace the image
- Delete products
- Product list and catalogue/custom product counts
- Public storefront and product detail pages read from the API

## 7. API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API health |
| POST | `/api/auth/login` | Public, rate-limited | Admin login |
| GET | `/api/auth/me` | Admin | Validate current token |
| GET | `/api/products` | Public | List products |
| GET | `/api/products/:id` | Public | Get one product |
| POST | `/api/products` | Admin | Create product (multipart form, image field named `image`) |
| PUT | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |

## 8. Project structure
```text
TechFusion-Tools-React/
├── public/
│   ├── admin.html
│   ├── admin.css
│   ├── admin.js
│   ├── products.json             # one-time MongoDB seed source + fallback
│   └── assets/                   # existing website and product images
├── src/
│   ├── components/               # existing React website sections
│   ├── App.jsx
│   └── main.jsx
├── server/
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/Admin.js
│   ├── models/Product.js
│   ├── routes/authRoutes.js
│   ├── routes/productRoutes.js
│   ├── uploads/                  # uploaded product images
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
├── package.json
└── vite.config.js
```

## 9. Production notes
- Use HTTPS and set `CLIENT_ORIGIN` to the exact deployed frontend origin(s).
- Store `MONGODB_URI`, `JWT_SECRET`, and admin credentials in your hosting provider's secret/environment settings.
- Use persistent storage for `server/uploads` or move uploads to an object-storage service before deploying to ephemeral hosting.
- The frontend Vite proxy is for local development. In production, configure your reverse proxy/hosting so `/api` and `/uploads` reach the Express server, or set up a same-origin API gateway.
- The initial admin account is created from environment settings only when that username does not already exist. Changing `ADMIN_PASSWORD` later does not reset an existing account's password.
