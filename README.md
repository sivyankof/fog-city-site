# Fog City — website

Home, privacy policy, support and profile deletion pages of the mobile game Fog City («Туман города»), in English and Russian.

Live at https://sivyankof.github.io/fog-city-site/ · the game: [App Store](https://apps.apple.com/app/fog-city-walk-explore/id6848299223)

- [Privacy policy](https://sivyankof.github.io/fog-city-site/privacy.html)
- [Support](https://sivyankof.github.io/fog-city-site/support.html)
- [Delete your profile and data](https://sivyankof.github.io/fog-city-site/delete.html)

The home page (`site/index.html`, `site/home/`) is edited by hand. The texts of the other pages are in `src/`. `python3 src/build.py YYYY-MM-DD` builds them into `site/`; the date is when the privacy policy takes effect. A push to `main` that changes `site/` deploys them to GitHub Pages. The App Store badges (`site/img/app-store-*.svg`) are Apple's artwork, unmodified; follow Apple's marketing guidelines. Fonts: Manrope and Unbounded, SIL Open Font License (`site/fonts/`). Home page map: OpenFreeMap, OpenMapTiles, © OpenStreetMap contributors; Earth: NASA Earth Observatory. The artwork belongs to the game and is not licensed for reuse.
