# Project: birthday-reminder

## Goal

On someone's birthday, remind Fabian on his iPhone every hour from 8:00 until he taps Done for that person.

## Behavior

- Birthdays come from his Google Calendar. The same person listed twice counts once.
- First reminder at 8:00, then one per hour, the last at 23:00.
- Each person has their own reminder and their own Done. Done for one person does not stop the others.
- Tapping the notification opens a page with a Done button. Opening the page alone never marks anything as done.
- It works while the MacBook is asleep.

## Chosen approach

- A small Cloudflare Worker, `birthday-reminder`, with an hourly schedule and a small store for who is done.
- A Mac job sends the birthdays of the next 12 months to the Worker, which keeps them by day and month. Google's secret iCal feed was rejected: checked on 2026-12-25, it leaves out these birthday events.
- Notifications are sent only through the `phone-notifications` project, with `project: "birthday-reminder"`. Its `PROJECT.md` defines the contract.

## Privacy

This repository is public. Names, birth dates, calendar addresses and tokens never go in it, including in tests, reports and screenshots. Use invented people there.
