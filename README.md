# bhumikamittal.in

Personal website of Bhumika Mittal: plain HTML, CSS and JavaScript, with no build step. GitHub Pages serves the `master` branch as it is.

## Where things live

Each folder holds a page (`index.html`) and the files that belong to it.

| folder | what it holds |
|---|---|
| `index.html`, `home/` | the homepage, and its photo, styles and script |
| `research/` | the research page; `papers/`, `bibtex/`, `thesis/`, `notes/`, and the interactive `pataka-demo/` |
| `teaching/` | the teaching page; `syllabi/`, `workshops/` (slides), and a folder for each course page |
| `talks/` | the talks page; slides as PDFs, and a folder for each HTML deck |
| `writings/` | a folder for each article |
| `news/`, `more/` | the news and more pages |
| `404.html`, `404/` | the page for addresses that do not exist: redirects, lost artworks, poems |
| `assets/` | styles, theme and menu used by every page |
| `assets/pdf/` | files whose addresses must not change, such as `cv.pdf`; `make publish` in the CV repository writes that one |
| `scripts/` | the check below |

GitHub Pages needs `index.html`, `404.html`, `CNAME` and `.nojekyll` at the top level.

## Working on the site

Run the site at http://localhost:8000:

    python3 -m http.server 8000

Check links, redirects and menus before pushing:

    python3 scripts/check-site.py

- Names are lower case with `-` between words, and say what the file holds: `data-structures.pdf`.
- Papers, theses and talk slides are named topic-venue-year: `secrets-iciss-26.pdf`, `rtdf-ugthesis-25.pdf`.
- When you move or rename a file, add its old address to `404/redirects.js`. The redirect works only on the live site, because the local server does not show `404.html`.
- The header is copied into every page. Change it in all of them; the check reports a menu that differs.
- News items go in `news/index.html`; the homepage repeats the latest five.
