# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project overview

- Everyday Life Organizer is a local-first, single-page web app written in plain HTML, CSS, and JavaScript.
- All data is stored in the browser's `localStorage` under a single key, so nothing leaves the device.

## Commands and workflows

This repo has no Node/CLI tooling; development is done directly against the static files.

From PowerShell on Windows (per `README.md`):

```sh
cd everyday-life-organizer-web
start index.html
```

- There is currently **no build step**: the browser loads `index.html` directly.
- There are **no configured lint or test commands** (no `package.json` or test runner). If you add them in the future, update this section with the relevant commands (for example, `npm test`, `npm run lint`).

## Architecture overview

- `index.html` defines a single-page layout with three panels:
  - **Today** – shows the current date and a freeform "today plan" textarea.
  - **Tasks** – input form plus list for tasks, rendered as `<li>` rows.
  - **Notes** – freeform textarea for miscellaneous notes.
- `style.css` is responsible for layout and styling:
  - Uses a responsive CSS grid (`.layout`) that becomes three columns on wider screens.
  - Applies card-like styling for each `.panel` and basic theming for header/footer.
- `script.js` contains all application logic in an IIFE:
  - On load, it reads `localStorage["everyday-life-organizer"]` and merges it with defaults `{ todayPlan: "", notes: "", tasks: [] }`, handling JSON parse errors gracefully.
  - **State shape**:
    - `todayPlan: string`
    - `notes: string`
    - `tasks: Array<{ id: string, title: string, completed: boolean }>`
  - Core functions:
    - `getInitialState()` – loads / normalizes persisted state.
    - `save()` – serializes the in-memory `state` back to `localStorage`.
    - `renderTasks()` – clears and rebuilds the `<ul id="task-list">` DOM from `state.tasks`, wiring up:
      - A checkbox to toggle `completed`, which triggers `save()` and re-render.
      - A remove button to filter the task out of `state.tasks`, then `save()` and re-render.
    - `setupTodayHeader()` – sets `#today-date` to a localized long-form date string (`toLocaleDateString` with weekday, month, day, year).
    - `bindEvents()` – attaches DOM event listeners:
      - `input` on `#today-plan` and `#notes` to keep `state.todayPlan` / `state.notes` in sync with textareas and persist on each change.
      - `submit` on `#task-form` to add a new task (unshift into `state.tasks`) from `#task-input`, then clear the input, `save()`, and re-render tasks.
    - `hydrate()` – initializes the UI from `state` by populating the textareas and calling `renderTasks()`.
  - Initialization order at the bottom of the file:
    - `setupTodayHeader();`
    - `hydrate();`
    - `bindEvents();`

## Local-first behavior

- All user data (today's plan, tasks, notes) is persisted only in the browser via `localStorage` and is scoped to the current browser/profile.
- There is no backend or network communication; all changes are purely client-side.
- When modifying storage behavior or the state shape, maintain backward compatibility with existing data where possible by continuing to merge with defaults, as `getInitialState()` currently does.
