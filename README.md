# Pharmacy Management System

A complete college mini-project built with HTML5, CSS3, vanilla JavaScript, Node.js, Express.js, JWT authentication, bcrypt password hashing, and MySQL.

## Project Structure

```text
pharmacy-management-system/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/authMiddleware.js
│   ├── models/
│   └── routes/
├── frontend/
│   ├── index.html
│   ├── dashboard.html
│   ├── medicines.html
│   ├── billing.html
│   ├── suppliers.html
│   ├── customers.html
│   ├── reports.html
│   ├── users.html
│   ├── favicon.svg
│   ├── css/style.css
│   └── js/
├── database/pharmacy_db.sql
└── README.md
```

## Requirements

- Node.js 18 or newer
- MySQL 8 or newer
- A browser such as Chrome, Edge, or Firefox

## Setup Steps

### 1. Install & Start MySQL (Windows)

If MySQL is not already installed, open PowerShell as **Administrator** and run:

```powershell
winget install --id Oracle.MySQL --exact --accept-source-agreements
```

After installation, initialize the data directory and install the service:

```powershell
# Run these in PowerShell as Administrator
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --initialize-insecure --datadir="C:\ProgramData\MySQL\MySQL Server 8.4\Data"
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --install MySQL84 --datadir="C:\ProgramData\MySQL\MySQL Server 8.4\Data"
Start-Service MySQL84
```

Set the root password:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql" -u root --skip-password -e "ALTER USER 'root'@'localhost' IDENTIFIED BY 'root'; FLUSH PRIVILEGES;"
```

> **Note:** On macOS/Linux, install MySQL via your package manager (e.g., `brew install mysql` on macOS, `apt install mysql-server` on Ubuntu) and run `sudo mysql` to set the root password.

### 2. Create the Database

Open a terminal in the project folder and import the schema:

```bash
cd pharmacy-management-system
```

**Windows (PowerShell):**
```powershell
Get-Content database/pharmacy_db.sql | & "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql" -u root -proot
```

**macOS/Linux:**
```bash
mysql -u root -p < database/pharmacy_db.sql
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment

```bash
copy .env.example .env
```

On macOS/Linux, use:

```bash
cp .env.example .env
```

Open `backend/.env` and set your MySQL password:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=pharmacy_db
JWT_SECRET=change_this_secret_for_local_demo
JWT_EXPIRES_IN=8h
```

### 5. Start the Server

```bash
npm start
```

### 6. Open the Application

```text
http://localhost:5000
```

## Default Login Credentials

| Role | Username | Password |
| --- | --- | --- |
| Admin | admin | admin123 |
| Staff | staff | staff123 |
| Staff Demo | amit | demo123 |

## Main Features

- JWT login with bcrypt-hashed passwords.
- Admin and Staff roles with dynamic sidebar menu visibility.
- Dashboard cards for stock, sales, customers, low stock, and expiring medicines.
- Chart.js sales chart for the last 7 days.
- Medicine inventory CRUD with search, filters, pagination, low stock badges, and expiry badges.
- Billing/POS module with medicine search, cart, discount, GST, stock validation, checkout, and printable invoice.
- Supplier CRUD and purchase orders that update stock when received.
- Customer CRUD with purchase history and prescription records.
- Admin-only reports with sales, stock value, low stock, expiry, top-selling medicines, charts, CSV export, and print view.
- Admin-only user management for staff accounts, roles, and active/inactive status.
- Premium responsive UI with cream background, terracotta accent, rounded cards, modals, toast notifications, and dark mode.

## API Overview

All protected routes require this header:

```text
Authorization: Bearer <jwt_token>
```

Common endpoints:

```text
POST   /api/auth/login
GET    /api/auth/me
GET    /api/dashboard
GET    /api/medicines
POST   /api/medicines
PUT    /api/medicines/:id
DELETE /api/medicines/:id
GET    /api/medicines/search?q=para
GET    /api/suppliers
POST   /api/purchase-orders
PATCH  /api/purchase-orders/:id/receive
GET    /api/customers
POST   /api/sales
GET    /api/reports/sales
GET    /api/reports/stock
GET    /api/reports/low-expiry
GET    /api/reports/top-selling
GET    /api/users
```

## Viva Project Highlights

- This project uses a simple REST architecture: Express exposes JSON APIs and the frontend calls them using `fetch()`.
- Authentication is secure because passwords are stored as bcrypt hashes and login returns a JWT token.
- Role-based access control separates Admin and Staff features.
- Billing is dynamic: checkout validates stock, reduces medicine quantity, saves sales, and generates an invoice.
- Reports are calculated from real MySQL data, not hardcoded HTML.
- The database is normalized using separate tables for users, medicines, categories, suppliers, purchase orders, customers, sales, sale items, and prescriptions.
- The frontend is beginner-friendly because it uses only HTML, CSS, and vanilla JavaScript.
