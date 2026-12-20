# BodhiTcg

Football jersey showroom in Dutch and English. The full setup guide is added in the last stage.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit tests
pnpm typecheck
pnpm lint
pnpm build

# These use .env.local (copy .env.example)
pnpm db:push         # apply new database migrations
pnpm db:types        # regenerate the database types
pnpm seed            # add sample jerseys; add --remove to delete them again
pnpm test:db         # check the access rules on the real database
```

To open the site on a phone: connect it to the same wifi as the computer, run `pnpm dev` and
open the "Network" address it prints. Use `pnpm dev` for this, not `pnpm start`: the admin login
of the finished site only works over https.
