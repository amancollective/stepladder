<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/stepladder-logo-on-dark.svg">
    <img src="assets/brand/stepladder-logo.svg" alt="Stepladder" width="300">
  </picture>
</p>

<p align="center"><b>A resume fitted to every job, and every application in one place.</b><br>Stepladder is a browser extension for job hunting. On a job post, it shows which of the job's asks your resume already covers and suggests how to bring that experience forward. It drafts a cover letter, fills the basic fields of the application form for you to check, and keeps track of every application and follow-up. It never makes things up, and it never applies for you.</p>

<p align="center">
  <a href="https://amancollective.github.io/stepladder/app/try.html"><b>Try it on a job post</b></a> ·
  <a href="#install-it">Install it</a> ·
  <a href="#honest-by-design">Honest by design</a> ·
  <a href="#your-ai-key">Your AI key</a>
</p>

![A job post for a Store Operations Lead with Stepladder's side panel beside it: four of the six asks found in the resume, budget reporting and point-of-sale systems not in the experience, and a suggested change from "Managed a team at a busy café and handled stock" to "Led a team of 8 at a café serving around 400 customers a day, and ran its stock system", accepted.](docs/example.png)

## What it does

Rewriting your resume for each job takes an hour, so most people send the same one everywhere, even when their experience fits the job. Then the applications pile up in browser tabs and nobody remembers who to follow up with. Stepladder does the drafting and the tracking. You check it and send it.

1. **Read the job post.** On any job site, press the Stepladder button in your toolbar. A side panel opens beside the page. Choose **Read this job post**.
2. **Fit your resume.** Stepladder lists what the job asks for, and for each one, the line of your resume that shows it, or that it isn't in your experience. It suggests rewording a few lines to bring the right experience forward. Accept, edit or skip each one.
3. **Apply.** Download your fitted resume as a PDF or Word file, copy the cover letter draft, and press **Fill the form on this page** to put your name, email, phone, city, LinkedIn and website into the form's empty fields. Check everything, answer the rest, and send it yourself.
4. **Track it.** Press **I've applied**. Stepladder sets a reminder to follow up a week later, and shows the count on its toolbar button when one is due. The full page lists every application by status: saved, applied, interview, offer or closed.

[Try it on a job post](https://amancollective.github.io/stepladder/app/try.html): a made-up job board with the side panel beside it, and [the full page](https://amancollective.github.io/stepladder/app/) with a made-up job seeker's applications. The demo has answers ready for two sample job posts instead of an AI, and everything stays in your browser tab.

## Honest by design

- **Only your real experience.** Every suggestion rewords a line of your resume. Stepladder checks each one against your resume and leaves out any that doesn't match a real line. A skill you don't have, like SQL in the picture above, stays out.
- **New numbers are flagged.** If a suggestion or the cover letter brings in a number that isn't in your resume, like "grew by 30%", Stepladder says so, so you can change it unless it's true.
- **You send it.** Stepladder fills fields and drafts text. It never presses Submit, never applies for you and never sends anything to an employer.
- **Your original stays.** Each job gets its own version. The resume you pasted in is never changed.
- **It reads a page only when you ask.** No script runs on the sites you visit. A page is read or filled only when you press a button in the panel.

## Install it

Stepladder works in Chrome, Edge, Brave and other browsers built on Chrome (version 116 or newer). It isn't in the Chrome Web Store yet, so you add it yourself. It takes two minutes.

1. On this page, press the green **Code** button, then **Download ZIP**. Unzip it.
2. In Chrome, go to `chrome://extensions` (in Edge, `edge://extensions`).
3. Turn on **Developer mode** (top right in Chrome, on the left in Edge).
4. Press **Load unpacked** and choose the `extension` folder inside the folder you unzipped.
5. Press the puzzle-piece button next to the address bar, and the pin beside Stepladder, so its button stays in your toolbar.

Stepladder's welcome page opens. Add your resume and your AI key, then open a job post and press the Stepladder button.

To update, download the ZIP again, replace the folder, and press the reload arrow on Stepladder's card in `chrome://extensions`. Your resume and applications stay.

**Firefox and Safari** aren't supported yet: they handle side panels differently.

## Adding your resume

Under **Your resume**, paste your whole resume as text: open your PDF or Word file, select all, copy and paste. Keep one line for each job, school and bullet point, because Stepladder suggests changes line by line. Add your contact details above it, for filling forms.

The PDF and Word files Stepladder makes are plain and one column, with standard fonts, which applicant tracking systems read well. Letters outside Western European alphabets don't come out in the PDF yet; use the Word file instead.

## Your AI key

Fitting needs a key from [Anthropic](https://console.anthropic.com) (Claude) or [OpenAI](https://platform.openai.com), entered in **Settings**.

- **What's sent.** When you press **Fit my resume**, your resume and that job post go to the service you chose. Nothing else, and nothing when you're just reading, filling or tracking.
- **Where it's kept.** Your key, resume and applications are kept in your browser's extension storage, on this computer only. They aren't synced to an account. **Settings** has a backup file to move them to another computer (without your key).
- **What it costs.** You pay the AI service for what you use. Each fit is one request.
- **Which model.** `claude-opus-5-5` on Claude, or `gpt-4.1` on OpenAI, unless you name another in Settings.

## What it asks your browser for

| Permission | Why |
| --- | --- |
| `activeTab` and `scripting` | To read the job post, or fill the form, on the page you're on, when you press the button. |
| `sidePanel` | To open beside the page. |
| `storage` | To keep your resume, applications and key on this computer. |
| `alarms` | To update the follow-up count on its button once an hour. |
| `api.anthropic.com`, `api.openai.com` | To send a fit to the AI service you chose. |

If the panel says it can't reach a page, press the Stepladder button in your toolbar again while you're on that page. Chrome lets an extension into a page only after you've pressed its button there. Application forms shown inside another site's frame may not fill; open the form in its own tab.

## Making changes

```bash
npm test        # fitting, the checks on the AI's answers, form filling, the PDF and Word files, and the permissions
npm run build   # after changing extension/, copy it into the demo on the website (site/app)
npm run pack    # make dist/stepladder.zip, for the Chrome Web Store or to share
```

After editing the extension, press the reload arrow on its card in `chrome://extensions`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Want help?

Stepladder is made by **Aman Dudeja**. If you support job seekers and would like it set up for them, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Licence

Stepladder is released under the [MIT Licence](LICENSE). You can use it, change it and build on it, for free, for anything, including in your own products. We chose MIT so career services, schools and charities that help people find work can adapt it freely.

The fonts are under the SIL Open Font Licence (see [extension/fonts](extension/fonts/README.md)). The demo's job seeker, jobs and companies are made up. Chrome, Claude, OpenAI and job site names belong to their owners, and Stepladder isn't connected with any of them. The Stepladder name and logo identify this project; see [docs/brand.md](docs/brand.md) for how to use them.

## Contributing

Bug reports, ideas and fixes are welcome. An application form Stepladder fills wrongly is a useful report: say which site, and which field. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
