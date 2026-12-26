const escape = text => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const page = (title, body, status = 200) => new Response(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${title}</title>
<style>
  :root { --back: #fff; --text: #1c1c1e; --button: #0a5c36; --label: #fff; }
  @media (prefers-color-scheme: dark) { :root { --back: #111113; --text: #f5f5f7; --button: #7ddba3; --label: #08331d; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100dvh; display: flex; flex-direction: column; background: var(--back); color: var(--text);
    font: 1.125rem/1.45 -apple-system, system-ui, sans-serif;
    padding: max(2rem, env(safe-area-inset-top)) 1.5rem max(2rem, env(safe-area-inset-bottom)); }
  main { flex: 1; display: flex; flex-direction: column; justify-content: center; width: 100%; max-width: 30rem; margin: 0 auto; }
  h1 { font-size: 2.125rem; line-height: 1.15; margin: 0 0 .75rem; text-wrap: balance; overflow-wrap: anywhere; }
  p { margin: 0; }
  form { margin-top: 2.5rem; }
  button { width: 100%; min-height: 5rem; border: 0; border-radius: 1rem; background: var(--button); color: var(--label); font: inherit; font-size: 1.5rem; font-weight: 600; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: scale .18s cubic-bezier(.23, 1, .32, 1), opacity .15s ease-out; }
  @media (hover: hover) and (pointer: fine) { button:hover { opacity: .9; transition-duration: .18s, .04s; } }
  button:active { scale: .97; opacity: .8; transition-duration: .06s, 0s; }
  @media (prefers-reduced-motion: reduce) { button:active { scale: none; } }
  button:focus-visible { outline: 3px solid var(--text); outline-offset: 3px; }
</style>
<main>${body}</main>
</html>`, {
  status,
  headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  },
});

export const reminderPage = ({ name, done }) => done
  ? page('Done', `<h1>Done</h1><p>No more reminders for ${escape(name)} today.</p>`)
  : page('Birthday reminder', `<h1>Wish ${escape(name)} a happy birthday</h1><p>You get a reminder every hour until you press Done.</p><form method="post"><button>Done</button></form>`);

export const endedPage = () => page('Reminder ended', '<h1>This reminder has ended</h1><p>Each link works only on the day of the birthday.</p>', 404);
