# Web Development — DAUST Fall 2026

# Lab 5 — Full Stack: Campus Events

You build **Campus Events**, a small app where students list, add, and delete events on campus. The **backend** is an Express API, as in Lecture 10. The **frontend** is a React app, as in Lab 4. In this lab you connect them, one step at a time.

| Exercise | What you build |
|---|---|
| 0 | Two projects: `server/` and `client/` |
| 1 | The API: `GET` and `POST /api/events` |
| 2 | The React list |
| 3 | Connecting React to Express |
| 4 | The "Add an event" form |
| 5 | Deleting an event |
| ★ | Stretch (optional) |

---

# The Workflow You Will Repeat

Every feature in a full-stack app follows the **same six steps**. You go through them three times in this lab: once to **list**, once to **add**, once to **delete**.

```text
   CLIENT (React, port 5173)                         SERVER (Express, port 3000)

 ① The user does something
   (page opens, clicks Add)
            │
 ② React calls fetch(...)  ──── HTTP request ────▶  ③ A route matches
   method + URL + JSON body                            app.get / app.post / app.delete
                                                                │
                                                     ④ The route checks the data and
                                                        changes the events array
                                                                │
 ⑤ React reads the answer  ◀─── HTTP response ────  status code + JSON body
   res.ok?  res.json()
            │
 ⑥ React updates state  →  the page re-renders
```

**The rule to remember:** the **server owns the data**. React only shows a copy of it. To change anything, React **asks** the server, then updates its copy from the server's answer.

**The API you will build:**

| Method | Endpoint | Does | Responses |
|---|---|---|---|
| `GET` | `/api/events` | List every event | `200` |
| `POST` | `/api/events` | Create an event | `201`, `422` |
| `DELETE` | `/api/events/:id` | Delete an event | `204`, `404` |

> **Windows:** run every `curl` command in **Git Bash**. PowerShell and `cmd` read the quotes differently.

---

# Exercise 0 — Two Projects

### Goal

An Express server and a React app, each running in its own terminal.

```text
lab5/
├── server/    Express: owns the data and answers on port 3000
└── client/    React + Vite: draws the page, on port 5173
```

---

## Step 1 — Create the Server Project

In your `webdev-labs` repository:

```bash
mkdir -p lab5/server/src
cd lab5/server
npm init -y
npm pkg set type=module
npm pkg set scripts.dev="node --watch src/server.js"
npm install express
```

| Command | Why |
|---|---|
| `npm init -y` | Creates `package.json` |
| `type=module` | Lets us write `import express from "express"` |
| `scripts.dev` | `npm run dev` starts the server, and `--watch` restarts it each time you save |
| `npm install express` | Downloads Express into `node_modules/` |

Create `lab5/server/.gitignore`:

```text
node_modules/
```

---

## Step 2 — The Starter Server

Create `lab5/server/src/server.js`:

```js
import express from "express";

const app = express();
const PORT = 3000;

// ---- Data (in memory) ----
const events = [
  { id: "e1", title: "Hackathon Kick-off", date: "2026-12-04", place: "Main Hall" },
  { id: "e2", title: "Football: CS vs EE", date: "2026-12-06", place: "Sports Field" },
  { id: "e3", title: "Career Talk: Working Remotely", date: "2026-12-10", place: "Room B12" }
];
let nextId = 4;

function sendError(res, status, code, message, details) {
  const error = { code, message };
  if (details) {
    error.details = details;
  }
  return res.status(status).json({ error });
}

// ---- Middleware ----
app.use(express.json());

// ---- Routes go here ----

app.listen(PORT, () => console.log(`Events API on http://localhost:${PORT}`));
```

**Read it:**

* `events` is our "database": an ordinary array, kept in the server's memory.
* `nextId` gives each new event its id: `e4`, `e5`, …
* `sendError` sends every error in the **same shape**, as in Lecture 10:
  `{ "error": { "code": "...", "message": "...", "details": {...} } }`
* `express.json()` reads JSON request bodies into `req.body`.

Start it:

```bash
npm run dev
```

✔ **Checkpoint:** the terminal shows `Events API on http://localhost:3000`. **Leave this terminal running.**

---

## Step 3 — Create the Client Project

Open a **second** terminal. From `lab5/`:

```bash
npm create vite@latest client -- --template react
cd client
npm install
mkdir src/components
```

