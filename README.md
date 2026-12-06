# CouponX Mobile

React Native mobile app for the existing CouponX backend and user flows.

## Included user features

- OTP login and register
- Home dashboard
- Marketplace coupon browsing
- Coupon detail and mobile Razorpay checkout via WebView
- Sell coupon with screenshot upload
- Blog list and article detail
- Profile edit with avatar upload
- Orders
- Listed coupons
- Payments and wallet history
- Withdraw request
- Notifications
- Trust score
- Disputes and create dispute
- Settings
- Contact support
- Static info pages like About, FAQ, Privacy, Refund, Terms

## Setup

1. Install Node.js 18+.
2. Install Expo CLI if needed:

```bash
npm install -g expo
```

3. Go to the mobile folder:

```bash
cd mobile
```

4. Install dependencies:

```bash
npm install
```

5. Align Expo packages to SDK 54:

```bash
npx expo install --fix
```

6. Create an env file:

```bash
copy .env.example .env
```

7. Update `EXPO_PUBLIC_API_URL` in `.env` only if you need a local backend.

Default:

```env
EXPO_PUBLIC_API_URL=https://cxbackend-f4bq.onrender.com/api
```

Example for same Wi-Fi network with a local backend:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.20:5000/api
```

Do not use `localhost` on a physical phone. Use your computer's LAN IP.

If you use a physical phone with a local backend, do not use `localhost`. Set `EXPO_PUBLIC_API_URL` to your computer's LAN IP instead.

## Run the backend

From the repo root:

```bash
cd backend
npm install
npm run dev
```

If your backend uses a different script, run the script already used by this project.

Make sure the backend is reachable at `http://YOUR_IP:5000`.

## Run the mobile app

From `mobile/`:

```bash
npm start
```

`npm start` now uses Expo tunnel mode by default so the QR code works even when the phone is not reachable over your LAN.

If you specifically want same-network LAN mode:

```bash
npm run start:lan
```

If Metro cache causes issues after the SDK upgrade:

```bash
npm run start:clear
```

Then:

- press `a` for Android emulator
- press `i` for iOS simulator on macOS
- or scan the QR code with Expo Go

If Expo says a port is already in use, accept the next free port shown in the terminal and scan the new QR from that active Metro session only.

If Expo Go opens the app but API calls still fail:

- make sure the backend is running from `backend/`
- make sure the phone and computer are on the same Wi-Fi
- restart Expo after changing `.env`
- prefer `npm run start:clear`

If the QR still does not open the app on the phone, first confirm Expo Go is installed and then restart Metro with `npm run start:clear`.

## Notes

- Payment is handled through Razorpay checkout inside a WebView.
- Uploaded images use the existing backend `/uploads` static serving.
- The app shares the same API and database as the website.
