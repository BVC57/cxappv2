# CouponX Deployment Guide

This document outlines the steps to build and deploy the CouponX application for testing (APK) and production (Google Play Store AAB).

## Prerequisites
- Node.js installed
- Expo CLI (`npm install -g eas-cli`)
- Google Play Developer Console account

## Step 1: Install EAS CLI and Login
First, install the EAS CLI globally and log in to your Expo account:
```bash
npm install -g eas-cli
eas login
```

## Step 2: Build the Testing APK (Preview)
To generate an APK file that you can directly install on your Android device for testing, run:
```bash
npm run build:apk
```
Wait for the build to finish. EAS will provide a direct download link for the `.apk` file.

## Step 3: Build the Production App Bundle (AAB)
To generate the `.aab` file required by the Google Play Store, run:
```bash
npm run build:aab
```
EAS will generate an Android App Bundle.

## Step 4: Upload to Google Play Console
1. Go to the [Google Play Console](https://play.google.com/console).
2. Select your app "CouponX".
3. Navigate to **Production** -> **Create new release**.
4. Upload the generated `.aab` file.
5. Provide release notes and complete the Data Safety questionnaire (using the generated policies).
6. Submit for review!
