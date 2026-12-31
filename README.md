# CineDeck

CineDeck is the installable WebAR scanner for Cinema Deck, a cinema-themed deck of playing cards. The first prototype uses F04 (2001: A Space Odyssey).

[Open CineDeck](https://cinema-deck-ar-2001.rocky-swift-5190.chatgpt.site/)

## Install on your phone
- iOS: open CineDeck in Safari, Share → Add to Home Screen → Open as Web App.
- Android: open in Chrome and choose Install app / Add to Home Screen.
- Launch the CineDeck icon, allow camera access and point at the complete card. The artwork animates continuously while recognized, without scanning a QR code each time.

## Development
This repository contains the app source and assets. GitHub Pages is disabled. The currently published PWA uses the link above; it requires HTTPS for camera access. For local desktop development, serve this directory with `python -m http.server 8000` and open `http://localhost:8000`.

GPU-rendered effects; camera processing stays local to the browser. The included A4 print proof points to the public scanner. The target image is independent of the QR or URL. Third-party engine licenses are included in `vendor/`. No third-party artwork reuse license is granted by this README.
