# Frontend Integration Guide (React + Vite)

## 1. Configure the API URL

Create a frontend `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

The backend `.env` must allow the exact frontend origin, for example:

```env
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Restart the backend after editing its environment file.

## 2. Install Axios in the frontend project

```bash
npm install axios
```

Axios is a frontend dependency; it is not needed by this backend.

## 3. Create `src/lib/api.js`

```javascript
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000
});

// The API returns an opaque database-backed session token after login.
// Keep it in app memory (for example, an AuthContext) rather than localStorage.
let authToken = null;

export function setAuthToken(token) {
  authToken = token || null;
  if (authToken) {
    api.defaults.headers.common.Authorization = `Bearer ${authToken}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

export function getAuthToken() {
  return authToken;
}
```

## 4. Register, verify, and sign in

```javascript
import { api, setAuthToken } from './lib/api';

const registration = await api.post('/auth/register', {
  email: 'student@example.com',
  password: 'Use-A-Long-Unique-Password-123',
  first_name: 'Demo',
  last_name: 'Student',
  display_name: 'Demo Student'
});

// For local development, set DEV_RETURN_ONE_TIME_TOKENS=true in the backend .env.
// Do not enable this in production. A production email provider must deliver the token.
const verificationToken = registration.data.data.verification_token;
await api.post('/auth/verify-email', { token: verificationToken });

const login = await api.post('/auth/login', {
  email: 'student@example.com',
  password: 'Use-A-Long-Unique-Password-123'
});
setAuthToken(login.data.data.token);

const profile = await api.get('/profile/me');
```

All protected API requests after login automatically use the Bearer token. Sign out with `POST /auth/logout`, then call `clearAuthToken()`.

## 5. Browser code preview

The learner's HTML/CSS/JavaScript preview belongs in the frontend, not the Express server. Begin with an iframe sandbox that has scripts enabled but same-origin privileges withheld:

```jsx
<iframe
  title="Student code preview"
  sandbox="allow-scripts"
  referrerPolicy="no-referrer"
  srcDoc={previewDocument}
/>
```

Build `previewDocument` from the student's editor buffers. Do not add `allow-same-origin` for untrusted student code. The backend submission endpoint stores code and enforces enrollment/attempt limits; the backend itself does not execute it.

## 6. Frontend response handling

Success format:

```json
{ "success": true, "message": "...", "data": {} }
```

Error format:

```json
{ "success": false, "message": "...", "errors": [] }
```

Common statuses: 400 invalid request, 401 missing/expired session, 403 role/ownership restriction, 404 unavailable resource, 409 state conflict, 422 field validation, 429 rate limited, 500 unexpected server failure.

## 7. Authentication lifecycle note

This baseline returns an opaque database-backed Bearer token; it does not issue JWTs or implement a refresh-token endpoint. The example keeps it in memory, so a full page reload requires signing in again. For production browser deployments, consider an HttpOnly + Secure + SameSite cookie session with CSRF protections and review the deployment's HTTPS/CORS configuration.
