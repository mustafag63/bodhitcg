# BodhiTcg

A showroom for Pokémon trading cards in Dutch and English: single cards, graded cards and sealed
products. There is no cart or checkout. Visitors ask about a product through WhatsApp or Instagram.
Everything on the site is managed from `/admin`, which works on a phone.

- [How to use the admin](#how-to-use-the-admin) for the owner
- [Setup](#setup) and [Deploy to Vercel](#deploy-to-vercel) for whoever installs the site
- [For developers](#for-developers)

---

## How to use the admin

Go to your website address with `/admin` behind it and enter your password. You stay logged in for
30 days on that phone. Tip: add the page to your home screen, then it opens like an app.

You can also tap **Sign in** (Dutch: **Inloggen**) at the bottom of the website. You can hide that link
under **Footer**.

When you are logged in, a dark bar at the top of the website says **Admin mode**. It takes you to the
admin panel, adds a product, edits the product you are looking at, or logs you out. There are also
**Edit** buttons next to each part of the page. Visitors never see any of this.

In the admin, **View site** and **Log out** are always at the top of the screen.

### Add a product

1. Tap **Add** at the bottom of the screen.
2. Choose what it is: a single card, a graded card or a sealed product. The form changes with it.
3. Tap **Find card** and type the name and number, such as `charizard 199/165`. Choose the right
   card, and the name, number, set and rarity are filled in. Check them. It never adds photos.
4. Add your own photos. The first one is the cover. Drag a photo to change the order.
5. Enter the price. Leave it empty to show "Price on request". For a sale, also enter the sale price.
6. Tap **Save**. The product is online right away.

Do you have the same card twice in the same condition? Use one product and set the stock to 2. Is
the condition different? Tap the three dots next to the product, then **Duplicate**, and change the copy.

### Sold or reserved

Do this in the **Products** list, without opening the product:

- **Sold one** takes one off the stock. At zero, the product shows as SOLD. The **−** and **+** buttons
  correct the stock.
- Tap the three dots, then **Reserve one for a customer**, to keep one apart. It is not sold yet, but
  others can't count on it. When everything is reserved, the product shows RESERVED.
- Later, tap the three dots again: **Reserved one is sold** when the customer pays, or **Cancel one
  reservation** when they change their mind.

Made a mistake? Tap **Undo** in the message that appears. Tick several products to change them all at
once.

### Share a product

Open the product on your website and share the link in WhatsApp or Instagram. The photo, name and
price show up by themselves. WhatsApp remembers a preview for a while, so a new price can take
some time to appear in a link you shared before.

### Change the website

| You want to | Go to |
| --- | --- |
| Change the big pictures, or the order of the homepage | **Homepage** |
| Show a message above the menu | **Homepage**, Announcement bar |
| Add a set or a category, or put it on the homepage | **Categories** |
| Change the choices in the form, such as rarity or condition | **Lists** |
| Change the links at the top | **Menu** |
| Change the bottom of the page, the disclaimer or your TikTok link | **Footer** |
| Write a page, such as About us or Privacy | **Pages** |
| Change the name, logo, color or font | **Branding** |
| Change your WhatsApp, Instagram, email or the ready-made message | **Contact** |
| Get something back that you deleted | **Trash** (for 30 days) |

Good to know:

- On a phone, some of these are under **More**.
- Drag the six dots to change an order. Switches save right away. Everything else needs **Save**.
- English is optional. When you leave it empty, visitors see the Dutch text.
- Empty parts are hidden, so nothing looks unfinished.
- A new page is online, but people only find it once you add it to the **Menu** or **Footer**.
- To link to a filtered list, such as all PSA 10 cards: open **All cards** on the website, choose the
  filters, copy the address and paste it under "A filtered list".

### Something is wrong

- **Forgot the password?** The person who installed the site can set a new one in Vercel.
- **"Too many attempts"?** Wait 15 minutes.
- **No WhatsApp or Instagram button?** Fill in your number or name under **Contact**.
- **A photo won't upload?** Check your connection and try again. If one photo keeps failing, take a
  screenshot of it and upload that.

---

## Setup

You need Node.js 22 or newer, [pnpm](https://pnpm.io) and a free [Supabase](https://supabase.com) project
in a European region.

1. Install: `pnpm install`
2. Copy `.env.example` to `.env.local` and fill it in. The file explains where to find each value.
3. Create the tables and starter content: `pnpm db:push`
4. Optional: add sample products with `pnpm seed`. Remove them again with `pnpm seed --remove`.
5. Start: `pnpm dev`, then open http://localhost:3000 and http://localhost:3000/admin

To see it on a phone, connect the phone to the same wifi and open the "Network" address that
`pnpm dev` prints. Use `pnpm dev` for this, not `pnpm start`: the admin login of the finished site
only works over https.

Your computer and the live site use the same database when they have the same keys. A change on one
shows on the other, though the other can take up to an hour to notice.

## Deploy to Vercel

1. Put the code in a **private** GitHub repository.
2. In Vercel, choose **Add New**, **Project**, and import the repository. Keep the suggested settings.
3. Before you press Deploy, add these environment variables for **Production**. Mark them as sensitive.

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | same as in `.env.local` |
   | `SUPABASE_PUBLISHABLE_KEY` | same as in `.env.local` |
   | `SUPABASE_SECRET_KEY` | same as in `.env.local` |
   | `ADMIN_PASSWORD` | a long passphrase, such as five random words |
   | `SESSION_SECRET` | a new one: `openssl rand -base64 32` |

   Never add `SUPABASE_DB_URL`. It is only for your own computer.
4. Press **Deploy**. Then open the address with `/admin` behind it and log in.
5. Under **Schedules**, run `cleanup` once to check that it works. It empties the trash every night.
6. Your own domain: add it under **Settings, Domains**, set `SITE_URL` to it (such as
   `https://www.example.com`) and deploy again, so shared links use it.

Environment variables only count from the next deployment. After changing one, open **Deployments** and
choose **Redeploy**. A new `ADMIN_PASSWORD` or `SESSION_SECRET` logs everyone out.

Vercel's free Hobby plan is for personal, non-commercial use. Move to Pro before going live.

`vercel.json` runs the server in Dublin (`dub1`), next to a Supabase project in Ireland (`eu-west-1`).
Change it if your database is somewhere else.

---

## For developers

Next.js 16 (App Router, Cache Components), Tailwind, Supabase, next-intl.

```bash
pnpm dev / build / start
pnpm lint
pnpm typecheck
pnpm test            # unit and security tests
pnpm test:db         # access rules, on the database in .env.local
pnpm db:push         # apply new migrations from supabase/migrations
pnpm db:types        # regenerate the database types
```

| Folder | What |
| --- | --- |
| `src/app/[locale]` | public site, `/nl` and `/en` |
| `src/app/admin` | admin, separate layout |
| `src/actions` | server actions, the only way to write |
| `src/lib` | shared rules. `catalog.ts` has what a product is, `admin-input.ts` checks all input |
| `messages` | fixed labels. All other text comes from the database |

**Security.** Visitors can only read rows that are online (row level security). All writes go through
server actions wrapped in `adminAction`, which checks the session first and uses the secret key on the
server. Login attempts are limited per address and for the whole site. `tests/security.test.ts` fails
when a new admin page or action forgets the check.

**Caching.** Public pages are cached and refreshed by every admin action. A change made directly in
the database shows up within an hour.

**Find card** uses the free [TCGdex](https://tcgdex.dev) API, for text only and never for pictures. When
it is down, the form can still be filled in by hand.

The oldest migrations still mention football jerseys. The site started as that, and migrations that
already ran are never edited.
