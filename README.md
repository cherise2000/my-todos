# Little by Little deployment files

This folder is prepared for Vercel. Upload the contents of this folder to GitHub, then import the repository into Vercel.

In Vercel project settings, add these environment variables:

- `GEMINI_API_KEY`: your Google AI Studio Gemini API key, required for AI suggestions. Keep it private.
- `GEMINI_MODEL`: optional; defaults to `gemini-3.5-flash-lite`.
- `APP_PASSWORD`: optional password for access to the app.

After adding the key, redeploy the project. The app saves tasks in each browser's local storage.
