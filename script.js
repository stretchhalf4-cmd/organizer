(function () {
  const todayDateEl = document.getElementById("today-date");
  const todayPlanEl = document.getElementById("today-plan");
  const notesEl = document.getElementById("notes");
  const taskForm = document.getElementById("task-form");
  const taskInput = document.getElementById("task-input");
  const taskListEl = document.getElementById("task-list");

  const USERS_KEY = "everyday-life-organizer-users";
  const CURRENT_USER_KEY = "everyday-life-organizer-current-user";
  const LEGACY_KEY = "everyday-life-organizer";
  const DEFAULT_USER_STATE = { todayPlan: "", notes: "", tasks: [], calendarNotes: {} };

  function ensureUsersStorageFromLegacy() {
    const usersRaw = localStorage.getItem(USERS_KEY);
    if (!usersRaw) {
      const legacyRaw = localStorage.getItem(LEGACY_KEY);
      if (legacyRaw) {
        try {
          const legacyState = JSON.parse(legacyRaw);
          const merged = Object.assign({}, DEFAULT_USER_STATE, legacyState);
          const users = { local: merged };
          localStorage.setItem(USERS_KEY, JSON.stringify(users));
          if (!localStorage.getItem(CURRENT_USER_KEY)) {
            localStorage.setItem(CURRENT_USER_KEY, "local");
          }
        } catch (e) {
          console.error("Failed to migrate legacy state", e);
          localStorage.setItem(USERS_KEY, JSON.stringify({}));
        }
      } else {
        localStorage.setItem(USERS_KEY, JSON.stringify({}));
      }
    }
  }

  function loadAllUsers() {
    ensureUsersStorageFromLegacy();
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      console.error("Failed to parse users state", e);
      return {};
    }
  }

  function saveAllUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function getCurrentUsername() {
    let name = localStorage.getItem(CURRENT_USER_KEY);
    if (!name) {
      name = "local";
      localStorage.setItem(CURRENT_USER_KEY, name);
    }
    return name;
  }

  function getInitialState() {
    const allUsers = loadAllUsers();
    const username = getCurrentUsername();
    const userState = allUsers[username] || DEFAULT_USER_STATE;
    return Object.assign({}, DEFAULT_USER_STATE, userState);
  }

  let state = getInitialState();

  function save() {
    const username = getCurrentUsername();
    const allUsers = loadAllUsers();
    allUsers[username] = Object.assign({}, DEFAULT_USER_STATE, state);
    saveAllUsers(allUsers);
  }

  function renderTasks() {
    taskListEl.innerHTML = "";
    state.tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item" + (task.completed ? " task-completed" : "");

      const left = document.createElement("div");
      left.className = "task-left";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.completed;
      checkbox.addEventListener("change", () => {
        task.completed = checkbox.checked;
        save();
        renderTasks();
      });

      const title = document.createElement("p");
      title.className = "task-title";
      title.textContent = task.title;

      left.appendChild(checkbox);
      left.appendChild(title);

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.textContent = "✕";
      removeBtn.title = "Remove task";
      removeBtn.addEventListener("click", () => {
        state.tasks = state.tasks.filter((t) => t.id !== task.id);
        save();
        renderTasks();
      });

      actions.appendChild(removeBtn);

      li.appendChild(left);
      li.appendChild(actions);
      taskListEl.appendChild(li);
    });
  }

  function setupTodayHeader() {
    const now = new Date();
    const options = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
    todayDateEl.textContent = now.toLocaleDateString(undefined, options);
  }

  function bindEvents() {
    todayPlanEl.addEventListener("input", () => {
      state.todayPlan = todayPlanEl.value;
      save();
    });

    notesEl.addEventListener("input", () => {
      state.notes = notesEl.value;
      save();
    });

    taskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = taskInput.value.trim();
      if (!title) return;
      state.tasks.unshift({ id: Date.now().toString(), title, completed: false });
      taskInput.value = "";
      save();
      renderTasks();
    });
  }

  function hydrate() {
    todayPlanEl.value = state.todayPlan || "";
    notesEl.value = state.notes || "";
    renderTasks();
  }

  function setupAuth() {
    const authForm = document.getElementById("auth-form");
    const usernameInput = document.getElementById("username-input");
    const signOutButton = document.getElementById("sign-out-button");
    const currentUserLabel = document.getElementById("current-user-label");

    function refreshAuthUI() {
      const username = getCurrentUsername();
      if (usernameInput) {
        usernameInput.value = username || "";
      }
      if (currentUserLabel) {
        currentUserLabel.textContent = username
          ? "Signed in as " + username
          : "Not signed in";
      }
    }

    if (authForm && usernameInput) {
      authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = usernameInput.value.trim();
        if (!name) return;
        const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
        if (!emailPattern.test(name)) {
          alert("Please enter a valid email address.");
          return;
        }
        localStorage.setItem(CURRENT_USER_KEY, name);
        state = getInitialState();
        hydrate();
        refreshAuthUI();
      });
    }

    if (signOutButton) {
      signOutButton.addEventListener("click", () => {
        localStorage.removeItem(CURRENT_USER_KEY);
        state = getInitialState();
        hydrate();
        refreshAuthUI();
      });
    }

    refreshAuthUI();
  }

  setupTodayHeader();
  setupAuth();
  hydrate();
  bindEvents();
})();
