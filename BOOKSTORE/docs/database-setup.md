# Supabase Database & Storage Setup Guide

## 1. Create a Supabase Project
1. Create a new project in [Supabase](https://supabase.com).
2. Copy the **Project URL**, **Anon Key**, and **Service Role Key** from **Project Settings -> API**.

## 2. Run SQL Schema
Open the **SQL Editor** in your Supabase dashboard and run the single complete schema file:
1. `BOOKSTORE/backend/src/database/schema.sql`

## 3. Storage Buckets Created
- `book-covers` (public)
- `book-preview` (public — restricted to admin-configured sample PDFs)
- `digital-books` (private — full digital PDFs; accessed only via backend-verified signed URLs)
- `user-avatars` (public)

## 4. Create the First Admin User
Admin registration is intentionally disabled in public APIs. To promote a registered user to admin, run in the Supabase SQL Editor:
```sql
update public.profiles
set role = 'admin'
where email = 'admin@yourdomain.com';
```

## 5. Configure Environment Variables
Copy `.env.example` to `.env` in `backend/`, `frontend/`, and `admin/`, and fill in your Supabase & Razorpay keys. Never place `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env` or `admin/.env`.
