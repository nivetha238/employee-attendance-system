# Network Access Guide – Fix "Connection Refused" / Cannot Access via Local IP

If the app works on `localhost` but fails when opening `http://10.140.203.216:3001` (or your local IP) in Chrome or on your mobile device, follow these steps.

---

## 1. Backend: Listen on All Interfaces

The backend must listen on `0.0.0.0`, not only `localhost`.

**`backend/.env`** – add or set:

```
HOST=0.0.0.0
```

Restart the backend after changing this.

---

## 2. Frontend: Bind to All Interfaces

The React dev server must accept connections from all network interfaces.

**`frontend/.env`** – ensure these lines exist:

```
HOST=0.0.0.0
DANGEROUSLY_DISABLE_HOST_CHECK=true
```

`DANGEROUSLY_DISABLE_HOST_CHECK=true` avoids the "Invalid Host header" error when using the network IP instead of localhost.

Restart the frontend (`npm start`) after changing `.env`.

---

## 3. Frontend API URL for Network Access

When using the app via your local IP (e.g. from another device), the API URL must use that IP, not `localhost`.

**`frontend/.env`**:

```
REACT_APP_API_URL=http://10.140.203.216:5000/api
```

Replace `10.140.203.216` with your actual IP. Get it with:

- Windows: `ipconfig` → IPv4
- Mac/Linux: `ifconfig` or `ip addr`

---

## 4. CORS

The backend already allows local network origins (e.g. `10.x.x.x`, `192.168.x.x`). No changes needed if you’re using the same IP as above.

---

## 5. Windows Firewall (Most Common Cause)

Windows Firewall often blocks Node.js from accepting connections on non-localhost addresses.

### Option A: Inbound Rule for Node.js (Recommended)

1. Open **Windows Defender Firewall** → **Advanced settings** (or run `wf.msc`).
2. Click **Inbound Rules** in the left panel.
3. Click **New Rule**.
4. Choose **Port** → Next.
5. Select **TCP**, **Specific local ports**: `3001, 5000` → Next.
6. Choose **Allow the connection** → Next.
7. Enable **Domain**, **Private**, **Public** → Next.
8. Name it, e.g. "Node.js Dev Servers" → Finish.

### Option B: Temporarily Disable Firewall (Testing Only)

- **Settings** → **Privacy & security** → **Windows Security** → **Firewall & network protection** → **Private network** → Turn off (for testing only).

---

## 6. Quick Checklist

| Item | Check |
|------|--------|
| Backend `.env` | `HOST=0.0.0.0` |
| Frontend `.env` | `HOST=0.0.0.0`, `DANGEROUSLY_DISABLE_HOST_CHECK=true` |
| Frontend `.env` | `REACT_APP_API_URL=http://YOUR_IP:5000/api` |
| Firewall | Ports 3001 and 5000 allowed for Node.js |
| Same network | Computer and mobile on same Wi‑Fi |

---

## 7. Verify

1. Restart backend and frontend.
2. On your computer’s Chrome: open `http://10.140.203.216:3001`.
3. On your phone: open the same URL (same Wi‑Fi as the computer).

If it still fails, check the backend terminal for errors and confirm the firewall rules are active.
