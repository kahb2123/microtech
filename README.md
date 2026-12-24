# MicroTech Computers – Full-Stack E-Commerce & Business Management System

A complete e-commerce and business management platform for **MicroTech Computers** (Addis Ababa, Ethiopia) built with React.js, Node.js, Express, and MySQL/TiDB Cloud.

## Business Info
- **Name:** MicroTech Computers
- **Address:** Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia
- **Phone:** 0921778272
- **TikTok:** micro_tech_computers
- **Telegram:** https://t.me/microtech22
- **Currency:** Ethiopian Birr (ETB / Br)

## Tech Stack
- **Frontend:** React.js, React Router, Axios, Tailwind CSS, Lucide React, Chart.js, React Hook Form, React Hot Toast, Vite
- **Backend:** Node.js, Express.js, MySQL2 (TiDB-compatible), JWT, bcrypt, Multer, dotenv, helmet, cors, express-validator
- **Database:** TiDB Cloud (MySQL-compatible), relational schema with 32+ tables, foreign keys, indexes, decimal money types

## Folder Structure
```
microtech-computers/
  frontend/   # React app (Vite)
  backend/    # Node.js/Express API
    src/config, controllers, routes, services, models, middleware,
    validators, utils, database/migrations, database/seeds
```

## Getting Started

### Prerequisites
- Node.js v18+
- MySQL-compatible database (TiDB Cloud) or local MySQL

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your TiDB Cloud credentials
npm install
npm run migrate   # run database migrations
npm run seed      # seed roles, permissions, categories, admin user
npm start         # server on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev       # app on http://localhost:5173
npm run build     # production build
```

### Default Admin Account
- Email: `admin@microtech.com`
- Password: `admin123`
- Role: Super Admin

## Database Migrations & Seeds
Migrations are in `backend/src/database/migrations/` (001–006). Run with `npm run migrate`.
Seed data in `backend/src/database/seeds/run.js` creates roles, permissions, categories, expense categories, and the default admin user.

## Key Features
- Public product catalog with search, filtering, sorting
- Product details with images, specs, related products
- Shopping cart & checkout (orders saved to DB)
- Order tracking by order number + phone
- Admin dashboard with real stats & charts (from DB)
- Product/category/inventory management
- Purchase & supplier management
- Sales management & invoicing
- Finance: income, expenses, profit & loss, cash flow
- Customer, user, role & permission management
- Contact messages, notifications, audit logs
- Role-based access control (Super Admin, Administrator, Inventory Manager, Sales Manager, Accountant)
- PDF/Excel export placeholders in reports

## Security
- bcrypt password hashing
- JWT authentication (HttpOnly recommended in production)
- Role-based authorization on backend
- Input validation & parameterized queries (SQL injection protection)
- CORS, helmet, rate limiting considerations
- Audit logging for admin actions
- Secrets stored in `.env`, never in frontend

## Deployment
- **Frontend:** Build with `npm run build`, deploy to Vercel/Netlify/static host
- **Backend:** Deploy Node.js app to Render/Railway/AWS/Heroku
- **Database:** TiDB Cloud (configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`)
- Set `CORS_ORIGIN` to your frontend domain
- Use HTTPS in production
- Set up database backups via TiDB Cloud

## Environment Variables (.env)
```
PORT=5000
NODE_ENV=production
DB_HOST=your-tidb-host
DB_PORT=4000
DB_USER=your-user
DB_PASSWORD=your-password
DB_NAME=microtech_computers
JWT_SECRET=strong-random-secret
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10
CORS_ORIGIN=https://your-frontend-domain.com
UPLOAD_DIR=uploads
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

## License
MIT
# microtech
