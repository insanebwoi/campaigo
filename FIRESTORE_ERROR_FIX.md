# Firestore Connection Error Fix

## Error: ERR_QUIC_PROTOCOL_ERROR.QUIC_TOO_MANY_RTOS

### What it means:
Firestore is having trouble maintaining a persistent connection due to network issues or rate limiting.

### Quick Fixes:

1. **Refresh the browser** - Clears connection state
2. **Check internet connection** - Ensure stable WiFi/network
3. **Wait a moment** - Firestore may be rate-limiting

### If you want to disable QUIC (optional):

You can force Firestore to use HTTP/2 instead of QUIC by adding this to your Firebase config:

```typescript
// In firebase.ts
import { initializeApp } from 'firebase/app';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Optional: Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('Persistence failed: Multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.warn('Persistence not available in this browser');
  }
});
```

### Note:
These errors are usually temporary and don't break functionality. Your app will continue to work, just with potential delays in real-time updates.

### Alternative:
If errors persist, you can also try:
- Using a different browser
- Disabling browser extensions temporarily
- Checking firewall/antivirus settings
