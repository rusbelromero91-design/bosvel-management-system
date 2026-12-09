# BOSVEL Management

Administrative frontend for BOSVEL, built with React, Vite, TypeScript and Supabase. It connects to the existing ERP schema and includes an overview plus inventory, raw materials, purchasing, sales, production, formulas, customers, suppliers and finance.

## Requirements

- Node.js 20.19+ or 22.12+
- npm 10+
- A Supabase project with the BOSVEL ERP schema and user memberships already provisioned

## Local setup

1. Install the pinned dependencies with `npm ci` (or `npm install` before a lockfile is available).
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` to the project API URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to a Supabase publishable key.
4. Start the app with `npm run dev` and open the local URL printed by Vite.

The build command is `npm run build`.

## Authentication and data access

Users sign in with their existing Supabase Auth email and password. The frontend loads active company memberships for the signed-in user and scopes table queries and inserts to the selected `company_id`. Supabase RLS remains the authority for reads and writes; the frontend does not contain a service-role or secret key.

Client environment variables are included in the browser bundle. Only use the project URL and a publishable key (or legacy anon key); never put a service-role key or secret key in a `VITE_` variable. Store local values in `.env.local`, which is ignored by Git.

The dashboard and module tables reflect live database data. Empty modules show an empty state instead of sample figures. Creation forms are available for the listed ERP tables; related records are selected from the same company.