Delete `src/App.css` and the `src/assets/` folder. Replace `src/index.css` with:

```css
body { font-family: system-ui, sans-serif; max-width: 640px; margin: 2rem auto; padding: 0 1rem; }
form { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1.5rem; }
label { display: flex; flex-direction: column; gap: 0.25rem; }
.events { list-style: none; padding: 0; }
.events li { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; border: 1px solid #ccc; border-radius: 8px; padding: 0.5rem 0.75rem; margin-bottom: 0.5rem; }
.events small { color: #666; }
.error { color: #c0392b; margin: 0; }
```

Replace `src/App.jsx` with:

```jsx
function App() {
  return (
    <main>
      <h1>Campus Events</h1>
    </main>
  );
}

export default App;
```

```bash
npm run dev
```

✔ **Checkpoint:** `http://localhost:5173` shows "Campus Events".

You now have **two servers** running:

| | Port | Started in | Sends to the browser |
|---|---|---|---|
| Express | 3000 | `server/` | JSON data |
| Vite | 5173 | `client/` | The React app (HTML + JavaScript) |

**Why two servers?** Express **owns the data**, and Vite **serves the React app** to the browser. In this lab they run side by side. You will connect them in Exercise 3.

---

# Exercise 1 — The API

### Goal

The server can **list** and **create** events. We test it with `curl` **before** writing any React, so we know the backend works on its own.

---

## Step 1 — `GET /api/events`

Add under `// ---- Routes go here ----`:

```js
app.get("/api/events", (req, res) => {
  res.json(events);
});
```

**Read it:** when a `GET` request arrives for `/api/events`, Express calls this function. `res.json(events)` turns the array into JSON and sends it with status `200`.

Save. `--watch` restarts the server. Test:

```bash
curl -i http://localhost:3000/api/events
```

✔ **Checkpoint:** `HTTP/1.1 200 OK`, `Content-Type: application/json`, and the three events.

---

## Step 2 — Validate the Data

The server must **never** trust what a client sends: anyone can send a request with `curl`. Add this function **above** the routes:

```js
function validateEvent(body) {
  const errors = {};

  if (typeof body.title !== "string" || body.title.trim() === "") {
    errors.title = "A title is required.";
  }
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    errors.date = "The date must look like 2026-12-31.";
  }
  if (typeof body.place !== "string" || body.place.trim() === "") {
    errors.place = "A place is required.";
  }

  return errors;
}
```

**Read it:** the function returns an object with **one message per wrong field**. `{}` means "everything is valid". The `/^\d{4}-\d{2}-\d{2}$/` pattern checks the shape `2026-12-31`: four digits, a dash, two digits, a dash, two digits.

We keep one message **per field**. Later, React will show each message under the matching input.

---

## Step 3 — `POST /api/events`

Add after the `GET` route:

```js
app.post("/api/events", (req, res) => {
  const body = req.body ?? {};
  const errors = validateEvent(body);

  if (Object.keys(errors).length > 0) {
    return sendError(res, 422, "VALIDATION_ERROR", "Please correct the event.", errors);
  }

  const event = {
    id: `e${nextId++}`,
    title: body.title.trim(),
    date: body.date,
    place: body.place.trim()
  };
  events.push(event);

  return res.status(201).json(event);
});
```

**Read it, line by line:**

| Line | What it does |
|---|---|
| `req.body ?? {}` | If no JSON body was sent, use an empty object so the next line doesn't crash |
| `Object.keys(errors).length > 0` | Is there at least one error? Then answer `422` and **stop** (`return`) |
| `` id: `e${nextId++}` `` | **The server** chooses the id. The client never does |
| `.trim()` | Removes extra spaces: `"  Main Hall "` → `"Main Hall"` |
| `events.push(event)` | Saves the event in the array |
| `res.status(201).json(event)` | `201 Created`, and sends back the **complete** event, id included |

Test a valid event:

```bash
curl -i -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Movie Night","date":"2026-12-12","place":"Amphi A"}'
```

✔ **Checkpoint:** `201 Created` and `{"id":"e4","title":"Movie Night",...}`.

Test invalid data:

```bash
curl -i -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -d '{"title":"","date":"12/12/2026"}'
```

✔ **Checkpoint:** `422` and three messages inside `details`.

