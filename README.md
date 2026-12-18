# Digipeddle Technologies — Customer Order & Payment Management

Full-stack assignment implementation using **React + Vite**, **Node.js + Express**, and **MySQL**.

## Features
- Customer CRUD, search, status filter, server-side pagination, duplicate email/mobile checks.
- Prevents deleting customers linked to orders.
- Order creation with multiple line items; server-calculated subtotal, discount, GST and grand total.
- Order history, payment history, outstanding balance and payment status.
- Partial/full payments with transaction references, idempotency keys, overpayment protection and MySQL transactions/row locking.
- Prevents deleting paid/partially-paid orders and editing an order below the amount already paid.
- Reports dashboard, customer-wise outstanding, date filters and CSV export.
- Seed script creates 25 fictional customers and 50 orders.
- Responsive UI with loading/error/empty states.

## Requirements
- Node.js 18+
- MySQL 8+

## 1. Database
Create a database and tables:

```sql
CREATE DATABASE digipeddle_assignment;
```

Copy `.env.example` to `backend/.env` and set your MySQL credentials.

## 2. Backend

```bash
cd backend
npm install
npm run migrate
npm run seed
npm run dev
```

Backend runs at `http://localhost:5000`.

## 3. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## API overview
- `GET/POST /api/customers`
- `GET/PUT/DELETE /api/customers/:id`
- `GET/POST /api/orders`
- `GET/PUT/DELETE /api/orders/:id`
- `GET /api/orders/:id/payments`
- `POST /api/orders/:id/payments`
- `GET /api/reports/summary`
- `GET /api/reports/outstanding`
- `GET /api/reports/monthly`
- `GET /api/reports/outstanding.csv`

## Business rules / notes
- Discount is entered as a percentage (0–100); GST is 18% on the discounted subtotal.
- All monetary totals are calculated on the backend and rounded to 2 decimals.
- Date filtering uses `orders.order_date` for sales and `payments.payment_date` for collections. The outstanding report shows current outstanding balance for orders placed in the selected order-date range.
- The assignment's GST rate is fictional and used only for this exercise.
- Payment idempotency: send a unique `Idempotency-Key` header. The UI generates one per submission.
- For production, add authentication, authorization, rate limiting, automated tests and deployment configuration; these are not mandatory in the assignment.

## Project Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Customer Management
![Customer Management](screenshots/customers.png)

### Orders and Payments
![Orders and Payments](screenshots/orders.png)

### Reports and Analytics
![Reports](screenshots/reports.png)
