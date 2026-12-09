# APP.md: Restaurant Ordering System with MoMo Checkout

**Demo brand:** Mama Esi's Kitchen, Osu, Accra (fictional)
**Built by:** KD Studios
**Stack:** React (frontend), Django and Django REST Framework (backend API), PostgreSQL (database)
**Purpose:** A live, polished demo that lets restaurant owners see and use an online ordering system. It is a portfolio and sales asset first, and a reusable template for real clients second.
**Target build time:** 14 days (see Section 15)

---

## 1. Problem and pitch

Many Accra food businesses take orders through Instagram DMs, WhatsApp, and phone calls. Orders get lost, items get mixed up, payment is chased afterwards, and the owner has no record of daily sales.

**What this app does:** customers browse the menu on their phone, build a cart, choose delivery or pickup, and pay upfront with mobile money or card. The owner sees every order arrive on a dashboard within seconds and moves it through its stages.

**One-line pitch:** "Customers order and pay upfront, and you see every order on one screen."

## 2. Goals and non-goals

**Goals**
- A customer can go from opening the site to a paid order in under two minutes on a mid-range phone.
- The owner sees a new order on the dashboard within a few seconds, without refreshing.
- The demo looks and feels like a real product: fast, clean, mobile-first, no broken states.
- Anyone can try it: public demo URL plus a demo admin login.

**Non-goals for the MVP**
- Multi-restaurant (multi-tenant) support
- Rider tracking or live maps
- Loyalty points, coupons, and promotions
- Native mobile apps (build a responsive web app; optionally make it an installable PWA later)
- Real payouts or real money (the demo uses Paystack test mode)

## 3. Users and roles

| Role | Description | Access |
|---|---|---|
| Customer | Orders food, no account required for the MVP (guest checkout with name and phone) | Public pages, own order status page via a secure link |
| Owner/Admin | Runs the restaurant | Admin dashboard (authenticated, Django staff user) |
| Staff (optional, later) | Kitchen or front-desk | Order board only |

## 4. User stories

**Customer**
- As a customer, I can browse the menu by category and see photos, prices (GHS), and descriptions.
- As a customer, I can add items to a cart, change quantities, add a note (e.g. "no pepper"), and see the total.
- As a customer, I can choose delivery or pickup, and enter my name, phone number, and delivery address.
- As a customer, I can pay with mobile money or card.
- As a customer, I can see my order status update (received, preparing, ready, out for delivery, completed) without logging in.

**Owner**
- As an owner, I can log in and see new orders appear live, with a sound or visual alert.
- As an owner, I can change an order's status with one tap.
- As an owner, I can add, edit, hide, and mark menu items as sold out.
- As an owner, I can see today's orders, total sales, and top-selling items.
- As an owner, I can open an order on WhatsApp to message the customer.

## 5. Feature scope

**MVP (must be done for the demo)**
1. Public menu with categories
2. Cart (persisted in local storage)
3. Checkout: delivery or pickup, customer details, Paystack payment (test mode)
4. Order confirmation and status tracking page
5. Admin login (JWT)
6. Live orders board with status buttons (auto-refreshing)
7. Menu management (CRUD, sold-out toggle, image upload)
8. Daily sales summary
9. "Message on WhatsApp" button on each order (click-to-chat link)

**Nice to have (only if time allows)**
- Real push updates with Django Channels (WebSockets) instead of polling
- Order-ready sound alert in the admin
- Delivery fee by zone
- Printable kitchen ticket view
- PWA install prompt
- Opening hours and "closed now" banner

## 6. Tech stack

