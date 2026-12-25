# Publish EasyMake
The database is already set up and config.js is filled in.
1. GitHub: create a repository and upload everything in this folder (keep the api folder).
2. Anthropic Console: create an API key and set a monthly spend limit.
3. Vercel: import the repository. Add these environment variables, then Deploy:
   SUPABASE_URL = https://xuhlqugtsuatmisphsnn.supabase.co
   SUPABASE_KEY = sb_publishable_zX5apCW-MCspTwhaSfgIIA_Dz4yl3_z
   ANTHROPIC_API_KEY = your own key (never share it)
4. Supabase: Authentication > URL Configuration, set Site URL to your Vercel address.
Each user gets 3 builds a day.
