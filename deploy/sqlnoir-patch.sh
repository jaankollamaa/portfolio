#!/usr/bin/env bash
# Adapts a fresh clone of github.com/hristo2612/SQLNoir so it can be self-hosted:
#   * served under a sub-path (default /games/sqlnoir) instead of a domain root
#   * runs without a Supabase project (no accounts; progress is saved in the browser)
# Usage: sqlnoir-patch.sh <path-to-SQLNoir-clone> [base-path]
set -euo pipefail

APP_DIR="${1:?Usage: sqlnoir-patch.sh <path-to-SQLNoir-clone> [base-path]}"
BASE="${2:-/games/sqlnoir}"
cd "$APP_DIR"

if grep -q "basePath:" next.config.mjs; then
  echo "SQLNoir is already patched, skipping."
  exit 0
fi

# 1. Tell Next.js it lives under $BASE (pages, /_next assets and router links follow).
sed -i "s#^const nextConfig = {#const nextConfig = {\n  basePath: \"$BASE\",#" next.config.mjs

# 2. Absolute paths Next.js does not rewrite by itself: fetch() calls to the API,
#    the sql.js WebAssembly file and the favicons.
grep -rlE "fetch\(\s*[\"\`]/api/|[\`\"]/api/(check-solution|price)" src --include=*.ts --include=*.tsx \
  | grep -v "__tests__\|\.test\." \
  | xargs -r sed -i -E "s#([\"\`])/api/#\1$BASE/api/#g"
sed -i "s#(file) => \`/\${file}\`#(file) => \`$BASE/\${file}\`#" src/services/DatabaseService.ts
sed -i -E "s#(icon|shortcut|apple): \"/#\1: \"$BASE/#" "src/app/[locale]/layout.tsx"

#    With a basePath the middleware (locale routing) must list the root
#    explicitly, otherwise the home page at $BASE gives a 404.
sed -i 's#matcher: \["/((?!api#matcher: ["/", "/((?!api#' src/middleware.ts

# 3. Run without Supabase: the server-side client throws when no project is
#    configured, so hand back a stand-in that reports "nobody signed in".
cat > src/lib/supabase-server.ts <<'TS'
import { cookies } from "next/headers";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";

// Self-hosted without Supabase: pretend nobody is signed in.
const noSupabase = {
  auth: { getSession: async () => ({ data: { session: null }, error: null }) },
  from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }) }),
};

export const createServerSupabaseClient = async () => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return noSupabase as unknown as ReturnType<typeof createServerComponentClient>;
  }
  const cookieStore = await cookies();
  return createServerComponentClient({
    cookies: () => cookieStore as unknown as ReturnType<typeof cookies>,
  });
};
TS

# 4. No analytics here, so no cookie banner: PostHog has no key, and Vercel
#    Analytics only works on Vercel (it caused 404 errors). Add a link back.
LAYOUT="src/app/[locale]/layout.tsx"
sed -i -E '/^import \{ (Analytics|CookieConsent) \} from/d; /<(Analytics|CookieConsent) \/>/d' "$LAYOUT"
sed -i '/<body className=/a\        <a href="/games/" style={{ display: "block", padding: "6px 12px", fontSize: 14 }}>\&larr; Games at rhaelyxs.dev<\/a>' "$LAYOUT"
# A plain <a> is deliberate (<Link> would add the base path). Without this line
# Next.js's lint rule fails the whole build.
sed -i '/<a href="\/games\/"/i\        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}' "$LAYOUT"
grep -q 'href="/games/"' "$LAYOUT" || echo "Warning: could not add the back link to SQLNoir."

echo "SQLNoir patched for base path $BASE."