You can swap any of these for tools you are faster in. Speed of finishing matters more than the stack.

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | React 18 with TypeScript, built with Vite | Fast dev server and builds, simple static deploy |
| Routing | React Router | Public and admin route trees |
| Server state | TanStack Query | Caching, loading and error states, and `refetchInterval` for the live orders board |
| Styling | Tailwind CSS | Fast, consistent, mobile-first |
| Forms and validation | React Hook Form and Zod | Reliable client-side validation |
| Cart state | React Context plus local storage | Keeps it simple |
| Backend | Django 5 and Django REST Framework (DRF) | Batteries-included, strong ORM, admin panel as a free back-office |
| Auth | `djangorestframework-simplejwt` | JWT login for the React admin |
| Database | PostgreSQL 16 | Reliable, great with Django, enums and constraints |
| Payments | Paystack | Supports mobile money and card in Ghana |
| Image storage | Cloudinary (via `django-cloudinary-storage`) or S3 with `django-storages` | Free hosts often have ephemeral disks, so do not store uploads locally |
| Config | `django-environ`, `dj-database-url`, `django-cors-headers`, `whitenoise`, `gunicorn` | Standard production setup |
| Testing | `pytest-django` (backend), Vitest and React Testing Library (frontend) | Fast feedback |
| Backend hosting | Render or Railway (web service plus managed PostgreSQL) | Simple deploy from GitHub |
| Frontend hosting | Vercel or Netlify | Free tier, instant deploys, preview URLs |
| Local dev | Docker Compose (Django plus Postgres) is optional but recommended | Same database locally and in production |

## 7. System architecture

```
Customer browser (React SPA on Vercel)
        │  HTTPS, JSON
        ▼
Django + DRF API (Render)  ──────►  PostgreSQL
   ├─ /api/menu/                     (managed database)
   ├─ /api/orders/
   ├─ /api/paystack/webhook/
   └─ /api/admin/*   (JWT-protected)
        ▲
Paystack ──(webhook: charge.success)──┘
```

Key principle: **the server decides the price.** The client sends item IDs and quantities; Django looks up prices and computes the total. Never trust a total sent from the browser.

## 8. Data model (Django)

Create apps such as `menu`, `orders`, and `core`. Store money as integers in **pesewas** (100 pesewas = GH₵1) to avoid floating-point errors.

```python
# menu/models.py
from django.db import models

class Category(models.Model):
    name = models.CharField(max_length=80)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "categories"

class MenuItem(models.Model):
    category = models.ForeignKey(Category, null=True, on_delete=models.SET_NULL, related_name="items")
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    price_pesewas = models.PositiveIntegerField()
    image = models.ImageField(upload_to="menu/", blank=True)   # stored on Cloudinary/S3
    is_available = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
```

```python
# orders/models.py
import secrets
from django.db import models

def new_token():
    return secrets.token_urlsafe(16)          # unguessable link for the customer

class Order(models.Model):
    class OrderType(models.TextChoices):
        DELIVERY = "delivery"
        PICKUP = "pickup"

    class Status(models.TextChoices):
        PENDING_PAYMENT = "pending_payment"
        RECEIVED = "received"
        PREPARING = "preparing"
        READY = "ready"
        OUT_FOR_DELIVERY = "out_for_delivery"
        COMPLETED = "completed"
        CANCELLED = "cancelled"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid"
        PAID = "paid"
        FAILED = "failed"

    public_token = models.CharField(max_length=40, unique=True, default=new_token, editable=False)
    customer_name = models.CharField(max_length=120)
    customer_phone = models.CharField(max_length=20)
    order_type = models.CharField(max_length=10, choices=OrderType.choices)
    delivery_address = models.TextField(blank=True)
    delivery_fee_pesewas = models.PositiveIntegerField(default=0)
    subtotal_pesewas = models.PositiveIntegerField()
    total_pesewas = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING_PAYMENT)
    payment_status = models.CharField(max_length=10, choices=PaymentStatus.choices, default=PaymentStatus.UNPAID)
    paystack_reference = models.CharField(max_length=80, unique=True, null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "-created_at"])]
    # Use the primary key as the friendly order number, e.g. "#1042".

class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    menu_item = models.ForeignKey("menu.MenuItem", null=True, on_delete=models.SET_NULL)
    name_snapshot = models.CharField(max_length=120)        # old orders stay correct if the menu changes
    unit_price_pesewas = models.PositiveIntegerField()
    quantity = models.PositiveIntegerField()
    note = models.CharField(max_length=200, blank=True)
```

```python
# core/models.py  (single-row settings for the demo; or use django-solo)
class RestaurantSettings(models.Model):
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20, blank=True)
    whatsapp_number = models.CharField(max_length=20, blank=True)
    delivery_fee_pesewas = models.PositiveIntegerField(default=0)
    is_open = models.BooleanField(default=True)
```

