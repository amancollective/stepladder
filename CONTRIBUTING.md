# Contributing to Stepladder

Thanks for helping. Stepladder helps people put their real experience forward. Changes that keep it honest (nothing made up, nothing sent without the person) are the easiest to accept.

## Before you start

- **Bugs:** open an issue with the "Something's broken" form. Say what you did, what you expected and what you saw.
- **Ideas:** open an issue with the "Idea" form before writing code, so we can agree on the shape first.
- **Small fixes** (typos, docs, a clear bug) can go straight to a pull request.

## Working on the code

You need [Node.js](https://nodejs.org) 22 or newer. There's nothing to install from npm: the extension uses only what comes with the browser, and the scripts only what comes with Node.

```bash
npm test        # run the tests (they use a pretend AI service)
npm run build   # after changing extension/, copy it into the demo on the website
npm run pack    # make dist/stepladder.zip, for the Chrome Web Store or to share
```

How it fits together:

| Path | What it does |
| --- | --- |
| `extension/manifest.json` | What the extension is and the permissions it asks for. |
| `extension/panel.html` | The side panel beside a job post: read it, fit your resume, fill the form, track it. |
| `extension/app.html` | The full page: your applications, your resume and settings. |
| `extension/lib/core.js` | Fitting a resume (and checking the AI kept to your real experience), the tracker, and matching form fields. |
| `extension/lib/ai.js` | Asks Claude or OpenAI, with your key, for the fit and the cover letter. |
| `extension/lib/fill.js` | Fills an application form's basic fields for you to check. It never submits. |
| `extension/lib/export.js` | Your fitted resume as a PDF or a Word file. |
| `site/` | The website and the demo, which runs the extension's own pages with made-up data. |
| `test/` | Tests using Node's built-in test runner, a pretend browser and a pretend AI service. |

## Guidelines

- **Only real experience.** Every suggestion points back to a line of the person's resume, and anything new, like a number, is flagged.
- **Never submits.** Stepladder fills fields and drafts text. The person checks and sends.
- **Few permissions.** It reads a page only when asked, and asks for a site's permission the first time.
- **Plain language.** Messages and docs are read by people who aren't developers. Say what to do, not what went wrong inside.
- Add or update tests with your change, and run `npm test` before opening a pull request.

## Pull requests

Keep each one to a single change, describe what someone would see before and after, and add a screenshot for anything visual.

By contributing, you agree that your contribution is licensed under the [MIT licence](LICENSE).

## Be kind

Assume good intent, keep feedback about the work, and help newcomers. Harassment of any kind isn't welcome here.
