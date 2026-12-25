<img src="logo.png" width="80" alt="Birthday Reminder logo">

# Birthday Reminder

Hourly iPhone birthday reminders until you tap Done.

See [PROJECT.md](PROJECT.md) and [HISTORY.md](HISTORY.md).

## How it works

- `bin/sync.js` runs on the Mac three times a day. It reads the next 12 months of the calendar through Orca and sends the birthdays to the Worker, which keeps them.
- `worker.js` runs on Cloudflare every hour. From 8:00 to 23:00 it sends one notification per person who is not done yet, through `phone-notifications`.
- The link in the notification opens a page with a Done button.

## Commands

| What | Command |
|---|---|
| Test | `npm test` |
| Deploy | `npx wrangler deploy` |
| Install the Mac job | `bin/install-sync.sh` |
| Count the birthdays, send nothing | `node --env-file=$HOME/.config/birthday-reminder/env bin/sync.js --dry-run` |

## Settings

- Time zone: `TIME_ZONE` in `wrangler.jsonc`, then deploy.
- `~/.config/birthday-reminder/env` on the Mac: `SYNC_TOKEN`, and `OWNER_NAME` so your own birthday is skipped.
- Worker secrets: `SYNC_TOKEN` (same value) and `SEND_TOKEN` (from `phone-notifications`).