**Access control (replaces database-level row security)**
- Public, read-only: `GET /api/menu/` returns only available items.
- Public, limited: `POST /api/orders/` creates an order; `GET /api/orders/<token>/` returns only the safe fields for that one order.
- Everything under `/api/admin/` uses DRF `IsAdminUser` with JWT authentication.
- Use separate serializers for public and admin views so the public one never exposes phone numbers of other customers, internal IDs, or payment references.

## 9. Order and payment flow

1. Customer fills checkout and taps **Pay**.
2. React calls `POST /api/orders/` with `{ items: [{id, qty, note}], type, name, phone, address }`.
3. The DRF serializer validates input, loads real prices from the database, calculates totals, and creates the order as `pending_payment` inside `transaction.atomic()`, with a generated `paystack_reference` and `public_token`.
4. Django calls Paystack **Initialize Transaction** (using `requests` or `httpx`) with the amount in pesewas, currency GHS, the customer email (use a placeholder like `phone@orders.mamaesis.demo` if you do not collect email), the reference, a callback URL, and the allowed channels (mobile money and card). It returns the `authorization_url` to React.
5. React redirects to Paystack (or opens the Paystack popup).
6. Paystack sends a `charge.success` event to `POST /api/paystack/webhook/`.
7. The webhook view **verifies the signature**: compute HMAC SHA-512 of the raw `request.body` using your secret key and compare with the `x-paystack-signature` header using `hmac.compare_digest`. Then (optionally) call Paystack's verify endpoint, check the amount equals `total_pesewas`, and inside `transaction.atomic()` use `select_for_update()` on the order, and if it is not already paid, set `payment_status = paid` and `status = received`. This makes the handler idempotent, so a repeated webhook does nothing harmful. The webhook view must be CSRF-exempt and unauthenticated (it is protected by the signature).
8. The customer lands on `/order/<token>`, which polls `GET /api/orders/<token>/` every few seconds for status.
9. The admin board polls `GET /api/admin/orders/?active=true` every 3 to 5 seconds using TanStack Query's `refetchInterval`, and plays a sound when a new order ID appears. (Optional upgrade: Django Channels with Redis to push new orders over a WebSocket.)

**Important:** never mark an order paid from the browser redirect alone. Only the verified webhook (or a server-side verify call) can do that.

Check Paystack's current documentation for the exact request fields, supported mobile money providers in Ghana, and test-mode credentials, since these can change.

## 10. Pages and routes

**React (public)**
- `/` home with hero, featured items, opening hours
- `/menu` full menu by category
- `/cart`
- `/checkout`
- `/order/:token` status tracking
- `/about` and `/contact` (short)

**React (admin, protected by a route guard that checks the JWT)**
- `/admin/login`
- `/admin/orders` live orders board (columns: New, Preparing, Ready, Out for delivery, Done)
- `/admin/orders/:id` order detail with WhatsApp button
- `/admin/menu` menu list with availability toggles
- `/admin/menu/new` and `/admin/menu/:id` item form with image upload
- `/admin/sales` today and last 7 days summary
- `/admin/settings` restaurant details, delivery fee, open or closed

**Django API**

| Method and path | Purpose | Access |
|---|---|---|
| `GET /api/menu/` | Categories with available items | Public |
| `GET /api/settings/` | Name, open or closed, delivery fee, WhatsApp number | Public |
| `POST /api/orders/` | Create order and initialize payment | Public (throttled) |
| `GET /api/orders/<token>/` | Order status, limited fields | Public (by token) |
| `POST /api/paystack/webhook/` | Verify and confirm payment | Signature only |
| `POST /api/auth/token/` and `/api/auth/token/refresh/` | Admin login (SimpleJWT) | Public |
| `GET /api/admin/orders/` | List and filter orders | Admin |
| `PATCH /api/admin/orders/<id>/` | Update order status | Admin |
| `GET/POST/PATCH/DELETE /api/admin/menu-items/` | Menu management | Admin |
| `GET /api/admin/sales/summary/` | Today's totals and top items | Admin |

Django's built-in admin (`/django-admin/`) is a free fallback back-office for you while building, but do not rely on it for the demo, since the React dashboard is what prospects should see.

## 11. UI and UX guidelines

