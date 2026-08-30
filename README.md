# iLie

A rebuilt Expo-based mobile app for privately tracking patterns over time.

## What changed

- Replaced the 2017 React Native bootstrap with a current Expo + TypeScript app shell
- Removed the dead navigation flow and rebuilt the app as a working offline MVP
- Added local persistence with AsyncStorage so entries survive app restarts on your phone
- Added a dashboard, seven-day activity chart, and history view
- Updated the project so it can be tested quickly in Expo Go

## Run it tomorrow on your phone

1. Install dependencies:
   ```bash
   npm install
   ```
2. Install Expo Go on your phone.
3. Start the dev server with a tunnel:
   ```bash
   npx expo start --tunnel
   ```
4. Scan the QR code from the terminal or Expo web UI.

The app stores data locally on the device, so it works offline once loaded.

## Scripts

- `npm start` — start Expo
- `npm run android` — open on Android
- `npm run ios` — open on iOS / Expo Go
- `npm run web` — open in a browser
- `npm test` — run Jest
