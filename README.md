**Live Demo:** https://quick-notes-ht4s.onrender.com

# Quick Notes

**Live app:** Not deployed yet — replace this line with the actual public Render URL after deployment.

A responsive, single-page notes application built for the Workora Full Stack Development Task 1. It uses Express, vanilla HTML/CSS/JavaScript, the Fetch API and a local JSON file.

![Quick Notes desktop interface with example notes (mock API preview)](screenshot.png)

## Features

- Create, view, edit and delete notes without a page reload.
- Search notes, see timestamps and track the 500-character limit.
- Store notes in a JSON file with atomic replacement; newest notes appear first.
- Show validation, connection errors and a retry button.
- Responsive interface and plain-text rendering of user content.

## Run locally

Install Node.js 22 or newer, then in the project directory run:

```sh
npm install
npm start
```

Open http://localhost:3000. Use `npm run dev` for watch mode.

## API

| Method | Endpoint | Success | Error |
| --- | --- | --- | --- |
| GET | `/api/notes` | 200, array of notes | 500 on storage error |
| POST | `/api/notes` | 201, new note | 400 invalid text |
| PATCH | `/api/notes/:id` | 200, updated note | 400 invalid text, 404 missing note |
| DELETE | `/api/notes/:id` | 204, no body | 404 missing note |

POST and PATCH accept JSON such as `{"text":"Buy milk"}`. Notes have `id`, `text`, `createdAt`, and optionally `updatedAt`. Errors return `{"error":"message"}`. The `/notes` paths are also supported as aliases. Unknown `/api` addresses return JSON 404 responses.

## Project structure

```text
quick-notes/
├── server/          Express server, CRUD handlers, JSON store, unit tests
├── public/          HTML, CSS and asynchronous JavaScript
├── check-api.mjs    Original Workora HTTP checker
├── requests.http    Sample HTTP requests
├── render.yaml      Render deployment configuration
├── package.json
└── README.md
```

## Testing

```sh
npm test
# With the actual Express server running in another terminal:
npm run check
# After deploying (replace the URL with your actual address):
node check-api.mjs https://YOUR-ACTUAL-APP.onrender.com
```

Five backend handler/storage tests passed in the preparation environment. Browser interactions were checked using a mocked Fetch API: add, edit, delete, search, literal HTML text, empty-note validation, offline retry and 375px layout. The screenshot uses example notes with the mocked API. The actual Express HTTP checker remains to be run: package installation was blocked by network restrictions in the preparation environment. Run it locally and on the live URL before submitting.

## Deploy to Render

1. Push this directory to a public GitHub repository (do not upload `node_modules` or runtime data).
2. In https://dashboard.render.com/ create a Web Service and connect the repository. Alternatively, use the included `render.yaml` as a Blueprint.
3. Choose Node, build command `npm install`, start command `npm start`, and a free instance if available. The app uses the `PORT` environment variable. Health check: `/api/notes`.
4. Deploy and copy the real public URL to the top of this README. Commit the README change.
5. Run the checker against the live URL and verify the links in a private browser window.

## Storage and privacy

The server creates `data/notes.json` at first launch. Render's free filesystem is ephemeral, so notes can disappear after restarts or redeploys. A persistent disk or database is needed for durable hosted storage. The demo is shared and has no authentication: never put personal or confidential information in it.

## Reflection

Before submitting, add a short reflection in your own words about REST status codes, async fetch and the next improvement you would make. Review and understand the code so you can explain your submission.
