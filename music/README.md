# PARALLEL — Music by Asad

A lightweight, responsive public listening page. No accounts, database, or paid audio service required for the first version.

## Publish a new Suno song (daily workflow)
1. Export/download the finished song from Suno as an MP3.
2. Put the MP3 in `music/tracks/` (create the folder on the first upload). Use a short filename, e.g. `venomous-trip.mp3`.
3. Open `music/songs.js` and add a new object at the top of `window.SONGS`:

```js
{ title: "VENOMOUS TRIP", artist: "ASAD PARALLEL", date: "2026-12-27", audio: "tracks/venomous-trip.mp3", tag: "NEW RELEASE" },
```

4. Commit and push both files to the repository's `main` branch. Vercel automatically redeploys the site.
5. Share the public Vercel URL.

Optional artwork: add an image to `music/tracks/` and set `cover: "tracks/cover-name.jpg"` on that song object.

## Notes
- This first release is a public listening catalogue only. No login, uploads dashboard, comments, likes, or payments yet.
- Audio files are served directly from the site. Keep MP3 sizes reasonable; for a large catalogue, move audio to object storage/CDN later.
- All songs are public. Only add music and artwork you have the right to publish.
