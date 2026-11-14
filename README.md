# Agrivedam - Pure & Organic E-Commerce Platform

A modern, full-stack e-commerce application built for traditional, pure organic farm products. Features customer storefront, comprehensive admin management portal, responsive mobile app-like UI, authentication, cart, checkout, and inventory tracking.

---

## 🛠 Tech Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express.js, MongoDB, Mongoose
- **Authentication:** JWT (JSON Web Tokens), bcryptjs
- **Services:** Nodemailer (Order confirmation & email verification), Multer (Image uploads)

---

## 📁 Project Structure

```text
Ecommerce/
├── backend/                # Express & Node.js API server
│   ├── config/             # Database connection & configurations
│   ├── middleware/         # Auth & validation middlewares
│   ├── models/             # Mongoose database models
│   ├── routes/             # REST API routes
│   ├── services/           # Email & helper services
│   ├── uploads/            # Uploaded product & banner images
│   ├── .env.example        # Environment variables template
│   └── server.js           # Server entry point
│
├── frontend/               # Next.js customer & admin frontend
│   ├── public/             # Static assets & icons
│   ├── src/
│   │   ├── app/            # Next.js App Router pages
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Cart & Auth state providers
│   │   └── lib/            # Utilities & API helpers
│   └── .env.example        # Frontend environment template
│
├── .gitignore              # Git ignore rules for entire project
└── README.md               # Project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI
- **Git**

---

### 2. Backend Setup

1. Open terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
   *Edit `.env` and configure your `MONGODB_URI`, `JWT_SECRET`, and email credentials.*

4. Start the backend server:
   ```bash
   npm run dev
   # or
   npm start
   ```
   *Server will run at:* `http://localhost:5000`

---

### 3. Frontend Setup

1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   *Storefront will run at:* `http://localhost:3000`

---

## 🔒 Security & Environment Variables

- **Never commit `.env` files** containing database connection strings, JWT secrets, or email credentials.
- All secrets are excluded via `.gitignore`.
- Always use `.env.example` as a template when setting up new environments.

---

## 📄 License

This project is licensed under the ISC License.
