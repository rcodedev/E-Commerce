# ShopStack — React Frontend for E-Commerce Spring Boot API

React + Vite frontend built to match every controller and DTO in [rcodedev/E-Commerce](https://github.com/rcodedev/E-Commerce).

## Modules & Routes

| Route | Role | Features |
| :--- | :--- | :--- |
| `/` | Public / All | Storefront catalog with search, category filter, price range (`lower`/`higher`), sorting, 1-indexed pagination, product detail modal & size selector |
| `/login` | Public | JWT sign-in (`POST /auth/login`), password visibility toggle, role-based redirect |
| `/register` | Public | Tabbed Customer & Merchant registration + 6-digit OTP verification & resend flow (Redis-backed, 5-min expiry) |
| `/profile` | Any authenticated | Account details (`GET /auth/me`) & password update (`PATCH /auth/password`) |
| `/cart` | `CUSTOMER` | Cart management (`GET`/`POST`/`DELETE /customers/cart`), delivery address, and Razorpay Checkout (`POST /customers/cart/buy` + `POST /customers/confirm-payment/{id}`) |
| `/orders` | `CUSTOMER` | Order history (`GET /customers/orders`) with order/payment IDs and status |
| `/merchant` | `MERCHANT` | Full product CRUD (`GET`/`POST`/`PUT`/`DELETE /merchants/products`), KPI summary, and one-click sample catalog import (`POST /merchants/add-extras`) |
| `/admin` | `ADMIN` | Platform summary KPIs, product approval (`PATCH /admin/products/approve/{id}`), and merchant/customer blocking & unblocking (`PATCH /admin/block/{id}` & `/unblock/{id}`) |

## Getting Started

1. **Start your Spring Boot backend** on `http://localhost:8080` (with MySQL and Redis running).
2. **Start the React dev server**:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173`.

## API Proxy & CORS Note

Your Spring Boot `SecurityConfig.java` does not currently configure CORS. During development, `vite.config.js` automatically proxies `/auth`, `/customers`, `/merchants`, and `/admin` to `http://localhost:8080` (override via `.env` using `VITE_API_PROXY_TARGET`).

If you deploy the built `dist/` bundle separately from the backend, set `VITE_API_BASE_URL=https://your-api.example.com` and enable CORS in `SecurityConfig.java` (e.g., `.cors(Customizer.withDefaults())` with a `CorsConfigurationSource` bean allowing your frontend origin).

## Backend Quirks Handled Automatically

- **404 on empty lists**: Spring Boot DAOs throw `NoSuchElementException` (404) when carts, products, merchants, or customers are empty — the UI renders clean empty states instead of error banners.
- **Product approval badge in Admin**: Because `ProductDto` does not include the `approved` boolean, the Admin Console cross-references `/admin/products` against public `/customers/products` to display accurate **Approved** vs **Pending** badges.
- **Razorpay JWT confirmation**: Instead of letting Razorpay redirect without an `Authorization` header, the frontend uses Checkout's `handler` callback to call `POST /customers/confirm-payment/{id}?razorpay_payment_id=...` with the Bearer JWT token.
- **Merchant `add-extras` casing**: Handles both `Message` (returned by `addProducts`) and `message`.
- **Expired JWT handling**: Detects `403 "Token Expired Login Again"` (and expired `exp` claim client-side), clears the session, and notifies the user.
