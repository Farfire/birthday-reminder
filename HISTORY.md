# History

## Index
| # | What | Date | Result | Status | Report |
|---|---|---|---|---|---|
| 1 | First version | 2026-12-25 | Live, 38 birthdays loaded; one real test notification accepted | Live | [Report](reports/2026-12-25_first-version.md) |

## Log
- **2026-12-25 20:29** | Created the public repository and settled the goal and approach. Next step: build and deploy the first version. [PROJECT.md](PROJECT.md)
- **2026-12-25 21:20** | Built and deployed the first version: hourly Worker, Done page, Mac job for the calendar. Google's secret iCal feed leaves out most birthdays, so the Mac job was chosen. It found 36 people, then 38 after two new calendar entries. All 8 tests pass and the Done page works live at iPhone size. One real notification for an invented person was accepted. The public history was rewritten once, with approval, to remove a private detail from a test. Next step: confirm on the iPhone. [Report](reports/2026-12-25_first-version.md)
- **2026-12-26 00:53** | Shorter reminder, written like a text message. 8 of 8 tests pass. [PROJECT.md](PROJECT.md)
- **2026-12-26 09:40** | Project logo now has a brighter purple background, to stand apart from the blue logos. Same file as in `phone-notifications`. [Logo](logo.png)
- **2026-12-26 11:10** | The Done button reacts to the pointer and shrinks when pressed; no grey text. 8 of 8 tests pass, checked in light and dark. [Page](page.js)
