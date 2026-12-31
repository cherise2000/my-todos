# Little by Little deployment files

This folder is prepared for Vercel. Upload the contents of this folder to a private GitHub repository, then import that repository into Vercel. Vercel detects `server.ts` and runs the app and AI helper together.

In Vercel project settings, add these environment variables without sharing them publicly:

- `OPENAI_API_KEY`: your OpenAI API key, required for AI suggestions.
- `APP_PASSWORD`: a password you choose for access to the app.

The app saves tasks in the browser's local storage on each device.
