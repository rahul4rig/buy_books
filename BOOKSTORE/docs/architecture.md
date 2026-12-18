# System Architecture Overview

This document tracks the architecture of the three independent applications inside `BOOKSTORE/`:

1. **`backend/`**: Modular Express.js API server organized by business domain (`src/modules/*`), connecting to Supabase PostgreSQL, Supabase Auth, Supabase Storage, and Razorpay.
2. **`frontend/`**: Customer-facing React + Vite storefront (`http://localhost:5173`).
3. **`admin/`**: Shopify-style React + Vite administration portal (`http://localhost:5174`).

All three applications share a single Supabase project and communicate through the centralized Express backend API.
