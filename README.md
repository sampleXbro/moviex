# Moviex

A Russian-language Next.js movie catalog. Browse [Moviex](https://moviex-black-six.vercel.app/), search for a title, open its details and save favorites.

## Development

Use Node.js 24+ and npm. Run `npm ci`, then `npm run dev` and open [localhost:3000](http://localhost:3000). Run `npm run check` for unit tests, type checking and a production build. Install Chromium once with `npx playwright install --only-shell chromium`. After building, `npm run test:integration` starts a temporary server and checks the public routes and client-side movie navigation without credentials. Use `npm start` to serve the build.

## Data and accounts

- Put a TMDB v3 API key in `TMDB_API_KEY` or a read access token in `TMDB_READ_TOKEN` in `.env.local`. The token takes precedence. Do not use a public environment variable or pass keys as Docker build arguments.
- Movie and list pages render on demand. Live results refresh hourly. When no credential is set or TMDB fails, browsing and search use a labeled 24-film collection. Its order is editorial and ratings are snapshots. A missing live title returns 404.
- Signed-out favorites are local to the current browser. TMDB sign-in uses an approval redirect with a browser-bound request token and an HTTP-only session cookie. Account favorites stay separate. Sign out to return to the local list. Registration takes place on TMDB.
- Vercel runs the Next.js preset with the repository root as the project root. Set the server credential in Preview and Production. Redeploy after changing variables. The production branch is `master`. Update `public/robots.txt` if changing the production domain.
- For Docker, export the variable in the runtime environment before using `./build_and_run_moviex_docker.sh`.

## Movie details

Moviex requests similar films, recommendations and video references together with the TMDB detail record. It ranks both lists by shared genres and shows up to ten distinct films. When no suggestions are available, it ranks the local collection instead.

Video availability is checked in the viewer’s browser when the video section approaches the viewport. Each batch checks YouTube oEmbed and cues matching IDs in a single non-playing, privacy-enhanced iframe. Only cued videos with a positive duration are listed. Playback starts on selection. A subsequent player error removes that video and suppresses it in the tab for five minutes. YouTube can still enforce sign-in, age or region restrictions at playback time.

## Credits

Movie data and images courtesy of [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