### See It: The `Content-Type` Header Matters

Send the valid request again, **without** the `-H` line:

```bash
curl -i -X POST http://localhost:3000/api/events \
  -d '{"title":"Movie Night","date":"2026-12-12","place":"Amphi A"}'
```

You get `422` with all three messages, even though the data is correct. Without the header, `curl` labels the body as form data, not JSON. `express.json()` only reads bodies labelled `application/json`, so it skips this one: `req.body` stays empty and every field looks missing. **Remember this:** React must send the same header in Exercise 4.

### See It: The Data Lives in Memory

Save `server.js` (even with no change). `--watch` restarts the server. List the events again:

```bash
curl http://localhost:3000/api/events
```

Movie Night is **gone**. The `events` array lives in the memory of the running Node process. A restart starts it over from the three events in the code. To keep data across restarts, a real app stores it in a **database**.

---

# Exercise 2 — The React List

### Goal

When the page opens, React asks the server for the events and shows them. This is the workflow from the top, steps ① to ⑥:

| Step | Here |
|---|---|
| ① The user does something | The page opens |
| ② React sends a request | `fetch("/api/events")` |
| ③④ The server answers | `app.get("/api/events")` sends the array |
| ⑤ React reads the answer | `res.json()` |
| ⑥ React updates state | `setEvents(...)` → the list appears |

---

## Step 1 — State and Effect

Replace `src/App.jsx`:

```jsx
import { useEffect, useState } from "react";

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/events");
        if (!res.ok) {
          throw new Error(`Server answered ${res.status}.`);
        }
        setEvents(await res.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // ... the return comes in Step 2
}

export default App;
```

**Read it:**

* **Three pieces of state** match the three states of any request: still waiting (`loading`), failed (`error`), succeeded (`events`). This is the Lab 4, Exercise 10 pattern.
* `useEffect(..., [])` runs **once**, after the first render. That's the right moment to load data.
* `fetch("/api/events")`: the path has **no** `http://localhost:3000`. Keep that in mind for Exercise 3.
* `fetch` does **not** fail on a `404` or a `500`. It only fails when no answer arrives at all. That's why we check `res.ok` ourselves.
* `finally` runs in **both** cases, success or error, so loading always stops.

---

## Step 2 — Render the List

Add the `return` in place of the comment:

```jsx
  return (
    <main>
      <h1>Campus Events</h1>

      {loading && <p>Loading events…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && events.length === 0 && <p>No events yet.</p>}

      <ul className="events">
        {events.map((event) => (
          <li key={event.id}>
            <span>
              <strong>{event.title}</strong>
              <br />
              <small>{event.date} · {event.place}</small>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
```

**Read it:** `key={event.id}` uses the id **the server created**. React uses it to tell the items apart.

---

## Step 3 — See It: The Request Goes to the Wrong Server

Save and look at the page. **It shows a red error**, something like:

```text
Unexpected token '<', "<!doctype "... is not valid JSON
```

This is expected. Open **DevTools → Network**, reload, and click the `events` request:

| What you see | Why |
|---|---|
| URL: `http://localhost:5173/api/events` | A path with no host goes to **the server that sent the page**, which is Vite, not Express |
| Status `200`, Content-Type `text/html` | Vite has no `/api/events`, so it answers with its `index.html` page |
| The error comes from `res.json()` | The status was `200`, so `res.ok` was `true`. But the body is HTML, and `res.json()` can't read HTML as JSON |

React and Express aren't connected yet. That's the next exercise.

---

# Exercise 3 — Connect React to Express

### Goal

Vite **forwards** every request that starts with `/api` to Express.

```text
 Browser ──GET /api/events──▶ Vite :5173 ──forwards──▶ Express :3000
 Browser ◀──── JSON ───────── Vite :5173 ◀──── JSON ── Express :3000
```

---

## Step 1 — The Proxy

Replace `client/vite.config.js`:

```js
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Any request starting with /api is forwarded to the Express server.
      "/api": "http://localhost:3000"
    }
  }
});
```

Vite reads its config **only when it starts**. Stop Vite (`Ctrl+C`) and run `npm run dev` again.

✔ **Checkpoint:** the events from the server appear on the page.

**Why a proxy?** The browser only ever talks to **one** address, `localhost:5173`. Vite passes the `/api` requests on to Express. The React code never needs to know where the API lives.

