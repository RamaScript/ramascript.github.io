# Privacy-First Android Engineering: Lessons from Brain Rot Meter, MirrorPop, and Shake Torch
> https://ramascript.com/blog/building-zero-data-android-apps-accessibility-camera-sensors/

- Author: Ramanand Kumar (RamaScript)
- Category: Mobile Engineering
- Published: 2026-10-20 | Updated: 2026-12-08 | Word count: 274
- Tags: Android, Flutter, Privacy, Google Play, Accessibility API, Sensors

Inside the architecture of three privacy-first Android utilities built without user accounts or cloud tracking: Accessibility API reel counting, lock-screen camera preview, and sub-700ms accelerometer gesture detection.

## Why Privacy-First Utilities Stand Out on Google Play
Simple mobile utilities often fail user trust by demanding sign-ups, analytics SDKs, or cloud permissions they do not need. Across Brain Rot Meter, MirrorPop, and Shake Torch, the core architectural constraint was simple: solve one focused daily problem completely on-device with zero account creation and zero personal data collection.

## Brain Rot Meter: Real-Time Short-Form Video Tracking via Accessibility API
Brain Rot Meter tracks how many short-form videos (Reels and Shorts) a user watches each day, pairing platform-specific stats and a floating overlay with a dynamic brain mascot. Because Android restricts cross-app inspection for good reason, the implementation uses Android's Accessibility API strictly to detect vertical short-video scroll transitions—keeping all counts locally on-device with transparent user consent.

## MirrorPop: Instant Lock-Screen Front Camera Preview Without Cloud Storage
MirrorPop gives users a fast front-camera mirror and quick selfie check right from a locked screen state. The engineering focus went into fast camera lifecycle initialization, clean surface disposal when locking or switching apps, and strict zero-cloud handling so frames never leave the user's device.

## Shake Torch: Gravity-Filtered Accelerometer Detection Under 700ms
A flashlight shortcut is only useful if it triggers instantly when needed and stays silent in your pocket. Shake Torch separates linear acceleration from gravity to detect an intentional wrist shake in under 700ms—even with the screen off—while combining proximity/pocket checks and user-tunable sensitivity thresholds to avoid false battery drain.