- **Mobile-first.** Design at 375px width first, then scale up.
- Large tap targets (at least 44px), sticky "View cart" bar at the bottom of the menu.
- Fast: compress images (WebP, sized sensibly), lazy-load images, code-split the admin routes with `React.lazy`, and aim for a Lighthouse performance score above 90.
- Show prices clearly as `GH₵ 45.00` (convert pesewas to cedis in one shared formatting helper).
- Handle every state: empty cart, sold-out item, payment failed, payment pending, order not found, loading skeletons.
- One accent colour taken from the brand, plenty of white space, readable font size (16px minimum for body).
- Admin board should be usable on a tablet or phone propped in a kitchen: big buttons, high contrast, optional alert sound.
- Use realistic content: real-looking dish names (jollof with chicken, waakye, banku and tilapia, kelewele), cedi prices, and good food photos you have the right to use (free stock sites are fine).
- Because this is a client-side rendered app, set page titles and meta tags with `react-helmet-async`. Mention to real clients that SEO-heavy sites may need server rendering.

## 12. Folder structure

Use one repository with two folders.

```
restaurant-ordering/
├─ backend/
│  ├─ config/                  (settings split: base.py, dev.py, prod.py; urls.py; wsgi.py)
│  ├─ menu/                    (models, serializers, views, urls, tests)
│  ├─ orders/                  (models, serializers, views, services/pricing.py, services/paystack.py, tests)
│  ├─ core/                    (settings model, permissions, throttles)
│  ├─ manage.py
│  ├─ requirements.txt         (or pyproject.toml)
│  ├─ Dockerfile
│  └─ .env.example
├─ frontend/
│  ├─ src/
│  │  ├─ api/                  (axios or fetch client, typed endpoints)
│  │  ├─ components/
│  │  ├─ context/              (CartContext, AuthContext)
│  │  ├─ pages/public/         (Home, Menu, Cart, Checkout, OrderStatus)
│  │  ├─ pages/admin/          (Login, Orders, OrderDetail, Menu, Sales, Settings)
│  │  ├─ routes/               (router, ProtectedRoute)
│  │  └─ lib/                  (formatMoney.ts, validators.ts)
│  ├─ index.html
│  ├─ vite.config.ts
│  ├─ package.json
│  └─ .env.example
├─ docker-compose.yml          (Django plus Postgres for local dev)
├─ APP.md
└─ README.md
```

## 13. Environment variables

**Backend (`backend/.env`)**
```
DJANGO_SECRET_KEY=
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=
DATABASE_URL=postgres://user:password@host:5432/dbname
CORS_ALLOWED_ORIGINS=https://your-frontend-domain
CSRF_TRUSTED_ORIGINS=https://your-frontend-domain
PAYSTACK_SECRET_KEY=              # test key for the demo
FRONTEND_URL=https://your-frontend-domain
CLOUDINARY_URL=                   # or S3 credentials
```

**Frontend (`frontend/.env`)**
```
VITE_API_BASE_URL=https://your-backend-domain/api
VITE_PAYSTACK_PUBLIC_KEY=
```

Anything prefixed `VITE_` is visible in the browser, so never put secrets there. Never commit `.env` files; add them to `.gitignore` from day one.

## 14. Security and quality checklist

- [ ] Prices and totals calculated on the server only
- [ ] Paystack webhook signature verified with `compare_digest`; handler is idempotent (`select_for_update`)
- [ ] Amount from Paystack compared with the stored order total
- [ ] Public serializers expose only safe fields; admin endpoints require `IsAdminUser`
- [ ] Secret keys only in backend environment variables; `DEBUG=False` in production
- [ ] DRF throttling on `POST /api/orders/` (anonymous rate limit) to prevent abuse
- [ ] CORS limited to the frontend domain; `ALLOWED_HOSTS` and `CSRF_TRUSTED_ORIGINS` set
- [ ] Input validated by DRF serializers (phone format, quantity limits, available items only)
- [ ] Order tracking link uses an unguessable token, not a sequential ID
- [ ] HTTPS enforced (`SECURE_SSL_REDIRECT`, secure cookies) in production
- [ ] Short-lived JWT access tokens with refresh; admin route guard on the frontend and permission checks on the backend
- [ ] Error pages and empty states designed
- [ ] Accessible colour contrast and labelled form fields

## 15. SDLC plan (14 days)

This follows a lightweight Agile approach: short iterations, a working increment at the end of each, and a demo-ready checklist before launch.