Click the `events` request in the Network tab again:

* The URL is **still** `localhost:5173/api/events`. The browser doesn't know Express exists.
* In the **response headers**, `X-Powered-By: Express` shows that Express wrote the answer and Vite only passed it on.

---

## Step 2 — See It: Stop the Server

Stop **Express only** (`Ctrl+C` in the server terminal) and reload the page. It shows **"Server answered 502."**

`502 Bad Gateway` comes from **Vite**: it tried to forward the request and found nobody on port 3000. Our `!res.ok` check caught it and showed a clear message instead of a blank page.

Start Express again (`npm run dev`) and reload.

---

# Exercise 4 — Add an Event

### Goal

A form that creates an event through the server, and shows the **server's** error messages.

| Step | Here |
|---|---|
| ① The user does something | Clicks **Add** |
| ② React sends a request | `fetch("/api/events", { method: "POST", body: ... })` |
| ③④ The server answers | `app.post` validates, then `201` + the new event, or `422` + errors |
| ⑤ React reads the answer | `res.ok` tells us which case we are in |
| ⑥ React updates state | Adds the new event to the list, **or** shows the errors |

---

## Step 1 — The Form Component

Create `src/components/EventForm.jsx`:

```jsx
import { useState } from "react";

function EventForm({ onCreated }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [errors, setErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, date, place })
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.error.details ?? { form: data.error.message });
        return;
      }

      onCreated(data);
      setTitle("");
      setDate("");
      setPlace("");
    } catch {
      setErrors({ form: "Cannot reach the server." });
    }
  }

  // ... the return comes in Step 2
}

export default EventForm;
```

**Read `handleSubmit`:**

| Code | Why |
|---|---|
| `event.preventDefault()` | Stops the browser from reloading the page on submit |
| `method: "POST"` | We **create** something |
| `"Content-Type": "application/json"` | Tells Express "the body is JSON" (remember the `curl` test without the header in Exercise 1) |
| `JSON.stringify({ title, date, place })` | Turns the object into the text that travels in the request. We send **only** what the user typed. No id: the server creates it |
| `if (!res.ok)` | `422`: the server refused. We show its messages: `details` has one message per field |
| `onCreated(data)` | `201`: we pass the **server's** event (with its id) up to `App` |
| `catch` | `fetch` failed completely: no answer came back |

---

## Step 2 — The Form's Markup

Replace the comment with:

```jsx
  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Add an event</h2>
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      {errors.title && <p className="error">{errors.title}</p>}
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {errors.date && <p className="error">{errors.date}</p>}
      <label>
        Place
        <input value={place} onChange={(e) => setPlace(e.target.value)} />
      </label>
      {errors.place && <p className="error">{errors.place}</p>}
      {errors.form && <p className="error">{errors.form}</p>}
      <button type="submit">Add</button>
    </form>
  );
```

**Read it:** these are **controlled inputs** (Lab 4). Each one shows a piece of state and updates it on every keystroke. `noValidate` turns off the browser's own checks, so you can see the **server's** validation at work. `<input type="date">` gives the date as `2026-12-31`, which is exactly the shape the server expects.

---

## Step 3 — Plug It Into `App`

In `App.jsx`, add the import at the top:

```jsx
import EventForm from "./components/EventForm.jsx";
```

Add this function inside `App`, after the effect:

```jsx
  function handleCreated(newEvent) {
    setEvents((prev) => [...prev, newEvent]);
  }
```

And render the form under the `<h1>`:

```jsx
      <EventForm onCreated={handleCreated} />
```

**Read it:** the form doesn't own the list. `App` does. So the form **calls up** to `App` with the new event (lifting state up, Lab 4). `[...prev, newEvent]` builds a **new** array with the event at the end, using the updater function (Lab 4, Exercise 5).

✔ **Checkpoint:**

| Test | Expected |
|---|---|
| Click **Add** with an empty form | Three red messages, one under each field |
| Fill in all three fields, click **Add** | The event appears at the bottom, and the form empties |
| Reload the page | The new event is still there |

**Look in the Network tab:** click **Add** with an empty form and select the request. It's a `POST` that returned `422`, and its response body contains the three messages. React has **no** validation rules of its own: the red messages are the server's `details`, shown under the right fields.

