# One Movie a Day

Next.js 14 + TypeScript + Tailwind. TMDB for films, Supabase for accounts (optional), Anthropic API for the "why" sentence (optional).

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and add at least `TMDB_API_KEY`.
3. `npm run dev`, then open http://localhost:3000

## Deploy to Vercel
1. Create a GitHub repository and upload everything in this folder (not the zip itself). Do NOT upload `.env.local`.
2. Go to vercel.com, sign in with GitHub, click Add New > Project, and import the repository.
3. Vercel detects Next.js automatically. Leave the build settings as they are.
4. Open Environment Variables and add:
   - `TMDB_API_KEY` (required)
   - `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` (optional, for AI "why" lines)
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (optional, for accounts)
5. Click Deploy. Your site appears at `your-project.vercel.app`.
6. Changed an environment variable later? Redeploy for it to take effect.

## Turn on accounts (optional)
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Authentication > Providers: enable Google (and Apple, which needs a paid Apple Developer account).
3. Authentication > URL Configuration: set the Site URL to your Vercel address and add it, plus `http://localhost:3000`, to the Redirect URLs.
4. Add the two Supabase variables in Vercel and redeploy.

## Notes
- Vercel's free Hobby plan is for personal, non-commercial use. TMDB's free key is too. Both need a different arrangement before you add ads.
- TMDB responses are cached (memory + Next.js cache) to cut down on requests.
- Pace and "watching with" are not TMDB data. Pace nudges genres; "Family" caps the US rating at PG.

## Files
- `app/page.tsx`: all screens and flow
- `app/api/pick`, `app/api/popular`: server routes
- `lib/`: TMDB client, pick scoring, AI sentence, Supabase client, genre/mood lists
- `supabase/schema.sql`: profiles table with row-level security
