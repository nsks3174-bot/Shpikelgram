# Shpikelgram — Supabase setup

This folder contains the server-side registration function and SQL hardening for the existing Supabase schema.

## 1. Database

Run `supabase/migrations/20261204_shpikelgram_cloud_auth.sql` in the Supabase SQL Editor.

## 2. Edge Function

Deploy the function folder `supabase/functions/register-shpikelgram` using the Supabase CLI:

```sh
supabase login
supabase link --project-ref eejrseiuxbymcjzrwdrm
supabase secrets set SUPABASE_URL=https://eejrseiuxbymcjzrwdrm.supabase.co SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
supabase functions deploy register-shpikelgram
```

Get the service-role key from Project Settings → API Keys. Store it only as a function secret. Never put it in the app, GitHub, or chat.

## 3. Important status

The Edge Function creates a Supabase Auth account using a synthetic internal email derived from the +888 number and marks it confirmed server-side. No email or SMS is sent.

The current Android HTML still uses its existing localStorage authentication and local chat storage. Deploying this function alone does NOT switch the app to cloud login or cloud messaging. The HTML client integration and relational chat synchronization must be completed and tested as a separate step before cross-device messaging works.