**Why add `data` and not the form values?** Only the server's answer has the **`id`**. We need the id for `key` and, in the next exercise, to delete the event. The server also trimmed the values.

---

# Exercise 5 — Delete an Event

### Goal

A **Delete** button on each event. This is the third and last time through the six steps:

| Step | Here |
|---|---|
| ① The user does something | Clicks **Delete** |
| ② React sends a request | `fetch("/api/events/e2", { method: "DELETE" })` |
| ③④ The server answers | Removes it → `204`, or doesn't find it → `404` |
| ⑤ React reads the answer | `res.ok`? |
| ⑥ React updates state | Removes the event from the list |

---

## Step 1 — The Route

In `server.js`, after the `POST` route:

```js
app.delete("/api/events/:id", (req, res) => {
  const index = events.findIndex((event) => event.id === req.params.id);

  if (index === -1) {
    return sendError(res, 404, "NOT_FOUND", `No event with id "${req.params.id}".`);
  }

  events.splice(index, 1);
  return res.status(204).end();
});
```

**Read it:**

* `:id` is a **route parameter**. For `/api/events/e2`, `req.params.id` is `"e2"`.
* `findIndex` returns `-1` when nothing matches → `404`.
* `splice(index, 1)` removes one item at that position.
* `204 No Content` means "done, nothing to send back". `.end()` sends the response with no body.

Test it:

```bash
curl -i -X DELETE http://localhost:3000/api/events/e2
curl -i -X DELETE http://localhost:3000/api/events/e2
```

✔ **Checkpoint:** the first request returns `204`. The second returns `404`, because the event is already gone.

---

## Step 2 — The Button

In `App.jsx`, add this function after `handleCreated`:

```jsx
  async function handleDelete(id) {
    setError("");
    try {
      const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error.message);
      }
      setEvents((prev) => prev.filter((event) => event.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }
```

In the `<li>`, after the `</span>`, add the button:

```jsx
            <button onClick={() => handleDelete(event.id)}>Delete</button>
```

**Read it:**

* The id goes **in the URL**. A DELETE needs no body.
* We read JSON **only** when `!res.ok`. On success the body is empty (`204`).
* We remove the event from React's list **only after** the server confirms. If the server refused, the list stays as it is.
* `filter` returns a **new** array without that event.

✔ **Checkpoint:** delete an event, then reload the page. It stays gone.

### See It: Two Tabs

Open the app in **two** browser tabs. In tab A, delete "Hackathon Kick-off". Tab B still shows it. Click its **Delete** in tab B.

Tab B shows **`No event with id "e1".`** Each tab has its **own copy** of the events in React state, but there is only **one** real list, on the server. The server already deleted it, so it answered `404`, and our code showed the message. Reload tab B and both tabs agree again.

---

# Wrap-Up: The Whole Workflow

You went through the same six steps three times:

| | List | Add | Delete |
|---|---|---|---|
| ① What starts it | The page opens | Click **Add** | Click **Delete** |
| ② Method + URL | `GET /api/events` | `POST /api/events` + JSON body | `DELETE /api/events/:id` |
| ③ Express route | `app.get` | `app.post` | `app.delete` |
| ④ Success status | `200` + the array | `201` + the new event | `204`, no body |
| ⑥ State update in React | `setEvents(data)` | `[...prev, newEvent]` | `prev.filter(...)` |

Every new feature you build, with or without a database, follows these six steps.

---

# ★ Stretch (optional)

Finished early? These are **not** guided. Use the same six steps.

1. **"Going" toggle.** `PATCH /api/events/:id` with body `{ "going": true }` → `200` + the updated event. Return `422` if `going` is not a boolean and `404` if the id is unknown. In React, add a button that shows `"✓ Going"` or `"Going?"`. Replace the event in state with the server's answer, using `map`.
2. **Search on the server.** `GET /api/events?q=talk` returns only the events whose title contains `q`, ignoring case. Read `q` from `req.query`. In React, add a search box. Put `query` in the effect's dependency array, and ignore stale answers (Lab 4, Exercise 13).

---

# Deliverables

Commit and push on GitHub:

```text
lab5/
├── server/
│   ├── .gitignore
│   ├── package.json
│   └── src/server.js   GET, POST, DELETE (+ stretch routes if done)
└── client/             vite.config.js with the proxy, App.jsx, components/EventForm.jsx
```