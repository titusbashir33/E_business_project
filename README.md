# FreshBite Campus Mart 

A bounded functional e-commerce prototype demonstrating the complete buying/selling workflow for the **MGT3151 E-Business, E-Commerce and E-Governance** project. Built for Uganda Christian University, Advent 2026 Semester.


## Features (Required Workflow)

The prototype demonstrates the full end-to-end e-commerce workflow:

1. **Discover / Search** — Browse products, search by name, filter by category
2. **Select item** — View product details, real-time stock levels
3. **Cart / Order** — Add items, adjust quantities, see running total
4. **Mock checkout / Payment** — Select pickup slot, complete sandbox payment
5. **Fulfilment / Status** — Track order through status timeline
6. **After-sales** — Rate experience, view order history

## Roles

Three role-based views demonstrate access control:

| Role | Login | Access |
|------|-------|--------|
| Customer | `titus22@gmail.com` / `Ibrahim288!` | Shop, cart, checkout, orders, tracking, feedback |
| Kiosk Operator | `kiosk@demo.local` / `Demo123!` | Dashboard to prepare/ready/complete orders |
| Admin | `admin@demo.local` / `Admin123!` | Inventory management, revenue stats, all orders |

## Mock Payment Test Cards

| Card Number | Result |
|-------------|--------|
| `4242 4242 4242 4242` | ✅ Success |
| `4000 0000 0000 0002` | ❌ Declined |
| `1234 5678 9012 3456` | ❌ Invalid |
| Any other 16 digits | ✅ Success |

## Running the Prototype

No build step required. Simply open `index.html` in a browser:

```bash
# Option 1: Double-click index.html
# Option 2: Use a local server (recommended)
python3 -m http.server 8000
# Then open http://localhost:8000
```

## Technology

- Pure HTML, CSS, JavaScript (no framework/build step)
- State persisted in browser `localStorage`
- Responsive, mobile-first design
- WCAG 2.1 AA basics (labels, contrast, keyboard nav)

## Files

| File | Purpose |
|------|---------|
| `index.html` | Entry point |
| `styles.css` | Responsive styling |
| `data.js` | Mock products, users, test data |
| `app.js` | Application logic, routing, views |
| `README.md` | This file |

## Security Notes (for assessment)

- Passwords are stored in plaintext in `data.js` **only for demo purposes** — in production they would be hashed.
- Role checks are client-side only — in production they must be enforced server-side.
- No real payment credentials are collected or transmitted.
- All data is fictitious and stored locally in the browser.

## Reproducibility

To reset demo data: clear browser localStorage for the site (or use a private/incognito window).

---
