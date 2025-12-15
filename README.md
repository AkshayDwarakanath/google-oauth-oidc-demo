# Google OAuth 2.0 / OIDC Demo

A minimal demonstration of Google OAuth 2.0 with OpenID Connect (OIDC) using Express backend and Next.js frontend.

This implementation is described in detail in this blog post: [Building Google OAuth 2.0 + OIDC from Scratch: A Hands-On Implementation Guide](https://akshaydwarakanath.github.io/blog/2025/12/15/building-google-o_auth-2.0-oidc-from-scratch-a-hands-on-implementation-guide).

## Architecture

```mermaid
flowchart LR
    Browser <--> Frontend["Frontend<br/>(Next.js)"]
    Frontend <--> Backend["Backend<br/>(Express)"]
    Backend <--> Google["Google<br/>OAuth"]
```

## OAuth 2.0 / OIDC Flow

1. **User clicks "Sign in with Google"** → Frontend redirects to backend
2. **Backend redirects to Google** → Authorization endpoint with scopes
3. **User authenticates at Google** → Enters credentials, grants consent
4. **Google redirects back** → With authorization code
5. **Backend exchanges code** → For access_token, id_token, refresh_token
6. **JWT issued** → Set as httpOnly cookie, user redirected to dashboard

## Setup

### 1. Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. Select **Web application**
6. Add authorized redirect URI: `http://localhost:3001/auth/google/callback`
7. Copy Client ID and Client Secret

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your Google credentials
npm install
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

### 4. Access the App

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## Project Structure

```
google-oauth-oidc-demo/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── passport.js      # Google OAuth strategy
│   │   ├── routes/
│   │   │   └── auth.js          # Auth endpoints
│   │   └── server.js            # Express server
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   └── app/
│   │       ├── page.tsx         # Login page
│   │       └── dashboard/
│   │           └── page.tsx     # Dashboard (authenticated)
│   ├── .env.local.example
│   └── package.json
└── README.md
```

## API Endpoints

| Endpoint                | Method | Description                          |
| ----------------------- | ------ | ------------------------------------ |
| `/auth/google`          | GET    | Start OAuth flow                     |
| `/auth/google/callback` | GET    | OAuth callback, issues JWT cookie    |
| `/auth/status`          | GET    | Check auth status (requires JWT)     |
| `/auth/tokens`          | GET    | View token info (educational)        |
| `/auth/logout`          | POST   | Clear JWT cookie                     |
| `/api/profile`          | GET    | Protected endpoint (validates token) |
| `/api/data`             | GET    | Protected endpoint (validates token) |

## Key Concepts

### OAuth 2.0

- **Authorization Code Flow** - Most secure for web apps
- **Scopes** - `openid`, `profile`, `email`
- **State parameter** - CSRF protection
- **Access token** - For API access
- **Refresh token** - For token renewal

### OpenID Connect (OIDC)

- **ID Token** - JWT containing user identity claims
- **Standard claims** - `sub`, `email`, `name`, `picture`
- **UserInfo endpoint** - Additional user data

## Security Features

- **JWT-based authentication** (stateless)
- **httpOnly cookies** (XSS-safe token storage)
- **sameSite: strict** cookies (CSRF protection)
- CORS configuration with credentials
- State parameter validation during OAuth flow
- JWT signature verification

## Auth Architecture: Session vs JWT

This demo uses **JWT-based auth**:

| Aspect      | Session-Based            | JWT-Based (This Demo)               |
| ----------- | ------------------------ | ----------------------------------- |
| State       | Server stores session    | Stateless - token contains all info |
| Storage     | Server memory/DB         | httpOnly cookie (browser)           |
| Scalability | Requires session sharing | Horizontally scalable               |
| Security    | httpOnly cookie          | httpOnly cookie + sameSite          |
| Logout      | Server destroys session  | Server clears cookie                |
