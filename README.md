# Alok — portfolio

Next.js (App Router) site with a small admin panel for projects.

- `/` is the full one-page experience: the 3D chip, project library, about, reviews, FAQ and footer.
  It now has a **Now building** card that shows the project you mark as "Building now".
- `/projects` lists every published project.
- `/projects/<name>` is each project's own page, with its video, links and write-up.
- `/admin` is where you add, edit, reorder, hide or delete projects. It's password protected.

## Deploy on Vercel (one time)

1. **Put the code on GitHub.** Unzip, then `git init`, commit and push to a new repo.
   Or deploy straight from the folder with `npx vercel`.
2. **Import it in Vercel** (vercel.com → Add New → Project). The framework is detected as Next.js. Keep the defaults.
3. **Set two environment variables** (Project → Settings → Environment Variables):
   - `ADMIN_PASSWORD`: the password for `/admin`
   - `SESSION_SECRET`: any long random string (32+ characters)
4. **Connect a database:** Project → Storage → Create → **Neon** (Postgres) → connect it to the project.
   This adds `DATABASE_URL` for you. The table is created and seeded with APEX and Mario Gaming Café on first visit.
5. **Connect file storage for videos:** Project → Storage → Create → **Blob** → connect it.
   This adds `BLOB_READ_WRITE_TOKEN`.
6. **Redeploy** (Deployments → ⋯ → Redeploy) so the new variables are picked up.

Then open `https://your-site.vercel.app/admin` and sign in.

Before steps 4 and 5 are done, the site still works and shows the two starter projects. The admin panel tells you what's missing.

## Adding a project (no code)

`/admin` → **New project**:

- **Basics:** name, short description, optional full write-up, category label, shelf filter, year, tags and page address.
- **Video & poster:**
  - Upload an MP4 (up to 500 MB). It goes straight to Vercel Blob.
  - A poster frame is grabbed from the video automatically. You can also upload your own image.
- **Links:** live preview, GitHub, docs. Empty ones don't show up anywhere.
- **Look on the shelf:** spine and sleeve colour, with a live preview. Tick "dark text" for light colours.
- **Status:**
  - **Shipped**, or **Building now**, with an optional progress % and a "what I'm doing right now" line.
  - The most recently saved "Building now" project is the one shown in the home page's Now building card.
- **Visible on the site:** untick it to hide a project without deleting it.

Use the ↑ ↓ arrows on the admin list to set the order on the shelf and the projects page.

## Adding a page

Every folder in `app/(site)/` becomes a page with the shared nav and footer:

```
app/(site)/uses/page.tsx   →  /uses
```

```tsx
export const metadata = { title: 'Uses' };
export default function Page() {
  return <div className="pd"><p className="k">Setup</p><h1>Uses.</h1></div>;
}
```

Shared styles live in `app/(site)/site.css`. To add a link to the nav, edit `components/SiteNav.tsx`.
For a link on the home page nav, edit `src/home/home.html`.

## Run locally

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Without `DATABASE_URL` it runs read-only with the starter projects.

To edit locally, point `DATABASE_URL` at either:
- your Neon database (copy it from Vercel), or
- a local Postgres (`postgres://user@localhost:5432/db`), which uses a normal Postgres connection.

Uploads need `BLOB_READ_WRITE_TOKEN` (copy it from Vercel).

## Where things are

| Path | What |
|---|---|
| `src/home/home.html` | Home page markup (hero, library, about, reviews, FAQ, footer) |
| `app/(home)/home.css` | Home page styles |
| `src/home/js/*.js` | Home animations: `hero` (3D chip), `projects` (library), `flow` (smooth scroll, veins), `about`, `reviews`, `finale` (FAQ and footer) |
| `app/(site)/` | All other pages (projects index and project pages) |
| `app/admin/` | Admin panel |
| `app/api/admin/` | Admin API (login, CRUD, reorder, upload) |
| `lib/projects.ts` | Database queries and validation |
| `lib/seed.ts` | The starter projects |
| `public/media`, `public/img` | APEX video, background video, about-section images |
