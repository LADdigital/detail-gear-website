/*
  # Drop legacy customer auth columns

  These columns were added for a custom auth system (customerAuth.ts) that was
  never wired into the application. All authentication uses Supabase Auth.

  1. Modified Tables
    - `users`
      - Drop `password_hash` (text) - unused custom password storage
      - Drop `verification_token` (text) - unused custom email verification token
      - Drop `token_expires_at` (timestamptz) - unused token expiry
      - Drop `email_verified` (boolean) - unused custom email verification flag

  2. Important Notes
    - Supabase Auth handles all password hashing and email verification natively
    - These columns contained no production data
*/

ALTER TABLE users DROP COLUMN IF EXISTS password_hash;
ALTER TABLE users DROP COLUMN IF EXISTS verification_token;
ALTER TABLE users DROP COLUMN IF EXISTS token_expires_at;
ALTER TABLE users DROP COLUMN IF EXISTS email_verified;
