# Troubleshooting 401 Unauthorized Errors

If you're getting 401 Unauthorized errors, here are steps to diagnose and fix:

## 1. Verify the Backend Server is Running

Check if the server is actually running:
```bash
cd backend
npm run dev
```

You should see:
```
🚀 Server running on http://localhost:3001
📡 API endpoints available at http://localhost:3001/api
💚 Health check: http://localhost:3001/api/health
```

## 2. Test the Health Endpoint

Open in browser or use curl:
```bash
curl http://localhost:3001/api/health
```

Should return: `{"status":"ok","message":"Meme Maker API is running"}`

## 3. Test the Test Endpoint

```bash
curl http://localhost:3001/api/test
```

This endpoint has no authentication and should always work.

## 4. Check for Other Services on Port 3001

Another service might be running on port 3001. Check:
```bash
# Windows PowerShell
netstat -ano | findstr :3001

# Or check what's using the port
Get-NetTCPConnection -LocalPort 3001
```

If something else is using port 3001:
- Stop that service, OR
- Change the PORT in backend/.env or backend/src/server.ts

## 5. Check Browser Console

Open browser DevTools (F12) and check:
- Network tab: See the actual request/response
- Console tab: Check for CORS errors or other issues

## 6. Check for Proxy/Firewall

- Corporate firewalls or proxies might be intercepting requests
- Browser extensions might be adding authentication headers
- Check if you're behind a VPN that requires authentication

## 7. Verify CORS Settings

The server is configured to allow all origins:
```typescript
app.use(cors({
  origin: "*",
  credentials: true
}));
```

## 8. Check Server Logs

When you make a request, you should see in the server console:
```
2024-01-XX - GET /api/categories
Headers: { ... }
GET /api/categories - Fetching categories
Found X categories
```

If you don't see these logs, the request isn't reaching your server.

## 9. Restart the Server

Sometimes a simple restart fixes issues:
1. Stop the server (Ctrl+C)
2. Clear any cached data if needed
3. Start again: `npm run dev`

## 10. Verify No Authentication Middleware

The backend has NO authentication middleware. If you're still getting 401 errors:
- Check if there's another backend server running
- Check if there's a reverse proxy (nginx, Apache, etc.)
- Check browser extensions
- Check network-level authentication

## Quick Test Script

Create a file `test-api.js` in the backend folder:

```javascript
const fetch = require('node-fetch');

async function test() {
  try {
    const health = await fetch('http://localhost:3001/api/health');
    console.log('Health:', await health.json());
    
    const test = await fetch('http://localhost:3001/api/test');
    console.log('Test:', await test.json());
    
    const categories = await fetch('http://localhost:3001/api/categories');
    console.log('Categories status:', categories.status);
    if (categories.ok) {
      console.log('Categories:', await categories.json());
    } else {
      console.log('Error:', await categories.text());
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

test();
```

Run: `node test-api.js`


