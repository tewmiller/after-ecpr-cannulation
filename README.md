# After ECPR cannulation

A case simulator that teaches emergency and ICU physicians to manage problems after ECPR cannulation on femoral VA ECMO. Six modules and a timed mixed final case, typed answers, a monitor that responds.

It is a plain static site: no build step, no server, no accounts. Open `index.html`, or host the folder anywhere.

- `cases.js`: all teaching content, and the terms each marked point accepts. The pattern syntax is explained at the top.
- `mark.js`: reads typed answers. It handles abbreviations, British spelling and misspellings, and runs in the browser.
- `app.js`, `style.css`, `index.html`: the page.

Progress is saved only in the learner's browser.

For teaching physicians. The patients are fictional. Follow your own ECMO protocol for real patients.