### Phase 1: Planning and requirements (Day 1)
- Finalise this document and the MVP scope.
- Choose the demo brand, colours, and logo; collect menu content and photos.
- Create the repo, project board (To Do / Doing / Done), and Git branching rules (`main` deployable, feature branches).
- **Exit criteria:** scope agreed, content collected, repo and board ready.

### Phase 2: Design (Days 2 to 3)
- Wireframe then high-fidelity mock-ups in Figma: menu, cart, checkout, order status, admin board.
- Define the design tokens (colours, type scale, spacing) and the component list.
- Finalise the Django models and the API endpoint list (Section 10).
- **Exit criteria:** screens approved for the MVP, models and endpoints reviewed.

### Phase 3: Development, Sprint 1 (Days 4 to 8): customer flow
- Day 4: set up Django, DRF, and PostgreSQL (Docker Compose); set up Vite, React, and Tailwind; deploy both empty apps (Render and Vercel) so deployment problems appear early.
- Create models and migrations; load the demo menu with a fixture or seed command.
- Build `GET /api/menu/`, `POST /api/orders/` with server-side pricing, and the order status endpoint (with `pytest` tests for the pricing logic).
- Build the menu, cart, and checkout UI.
- Integrate Paystack initialize and the webhook; test the full paid flow in test mode (use a tunnel such as ngrok to receive webhooks locally).
- Build the order tracking page.
- **Exit criteria:** a test customer can place and pay for an order end to end.

### Phase 4: Development, Sprint 2 (Days 9 to 12): admin
- JWT login, route guard, and admin permissions.
- Live orders board with TanStack Query polling and status buttons.
- Menu management with image upload and sold-out toggle.
- Sales summary endpoint (use Django aggregation: `Sum`, `Count`, `TruncDate`) and page; WhatsApp click-to-chat button.
- **Exit criteria:** an owner can run the restaurant from the dashboard.

### Phase 5: Testing (Days 12 to 13, overlapping)
- Backend tests: pricing, order creation, webhook signature and idempotency, permissions.
- Manual test script covering: guest order, failed payment, abandoned payment, duplicate webhook, sold-out item, empty cart, invalid phone number.
- Test on at least two real Android phones and one desktop browser, on a slow connection.
- Run Lighthouse and fix the top issues.
- Security checklist (Section 14).
- **Exit criteria:** no blocking bugs; checklist complete.

### Phase 6: Deployment and demo readiness (Day 14)
- Production deploy: Django on Render (with managed PostgreSQL, `gunicorn`, `whitenoise`, migrations run on deploy) and React on Vercel; connect a branded subdomain if available (e.g. `mamaesis.kdstudios.com`).
- Reset the database to clean seed data; create the demo admin account and note the credentials privately.
- Free-tier Render services can sleep when idle, so open the site shortly before any live demo, or use a paid or always-on instance when you start pitching seriously.
- Put a clear "Demo project by KD Studios" banner in the footer.
- Record the demo videos (customer flow, then admin dashboard).
- Write the case-study page for your agency site.
- **Exit criteria:** public URL works on mobile data; videos recorded; case study published.

### Phase 7: Maintenance and iteration (ongoing)
- Fix bugs reported by prospects; keep a short changelog.
- Rotate demo data periodically so it looks alive.
- After the first real client, turn this into a template: extract brand settings so a new restaurant can be set up in a day or two.

## 16. Definition of done

A feature is done when it works on a phone, handles its error and empty states, has been tested with the manual script (and automated tests where it contains logic), is merged to `main`, and is deployed.

## 17. Demo and sales assets to produce

- [ ] Live URL and demo admin login (kept in a private note)
- [ ] 30 to 45 second vertical screen recording: customer orders and pays, then the owner dashboard updates
- [ ] 3 clean screenshots for the case study
- [ ] Case-study page: problem, solution, features, expected result
- [ ] Short WhatsApp pitch message with the demo link

## 18. Future extensions (sell these to real clients)

- Branding and custom domain setup
- Delivery zones and fees, rider assignment
- Customer accounts and order history
- Discount codes and loyalty rewards
- SMS or WhatsApp order notifications (Celery for background jobs)
- WebSocket live updates with Django Channels
- Multi-branch support
- Monthly reports exported to Excel or PDF
- Maintenance and hosting plan (recurring revenue)
