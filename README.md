# Front Cursor Plugin

This project provides a [Front](https://front.com) [sidebar plugin](https://dev.frontapp.com/reference/installation) that lets teamamte launch and monitor [Cursor background agents](https://cursor.com/docs/background-agent) from within Front conversations. It runs as a TanStack Start application with server routes that proxy to the Cursor API and store the user's Cursor API token in an encrypted HTTP-only cookie.

## Prerequisites
- Node.js 20+
- `pnpm`
- Cursor account with API token
- 32-byte hex session secret (64 hex characters)
- Front plugin manifest configured for a sidebar app ([see docs](https://dev.frontapp.com/docs/plugin-getting-started))
- Vercel CLI (`npm i -g vercel` or `pnpm dlx vc@latest`)

## Environment Variables
For local dev - Copy the `.env.example` file in the project root to `.env`
```env
SESSION_SECRET=XXXXXX...
```
- Generate `SESSION_SECRET` via `openssl rand -hex 32` (we're looking for a 64 character hex string)
  - This is used to encrypt your Cursor API key and securely store it in a cookie on your device.

## Local Development
```bash
pnpm install
pnpm dev
```
Visit `http://localhost:3000`. You may need to add a `server.allowedHosts` value in your Vite config to 

### Front manifest setup
1. Point the manifest's UI URL to your dev server or ngrok tunnel
2. Enable the plugin in the conversation sidebar
3. Reload Front; the plugin will prompt for a Cursor API token
   - Refer to [Cursor Docs](https://cursor.com/docs/background-agent/api/overview#authentication) for notes on generating a Cursor API token


## Deployment with Vercel CLI (`vc`)
```bash
vc login          # one-time
vc link           # link or create project
vc env add SESSION_SECRET --sensitive

pnpm build
vc deploy         # preview deployment
vc deploy --prod  # promote to production
```
Update the Front manifest to use the Vercel deployment URL once deployed.
