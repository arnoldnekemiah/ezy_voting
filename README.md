# EzyAgric End of Year Awards 2026

Everyone votes for one colleague in each of three awards:

1. **The Game Changer Award**: delivered exceptional results, showed commitment, took initiative and contributed significantly to the company's growth.
2. **The People's Champion Award**: consistently supports colleagues, works well across departments and promotes teamwork and a positive culture.
3. **The EzyAgric Star Award**: embodies EzyAgric's values, has a positive attitude, takes ownership and inspires others.

Voting rules:
- You pick one colleague per award, and you must fill in all three.
- You can't vote for yourself.
- You can pick the same person for more than one award.
- Each pick can have an optional reason of up to 280 characters.
- You can change your votes until the organizer closes voting.
- Nobody, not even the organizer, sees who voted for whom.

- **Stack:** Next.js 16 (App Router), Tailwind CSS 4, Firebase Auth, Firestore via `firebase-admin`
- **Firebase project:** `ezyagric-secret-santa`. This is **shared with the Secret Santa app**, so people log in with their Secret Santa name and password.
- **Live site:** https://vote.ikondesoft.com (Vercel project `ezyagric-awards`; DNS on Cloudflare: CNAME `vote` → Vercel, DNS only). Use this rather than the `*.vercel.app` URL, which the office network's DNS blocks.

## How it works

| Piece | Where |
|---|---|
| People (same 20 as Secret Santa) and the organizer | `src/lib/participants.ts` |
| Awards, ballot validation, tally (tests in `awards.test.ts`) | `src/lib/awards.ts` |
| Public name list (who has voted, never for whom) | `src/app/api/participants/route.ts` |
| My votes: read and save | `src/app/api/ballot/route.ts` |
| Organizer API: status, open/close, reset login, clear votes | `src/app/api/admin/route.ts` |
| Organizer totals with anonymous reasons | `src/app/api/admin/results/route.ts` |
| Voting page | `/` → `src/components/AwardsApp.tsx`, `Ballot.tsx` |
| Organizer page | `/admin` → `src/components/AdminPanel.tsx` |
| Party reveal screen | `/reveal` → `src/components/RevealShow.tsx` |

- **Login:** each name maps to a hidden Firebase Auth email (`<name>@santa.ezyagric.app`), the same as Secret Santa. Someone who never registered for Santa can set a password here, and it then works for both apps.
- **Data:** a single Firestore doc, `awards/state`, holds `{ open, ballots: { [voterId]: { [awardId]: { nominee, reason? } } } }`. Saving runs in a transaction that rejects votes once voting is closed, and it replaces only the voter's own ballot. Santa's data (`draw/state`, `games/votes`) is never touched.
- **Security:** `firestore.rules` denies all browser access, and only the server reads or writes votes. The rules are Santa's; **don't deploy rules from this repo**, so you don't overwrite them.
- **Anonymity:** totals list reasons alphabetically, so their order doesn't reveal who wrote them. The public list only says who has voted.

## Local setup

```bash
npm install
cp .env.local.example .env.local   # then fill it in (same values as the Secret Santa app)
npm run dev                         # http://localhost:3000
npm test                            # award validation and tally tests
```

### Testing without touching real data

People use the live site with the real logins, so test against the Firebase emulators (needs Java). That way test logins and votes never reach the real project:

```bash
npm run emulators        # terminal 1: local Auth + Firestore
npm run dev:emulators    # terminal 2: the app wired to the emulators → http://localhost:3000
```

Anything you create there disappears when you stop the emulators.

### Environment variables

The same values as the Secret Santa app (same Firebase project):

| Name | Where to get it |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Firebase console → Project settings → Your apps → Web app config |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firebase console → Project settings → Service accounts → **Generate new private key**, then run `node scripts/env-from-service-account.mjs <downloaded.json>` |

**Never commit the service-account JSON or `.env.local`** (both are git-ignored).

## Deploy to Vercel

1. In this folder, run `npx vercel link` and pick the `ezyagric-awards` project.
2. Env vars are set in Vercel → Project → Settings → Environment Variables (Production). For `FIREBASE_PRIVATE_KEY`, paste the value **including** the `-----BEGIN…END-----` lines; either literal `\n` or real newlines work.
3. `npx vercel --prod`.
4. Domain: `vote.ikondesoft.com` is added to the project. In Cloudflare, the `vote` CNAME points to `cf490d9534c3dd38.vercel-dns-017.com` with the proxy **off** (grey cloud). `npx vercel domains verify vote.ikondesoft.com` shows the record Vercel expects.

`vercel.json` pins the framework to Next.js, because a project created from the CLI otherwise defaults to a static site and the build fails with "Output Directory public is empty".

## Running the awards (organizer: Juliet)

Only **Juliet** can open `/admin` and `/reveal`. She logs in with her Secret Santa name and password. The organizer list is `ADMIN_IDS` in `src/lib/participants.ts`.

1. **Before sharing the link,** Juliet logs in once to check that her password works. If any test votes were made, she uses **Clear all votes** in the danger zone.
2. **Share** https://vote.ikondesoft.com. Voting starts **open**. The organizer page shows who has voted, never for whom, so you can remind the rest.
3. **Forgot password:** **Reset** on someone's row deletes their login, logs them out (of Secret Santa too, since it's the same login) and lets them set a new password. **Their votes are kept.** Juliet can't reset her own login; Arnold can do that at https://santa.ikondesoft.com/admin.
4. **Totals** stay hidden until Juliet taps **Show totals**. They flag a tie for first place, and the reveal shows tied people as joint winners.
5. **Before the reveal,** tap **Close voting**. After that nobody can vote or change their votes; **Reopen voting** undoes it.
6. **At the party,** on the laptop connected to the projector, log in on `/admin`, then **Open the reveal screen**. For each award it shows the title, then "And the winner is…", then the winner with confetti, the vote count and up to 3 reasons. Use the buttons or the arrow keys, Space or Enter. The last screen shows all the winners.

Heads-up: Santa's **Reset everything** deletes every non-organizer login. Votes here are stored by name, so they survive; people just set a new password.
