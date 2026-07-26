#!/usr/bin/env node
/**
 * Deprecated — credentials are no longer written to shared/js/config.js.
 */
console.log(
  "npm run config is deprecated.\n" +
    "Copy .env.example to .env, fill in SUPABASE_URL and SUPABASE_ANON_KEY, then run:\n" +
    "  npm run dev\n" +
    "Credentials are served at /shared/js/runtime-env.js and never written to disk."
);
