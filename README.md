<p><img src="public/icon.svg" width="88" alt="A yellow decision diamond with a prompt inside"></p>

# Tech Arena High School

Computer Science for Namibian learners in Grades 8 to 12 (AS level). Read, trace and write algorithms the way the examination asks, then say the same thing in Python.

**Free for every learner and teacher.** Sign in with a Google account.

## Open it: [tech-arena-high-school.web.app](https://tech-arena-high-school.web.app)

If that address does not open, use the copy on GitHub: [fmsabisai.github.io/tech-arena-high-school](https://fmsabisai.github.io/tech-arena-high-school/). Both use the same accounts and classes. It runs in the browser on phones, tablets and computers, so there is nothing to install.

![Pseudocode, flowchart and trace table side by side](docs-src/img/bench.png)

## What is inside

- **81 lessons:** Grade 8, Grade 9, NSSCO 6134, NSSCAS 8231 and Python. Each has goals, definitions, a full explanation with drawings or photos, worked examples, common mistakes, a summary, videos and reading, and questions
- **Lab:** step through pseudocode with a live flowchart and trace table, run Python, race algorithms, move pointers, practise number systems, draw logic circuits, ask a database in SQL
- **37 exercises** that are tested at once, in pseudocode and in Python
- **Exams:** four practice papers with a clock and marking points, and an index of 13 real papers from 2020 to 2025 that shows which lesson helps with which question
- **Good habits:** order, why school matters, food, eyes and screens, sleep. A study clock, a week plan, and a reminder to rest the eyes every 20 minutes
- **For teachers:** classes with a code, set work, progress and a marks file for Excel

## Guides (PDF)

| Guide | For |
|---|---|
| **[Learner Guide](public/docs/Tech-Arena-HS-Learner-Guide.pdf)** | Everybody who learns here |
| [Teacher Guide](public/docs/Tech-Arena-HS-Teacher-Guide.pdf) | Classes, set work and lesson ideas |
| [Parent Guide](public/docs/Tech-Arena-HS-Parent-Guide.pdf) | Privacy, screens, food and helping at home |
| [Curriculum Map](public/docs/Tech-Arena-HS-Curriculum-Map.pdf) | Every lesson and its place in the syllabus |

## How it follows the syllabus

Grades 10 to 12 follow the NIED syllabuses topic by topic. For Grades 8 and 9 the full 2024 document could not be opened, so these lessons follow its published themes and the earlier Computer Studies syllabus. Teachers should compare them with their own copy.

Past papers belong to the Ministry of Education and the DNEA. They are linked, not copied. This is not an official product of either.

## Privacy

No adverts. Teachers see school work only, and learners cannot see each other. [What is kept](https://tech-arena-high-school.web.app/privacy.html).

## Licence

Free to use. See [LICENSE.md](LICENSE.md).

## For developers

| Path | What it is |
|---|---|
| `public/` | The app. Plain JavaScript, no build step |
| `public/content/` | Lessons, exercises and papers as text files. `README.txt` explains the format |
| `firestore.rules` | Who may read and write what |
| `tests/` | Runs every example and model answer, checks the access rules, and plays through the site as teacher and learner |
| `docs-src/`, `tools/` | Sources of the PDF guides and their pictures |

```sh
npm install
npm start          # open it on this computer
npm test           # needs Java and the Firebase CLI
npm run docs       # rebuild the PDF guides
npm run deploy     # Firebase hosting and rules
```

A push to `main` updates the GitHub Pages copy.
