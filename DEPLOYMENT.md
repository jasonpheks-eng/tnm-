# MobiWallet Malawi — Firebase Setup & Deployment Guide

## 1. Firebase Configuration
Firebase Authentication (Google Login) and Cloud Firestore are configured via `/firebase-applet-config.json` (`firestoreDatabaseId` explicitly bound to the provisioned Enterprise Firestore instance).

When signed out or offline, the app also supports an isolated browser-local **DEMO** session with salted SHA-256 Demo PIN verification and MWK ledger simulation.

## 2. Firestore Blueprint & Security Rules
- `/firebase-blueprint.json`: Defines all entities and Firestore collection paths.
- `/firestore.rules`: Enforces verified authentication, owner/PII isolation, schema & length validation, server timestamps (`request.time`), terminal state locking, and admin RBAC via `/admins/{uid}` and verified bootstrap admin email.
- Lint rules locally with:
```bash
npx eslint firestore.rules
```

## 3. Local Development
```bash
npm install
npm run dev
```

## 4. Deployment
1. Build with `npm run build` (Output directory: `dist`).
2. Deploy `firestore.rules` to your Firebase project before publishing.

## 5. External Integrations Pending Authorisation
All financial operations in this application operate strictly in a **DEMO** sandbox until authorised production partnerships and server-side gateways are connected:
- **Malawi Telco USSD / Core Billing**: Airtime top-ups, bundle provisioning, Yanga dynamic tariffs, Pasavute advance recovery.
- **National Payment Switch & Bank Rails**: Real MWK interbank transfers and mobile-money interoperability.
- **Utilities & Merchants**: Live ESCOM prepaid token vending, Water Board account validation, DStv/GOtv bouquet activation, and merchant QR settlement.
