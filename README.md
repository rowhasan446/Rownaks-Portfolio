# Portfolio

Next.js (JSX), Node.js, three.js and MongoDB. Everything on the site is edited from the admin panel.

## Run it on this computer

```powershell
npm install
npm run admin:setup
npm run dev
```

`admin:setup` asks you to choose a password. Use one that you don't use anywhere else. The site opens at http://localhost:3010. Without a database it saves to the `.data` folder.

## The admin panel

Go to `/admin`, or search for `sudo` in the project search box. Sign in with your password. After 6 tries, sign-in is blocked for 15 minutes.

- Add, edit, reorder, hide or delete projects, research, experience, education, certificates and skills.
- Upload pictures and PDFs up to 4 MB each.
- Read messages from the contact form. They are not emailed to you, so check the panel.
- **Site text** holds your name, introduction, portrait, résumé and contact details.

Signing in lasts 12 hours, or 30 days if you tick "Trust this device". "Sign out all devices" ends both.

Forgot your password? Run `npm run admin:setup` again and replace `ADMIN_PASSWORD_HASH` wherever the site is hosted. That signs out every device.

## Put it online

1. Create a free cluster at MongoDB Atlas. Add a database user, and allow access from anywhere (`0.0.0.0/0`) under Network Access, because Vercel has no fixed address.
2. Put the connection string in `.env.local` as `MONGODB_URI`, then run `npm run db:check`.
3. Push the project to GitHub and import it in Vercel.
4. In Vercel, add `MONGODB_URI`, `ADMIN_PASSWORD_HASH` and `SITE_URL` (your address, starting with https://). Deploy.

The first visit copies `lib/seed.js` into the empty database. After that the file is ignored. Changes saved in `.data` on your computer are not copied online, but once `MONGODB_URI` is in `.env.local`, your computer and the live site edit the same content.

## Checks

```powershell
npm test
npm run build
npm run test:site
```

`test:site` starts the built site with a throwaway login and checks login, blocked requests, editing, uploads and messages.

## Where things are

- `components/`: the page sections, and `components/admin/` for the panel
- `lib/opening.js`: the opening animation. It plays once per visit; add `?intro` to the address to see it again
- `#loader` in `app/site.css`: the short animation on every other page load
- `lib/three/`: the cabinet, console and portrait
- `lib/fields.js`: which fields each kind of entry has. The form and the server checks both come from it.
- `lib/auth.js`, `lib/validate.js`, `lib/db.js`: login, input checks and storage
