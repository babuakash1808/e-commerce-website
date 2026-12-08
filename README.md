# ShopSphere — Full-Stack E-Commerce Web Application

ShopSphere is a complete full-stack e-commerce platform built with **Node.js, Express, MongoDB, Mongoose, and Vanilla JavaScript**. It features role-based access control (`User` and `Admin`), HTTP-only cookie JWT authentication, dynamic inventory management, atomic stock deduction during checkout, and live order tracking.

## Key Features
- **Secure Authentication & RBAC:** Registration and login with `bcryptjs` password hashing and `JWT` stored in `HTTP-only` cookies. Public registration enforces the `User` role; `Admin` routes are protected by server-side authorization middleware.
- **Dynamic Product Catalog:** Search by product name, filter by category, sort by price, and view live stock availability.
- **Shopping Cart & Atomic Checkout:** Client-side cart synced with live stock limits. During checkout, the backend recalculates totals from authoritative database prices and performs atomic stock updates (`$inc` with `$gte` check) to prevent overselling.
- **Order Tracking:** Customers view order histories with visual progress bars across `Pending`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, and `Cancelled` statuses.
- **Admin Dashboard:** Real-time metrics (total products, orders, users, pending/delivered orders, valid sales), full product CRUD, order status management, and registered user overview.

## Setup Instructions (Windows PowerShell)

1. **Create Project Directories:**
   ```powershell
   mkdir ShopSphere\backend\config, ShopSphere\backend\controllers, ShopSphere\backend\middleware, ShopSphere\backend\models, ShopSphere\backend\routes, ShopSphere\backend\scripts
   mkdir ShopSphere\frontend\css, ShopSphere\frontend\js, ShopSphere\frontend\assets
   cd ShopSphere\backend