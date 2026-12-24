# StackTrace

A workspace for small development teams: projects, tasks, bugs, documents and code snippets in one place.

Built with React, Express 5 and MongoDB. Redis is optional.

## Features

- **Projects** with four roles: owner, admin, member and viewer
- **Tasks** and **bugs** with status, priority or severity, comments and assignees
- **Documents** that keep their last 10 versions
- **Snippets** that are private, shared with a project, or public by link
- **Accounts** with email verification and password reset

## Run it

You need Node.js 20 or newer and MongoDB running on your computer.

```bash
# 1. API (http://localhost:5000)
cd server
npm install
cp .env.example .env     # then set the two JWT secrets
npm run dev

# 2. Website (http://localhost:5173), in a second terminal
cd client
npm install
npm run dev
```

Without email settings nothing is sent. The API prints the verification and reset links in its terminal instead.

## Tests

```bash
cd server
npm test
```

The 21 tests call the real API on a temporary MongoDB server, never your own database. The first run downloads that server. To use an installed one, set `MONGOMS_SYSTEM_BINARY` to the path of `mongod`.

## Who can see what

Hiding a button in the website is not security, so the API checks every request:

1. **Signed in?** A short-lived access token (15 minutes).
2. **In this project, with the right role?** Viewers read, members write, and owners and admins manage.
3. **Does the item belong to this project?** Without this check, a member of one project could open another project's task by putting its ID in their own project's URL.

Snippet lists and searches return only your own snippets, public ones, and those of your projects.

## How the API is organised

`routes` (URL and permissions) → `controllers` (HTTP) → `services` (rules) → `repositories` (database)

## Known limits

- Lists show the newest 100 items.
- There are no live updates or notifications. Refresh to see a teammate's changes.
- Profile pictures can be uploaded through the API only.
- The access token is kept in the browser's `localStorage`. The refresh token is in an `httpOnly` cookie and works once.
