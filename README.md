# Linturo Music

The React/Vite site at [linturomusic.com](https://linturomusic.com). This repo
contains the music, sets, live, booking and beats UI. The [shop](https://linturodesigns.com/shop)
and [Studio](https://linturostudio.com) are independently deployed sites.

## Run locally

Use Node 22.12+ and npm. No sibling checkout is required.

```sh
npm ci --legacy-peer-deps
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). In the combined
Linturo workspace the Music task sets `VITE_DESIGNS_ORIGIN` to the local shop.
Otherwise the Shop link opens production. Site navigation does not change
where live, analytics or media requests go.

- `src/App.jsx` defines routes; `src/components/SiteNav.jsx` owns navigation.
- `src/index.css` and `tailwind.config.js` define the visual theme.
- `src/lib/` contains frontend integrations. `lambda/` contains separately
  deployed server code.
- `npm run lint`, `npm run build` and `npm run preview` check the site locally.

## Release

Pushing `main` triggers AWS Amplify Hosting. [amplify.yml](amplify.yml) builds
with `npm run build` and publishes `dist/`. Check the job for the intended
commit, then verify the homepage, `/sets`, `/live` and Shop link on the
public domain. Revert the release commit on `main` to restore the previous
source. The frontend build does not deploy Lambda or upload media.

This is a public repository. Keep private configuration outside the repo
or in ignored `.env.local` files. Treat every `VITE_*` value as public:
Vite can embed it in the browser bundle. Never commit keys or passwords.
