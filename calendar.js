(function () {
  const monthYearEl = document.getElementById("calendar-month-year");
  const gridEl = document.getElementById("calendar-grid");
  const prevBtn = document.getElementById("prev-month");
  const nextBtn = document.getElementById("next-month");
  const selectedDateLabelEl = document.getElementById("selected-date-label");
  const selectedDateNotesEl = document.getElementById("selected-date-notes");

  if (!monthYearEl || !gridEl || !prevBtn || !nextBtn) {
    return;
  }

  const USERS_KEY = "everyday-life-organizer-users";
  const CURRENT_USER_KEY = "everyday-life-organizer-current-user";
  const LEGACY_KEY = "everyday-life-organizer";
  const DEFAULT_USER_STATE = { todayPlan: "", notes: "", tasks: [], calendarNotes: {} };
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

  function formatDateKey(year, monthIndex, day) {
    const m = String(monthIndex + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  }

  const today = new Date();
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
  let currentYear = today.getFullYear();
  let currentMonth = today.getMonth(); // 0-11
  let selectedDateKey = todayKey;

  function updateDaySelectionClasses() {
    const buttons = gridEl.querySelectorAll(".calendar-day");
    buttons.forEach((btn) => {
      if (btn.dataset.dateKey === selectedDateKey) {
        btn.classList.add("selected");
      } else {
        btn.classList.remove("selected");
      }
    });
  }

  function updateNotesPanel() {
    if (!selectedDateLabelEl || !selectedDateNotesEl || !selectedDateKey) return;
    const [yearStr, monthStr, dayStr] = selectedDateKey.split("-");
    const date = new Date(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
    selectedDateLabelEl.textContent = date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    selectedDateNotesEl.value = state.calendarNotes[selectedDateKey] || "";
  }

  function renderCalendar() {
    const firstOfMonth = new Date(currentYear, currentMonth, 1);
    const firstDayOfWeek = firstOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    gridEl.innerHTML = "";

    // Weekday headers
    WEEKDAYS.forEach((label) => {
      const div = document.createElement("div");
      div.className = "calendar-weekday";
      div.textContent = label;
      gridEl.appendChild(div);
    });

    // Empty cells before first day
    for (let i = 0; i < firstDayOfWeek; i++) {
      const empty = document.createElement("div");
      gridEl.appendChild(empty);
    }

    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "calendar-day";
      btn.textContent = String(day);

      const dateKey = formatDateKey(currentYear, currentMonth, day);
      btn.dataset.dateKey = dateKey;

      if (dateKey === todayKey) {
        btn.classList.add("today");
      }

      if (dateKey === selectedDateKey) {
        btn.classList.add("selected");
      }

      btn.addEventListener("click", () => {
        selectedDateKey = dateKey;
        updateDaySelectionClasses();
        updateNotesPanel();
      });

      gridEl.appendChild(btn);
    }

    updateDaySelectionClasses();

    const monthName = firstOfMonth.toLocaleString(undefined, {
      month: "long",
      year: "numeric",
    });
    monthYearEl.textContent = monthName;
  }

  prevBtn.addEventListener("click", () => {
    currentMonth -= 1;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear -= 1;
    }
    renderCalendar();
  });

  nextBtn.addEventListener("click", () => {
    currentMonth += 1;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear += 1;
    }
    renderCalendar();
  });

  if (selectedDateNotesEl) {
    selectedDateNotesEl.addEventListener("input", () => {
      if (!selectedDateKey) return;
      state.calendarNotes[selectedDateKey] = selectedDateNotesEl.value;
      save();
    });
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
        renderCalendar();
        updateNotesPanel();
        refreshAuthUI();
      });
    }

    if (signOutButton) {
      signOutButton.addEventListener("click", () => {
        localStorage.removeItem(CURRENT_USER_KEY);
        state = getInitialState();
        renderCalendar();
        updateNotesPanel();
        refreshAuthUI();
      });
    }

    refreshAuthUI();
  }

  setupAuth();
  renderCalendar();
  updateNotesPanel();
})();
