# Online Book Selling Platform (`BOOKSTORE`)

A production-ready, Shopify-inspired online book-selling e-commerce platform supporting physical and digital books, interactive PDF sample previews, Razorpay payments, customer accounts, and a dedicated admin portal.

## Project Structure

```text
BOOKSTORE/
├── backend/    # Node.js + Express REST API (port 5000)
├── frontend/   # Customer Storefront — React + Vite (port 5173)
├── admin/      # Admin Portal — React + Vite (port 5174)
├── docs/       # Architecture, API, and database documentation
└── README.md
```

## Prerequisites

- Node.js v20+ (tested on v24.22.3)
- npm v10+ (tested on v11.19.1)

## Running the Applications

1. **Backend**
   ```bash
   cd BOOKSTORE/backend
   npm run dev
   ```
   Health check: `http://localhost:5000/api/health`

2. **Customer Frontend**
   ```bash
   cd BOOKSTORE/frontend
   npm run dev
   ```
   URL: `http://localhost:5173`

3. **Admin Portal**
   ```bash
   cd BOOKSTORE/admin
   npm run dev
   ```
   URL: `http://localhost:5174`

## Implementation Status

- **Phase 1**: Folder structure and project initialization — Complete
- **Phase 2**: Architecture, dependencies, Tailwind CSS, routing, and shared design systems — Pending
