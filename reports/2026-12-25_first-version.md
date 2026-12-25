# First version of birthday-reminder

**Question:** does an hourly birthday reminder work unattended, from the calendar to the Done button?

## Calendar source

| Option | Result |
|---|---|
| Google's secret iCal feed | Rejected. Most birthdays in the calendar are missing from it: 36 of 38 matching titles |
| Mac job through Orca | Chosen. It ran under launchd (the macOS job scheduler) and sent 36 people |

- 38 yearly all-day titles were found in 2027. Two are the owner's own birthday and are skipped, which leaves 36 people. Two entries added to the calendar the same evening were picked up by the next sync (38).
- 2 January and 3 January 2027 have exactly one person each.
- Orca returns 20 events per page, which is why long listings seemed to stop early. The job follows every page.

## Checks

| Behavior | Evidence |
|---|---|
| Nothing at 7:00, reminders at 8:00, 9:00 and 10:00, none after Done | Fake clock, in `npm test` and in the local Worker with a fake sender |
| A second person on the same day is still reminded; nothing on the next day | Same |
| Someone listed twice is reminded once, "+1mois" entries are ignored; a repeated run is not sent twice; a failed send is tried again | `npm test` |
| Daylight saving, 29 February, New York time, reset for the next year | `npm test` |
| Hourly schedule | Real run on Cloudflare at 21:00 on 2026-12-25 |
| Sending through `phone-notifications` | Live: refused with 503 before the Bark key was set and not counted as sent, then accepted once, and not sent again one minute later in the same hour |
| Done page | Live at 390x844 in WebKit, light and dark, with an invented person. Opening it changed nothing; pressing the button did |

## Limits

- The push service accepted one real notification for an invented person. Whether it looks right on the iPhone still has to be confirmed there.
- A new birthday reaches the Worker only after the Mac has been awake with Orca running. Known birthdays keep working without the Mac, year after year.
- If the Mac job keeps failing, nothing warns about it. Its log is `~/Library/Logs/birthday-reminder-sync.log`.

## Run again

`npm test`, and the dry run in the [README](../README.md).
