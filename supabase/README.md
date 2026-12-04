# Shpikelgram — Supabase setup

## Automatic Edge Function deployment

A GitHub Actions workflow is configured at `.github/workflows/deploy-supabase.yml`. It deploys `register-shpikelgram` to project `eejrseiuxbymcjzrwdrm` whenever the Supabase function/config files change on `main`, and can also be started manually from GitHub Actions.

### One-time GitHub secret

1. Create a Supabase personal access token at https://supabase.com/dashboard/account/tokens.
2. In GitHub open https://github.com/nsks3174-bot/Shpikelgram/settings/secrets/actions/new.
3. Set **Name** to `SUPABASE_ACCESS_TOKEN`.
4. Paste the token as the secret value and save it. Do not send the token to anyone or commit it to the repository.
5. Open https://github.com/nsks3174-bot/Shpikelgram/actions, choose **Deploy Shpikelgram Edge Function**, and press **Run workflow**.

The project ref is already configured in the workflow. The function reads `SUPABASE_URL` and the Supabase secret/service-role key from the Edge Function runtime environment; do not add those keys to GitHub or the HTML app.

## Database

The first schema was created in Supabase SQL Editor. The migration `supabase/migrations/20261204_shpikelgram_cloud_auth.sql` contains additional username collision checks and safer chat-membership RLS policies. It is not automatically applied by the Edge Function deployment workflow.

## Important status

The Edge Function creates a Supabase Auth account using an internal email derived from the +888 number and marks it confirmed server-side. No email or SMS is sent.

The current Android HTML still uses its existing localStorage authentication and local chat storage. Deploying this function alone does NOT switch the app to cloud login or cloud messaging. The HTML client integration and relational chat synchronization must be completed and tested separately before cross-device messaging works.
