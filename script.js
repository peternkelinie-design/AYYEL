/*
  script.js — controls what AYYEL (أَيَّل) DOES.

  The big idea:
    1. We keep all tasks in a JavaScript list (an "array") called `tasks`.
    2. Whenever something changes, we SAVE that list and REDRAW the page from it.
  The array is the "truth"; the page is just a picture of it.

  Stage 3 added: category, priority, due date, search and filters.
  Stage 4 added: dark mode, a greeting, and animations.
  Stage 5 added: Today and Calendar views, reminders, and "install as an app".
  AYYEL rebrand: Arabic text, sidebar life areas, the daily briefing numbers,
                 SVG icons, and the phone's bottom bar.

  Note: the storage names below still start with "myday-" on purpose.
  Changing them would make the app "forget" every task already saved on your phone.
*/


// ---------- 1. Find the parts of the page we need ----------
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const categoryInput = document.getElementById("category-input");
const priorityInput = document.getElementById("priority-input");
const dueInput = document.getElementById("due-input");
const timeInput = document.getElementById("time-input");
const endInput = document.getElementById("end-input");
const colorInput = document.getElementById("color-input");
const captureCard = document.getElementById("capture");
const quickAddButton = document.getElementById("quick-add");

const toolbar = document.getElementById("toolbar");
const dayStrip = document.getElementById("day-strip");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const filterButtons = document.querySelectorAll(".filter-btn");

// The view buttons exist twice (sidebar + phone bottom bar), so we grab ALL of them.
const viewTabs = document.querySelectorAll(".view-tab");
const todayCounts = document.querySelectorAll(".tab-count");
const areaList = document.getElementById("area-list");
const newAreaField = document.getElementById("new-area-field");
const newAreaInput = document.getElementById("new-area-input");
const tasksHeading = document.getElementById("tasks-heading");

const calendar = document.getElementById("calendar");
const calendarTitle = document.getElementById("calendar-title");
const calendarGrid = document.getElementById("calendar-grid");
const prevMonthButton = document.getElementById("prev-month");
const nextMonthButton = document.getElementById("next-month");
const calSchedule = document.getElementById("cal-schedule");
const calMonth = document.getElementById("cal-month");
const calTodayButton = document.getElementById("cal-today");
const calModeButtons = document.querySelectorAll(".cal-mode");

const taskCounter = document.getElementById("task-counter");
const taskList = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");

// The 4 numbers of the daily briefing
const statToday = document.getElementById("stat-today");
const statOverdue = document.getElementById("stat-overdue");
const statLeft = document.getElementById("stat-left");
const statProgressText = document.getElementById("stat-progress-text");
const statProgress = document.getElementById("stat-progress");
const statProgressBar = document.getElementById("stat-progress-bar");

const themeToggle = document.getElementById("theme-toggle");
const notifyButton = document.getElementById("notify-btn");
const greetingTitle = document.getElementById("greeting");
const greetingSub = document.getElementById("greeting-sub");
const todayLine = document.getElementById("today-line");
const toastArea = document.getElementById("toast-area");

// The Daily Ascent card
const ascentCard = document.getElementById("ascent");
const ascentSvg = document.getElementById("ascent-svg");
const ascentTrail = document.getElementById("ascent-trail");
const ascentProgress = document.getElementById("ascent-progress");
const ascentStations = document.getElementById("ascent-stations");
const ascentStag = document.getElementById("ascent-stag");
const ascentPercent = document.getElementById("ascent-percent");
const ascentCount = document.getElementById("ascent-count");
const ascentStageAr = document.getElementById("ascent-stage-ar");
const ascentStageEn = document.getElementById("ascent-stage-en");
const ascentMessage = document.getElementById("ascent-message");
const ascentMilestone = document.getElementById("ascent-milestone");

// The names we save things under in the browser's storage. (Do NOT rename!)
const STORAGE_KEY = "myday-tasks";
const THEME_KEY = "myday-theme";
const VIEW_KEY = "myday-view";
// Remembers the highest milestone already celebrated TODAY (never touches tasks).
const ASCENT_KEY = "myday-ascent";
// Your profile: { name, goal }. Saved on this device only.
const PROFILE_KEY = "myday-profile";

// The menu (profile + About AYYEL)
const menuButton = document.getElementById("menu-btn");
const menuDot = document.getElementById("menu-dot");
const menuDialog = document.getElementById("menu-dialog");
const menuClose = document.getElementById("menu-close");
const profileView = document.getElementById("profile-view");
const profileNameText = document.getElementById("profile-name");
const profileGoalText = document.getElementById("profile-goal");
const profileEditButton = document.getElementById("profile-edit");
const profileDeleteButton = document.getElementById("profile-delete");
const profileForm = document.getElementById("profile-form");
const profileIntro = document.getElementById("profile-intro");
const profileNameInput = document.getElementById("profile-name-input");
const profileGoalInput = document.getElementById("profile-goal-input");
const profileCancelButton = document.getElementById("profile-cancel");

// Arabic words, with Western digits (1, 2, 3) to match the Inter font.
const LOCALE = "ar-EG-u-nu-latn";

// The task list, calendar and "Quick Add" are in English, so their dates use English too.
const LIST_LOCALE = "en-US";

// Saved tasks keep English values ("Work").
// English names are shown everywhere (sidebar + task list). The Arabic names
// are still understood when you type an area, e.g. "الخدمة" → "Ministry".
const CATEGORY_LABELS = { Work: "العمل", Ministry: "الخدمة", Personal: "شخصي", Home: "المنزل" };
const CATEGORY_NAMES = { Work: "Work", Ministry: "Ministry & Service", Personal: "Personal", Home: "Home" };
const PRIORITY_LABELS = { high: "High priority", medium: "Medium priority", low: "Low priority" };


// ---------- 2. The app's "state" (what we remember while the page is open) ----------
// Each task is an "object" that looks like:
// { id: 1712345678, text: "شراء خبز", done: false, category: "Home",
//   priority: "medium", dueDate: "2026-12-06", dueTime: "15:30", endTime: "16:30",
//   color: "#3B82F6", notified: false }

// Bright colors you can give a task ("" = use its area's color)
const TASK_COLORS = [
    { key: "",        label: "Area color" },
    { key: "#3B82F6", label: "Blue" },
    { key: "#8B5CF6", label: "Purple" },
    { key: "#EC4899", label: "Pink" },
    { key: "#EF4444", label: "Red" },
    { key: "#F97316", label: "Orange" },
    { key: "#F5B700", label: "Yellow" },
    { key: "#22C55E", label: "Green" },
    { key: "#14B8A6", label: "Teal" },
    { key: "#0EA5E9", label: "Sky" }
];

let tasks = loadTasks();

let currentStatus = "all";    // "all", "active" or "completed"
let currentCategory = "all";  // "all" or a category name
let searchText = "";

// The day chosen in the "Tasks" page's day strip:
// "all" (every task), "none" (tasks with no date) or a date like "2026-12-06".
let listDay = todayString();
let centerDayStrip = true;   // scroll the chosen day into the middle on the next draw

// The app always opens on "Today", your home page.
// (Which page you were on is still saved under VIEW_KEY, but not used at start.)
let currentView = "today";

let profile = loadProfile();     // null until you create one

let calendarMonth = new Date();
let selectedDate = todayString();

let newTaskId = null;


// ---------- 3. Saving and loading ----------

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        console.warn("Could not save tasks:", error);
    }
    scheduleReminderSync();   // tell the server about the new reminder times
}

function loadTasks() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const list = saved ? JSON.parse(saved) : [];

        return list.map(function (task) {
            return {
                id: task.id,
                text: task.text,
                done: task.done,
                // An unknown category falls back to "Personal" so nothing breaks
                // Any area name is allowed now (yours too); an empty one becomes "Personal"
                category: typeof task.category === "string" && task.category.trim() !== ""
                    ? task.category.trim().slice(0, 30)
                    : "Personal",
                priority: PRIORITY_LABELS[task.priority] ? task.priority : "medium",
                dueDate: task.dueDate || "",
                dueTime: task.dueTime || "",
                endTime: cleanEndTime(task.dueTime || "", task.endTime || ""),
                color: TASK_COLORS.some(function (c) { return c.key === task.color; }) ? task.color : "",
                notified: task.notified || false
            };
        });
    } catch (error) {
        return [];
    }
}

// Reads the saved profile. Anything broken or empty counts as "no profile".
function loadProfile() {
    try {
        const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
        if (saved && typeof saved.name === "string" && saved.name.trim() !== "") {
            return {
                name: saved.name.trim().slice(0, 40),
                goal: typeof saved.goal === "string" ? saved.goal.trim().slice(0, 140) : ""
            };
        }
    } catch (error) { /* ignore and start without a profile */ }
    return null;
}

function saveSetting(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        console.warn("Could not save setting:", error);
    }
}
function loadSetting(key, fallback) {
    try {
        return localStorage.getItem(key) || fallback;
    } catch (error) {
        return fallback;
    }
}


// ---------- 4. Date, time and word helpers ----------

function toDateString(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
}

function todayString() {
    return toDateString(new Date());
}

function parseDate(dateText) {
    const parts = dateText.split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

// "2026-12-06" → "Sun, Dec 6"
function formatDate(dateText) {
    return parseDate(dateText).toLocaleDateString(LIST_LOCALE, { weekday: "short", month: "short", day: "numeric" });
}

// "15:30" → "3:30 PM"
function formatTime(timeText) {
    const parts = timeText.split(":");
    const date = new Date(2000, 0, 1, Number(parts[0]), Number(parts[1]));
    return date.toLocaleTimeString(LIST_LOCALE, { hour: "numeric", minute: "2-digit" });
}

// "13:30" → 810 (minutes since midnight)
function minutesOf(timeText) {
    const parts = timeText.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
}

// An end time only counts if it's after the start time.
function cleanEndTime(start, end) {
    return start && end && minutesOf(end) > minutesOf(start) ? end : "";
}

// "3:00 PM", or "3:00 PM – 4:30 PM" when the task has an end time
function timeRange(task) {
    if (!task.dueTime) return "";
    return task.endTime ? formatTime(task.dueTime) + " – " + formatTime(task.endTime) : formatTime(task.dueTime);
}

// White text on dark colors, dark text on light ones (like yellow)
function textOn(hex) {
    const n = parseInt(hex.slice(1), 16);
    const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    return light > 175 ? "#2A2100" : "#FFFFFF";
}

// A row of colored dots to pick from. The chosen color is kept in holder.dataset.value.
function buildColorPicker(holder, value) {
    holder.innerHTML = "";
    holder.dataset.value = value || "";
    TASK_COLORS.forEach(function (color) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "color-dot" + (color.key === "" ? " auto" : "");
        if (color.key) dot.style.backgroundColor = color.key;
        dot.title = color.label;
        dot.setAttribute("aria-label", color.label);
        dot.setAttribute("aria-pressed", String(color.key === holder.dataset.value));
        dot.addEventListener("click", function () {
            holder.dataset.value = color.key;
            holder.querySelectorAll(".color-dot").forEach(function (d) { d.setAttribute("aria-pressed", "false"); });
            dot.setAttribute("aria-pressed", "true");
        });
        holder.appendChild(dot);
    });
}

function reminderMoment(task) {
    const date = parseDate(task.dueDate);
    const parts = task.dueTime.split(":");
    date.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
    return date;
}

// "2026-12-06" moved by a number of days, e.g. shiftDate("2026-12-06", 1) → "2026-12-07"
function shiftDate(dateText, days) {
    const date = parseDate(dateText);
    date.setDate(date.getDate() + days);
    return toDateString(date);
}

function byDueDate(a, b) {
    const aKey = (a.dueDate || "9999-99-99") + (a.dueTime || "99:99");
    const bKey = (b.dueDate || "9999-99-99") + (b.dueTime || "99:99");
    return aKey < bKey ? -1 : aKey > bKey ? 1 : 0;
}

// "1 task", "2 tasks", "no tasks"
function countTasks(n) {
    if (n === 0) return "no tasks";
    return n + (n === 1 ? " task" : " tasks");
}

// Makes a small SVG icon from the icon library in index.html, e.g. createIcon("i-bell").
function createIcon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + name);
    svg.appendChild(use);
    return svg;
}


// Typing a task or a checklist item: each new word starts with a capital letter
// ("send payslip" → "Send Payslip"), without pressing Shift.
// Only the letter you just typed changes, so you can still fix a word by hand
// (e.g. "iPhone"). Arabic has no capitals, so it is not touched.
function capitalizeWords(input) {
    input.setAttribute("autocapitalize", "words");   // phone keyboards do the same
    input.addEventListener("input", function (event) {
        if (event.inputType !== "insertText" || !event.data || event.isComposing) return;
        const end = input.selectionEnd;
        if (end === null || end !== input.selectionStart) return;
        const start = end - event.data.length;
        if (start < 0) return;
        const before = start === 0 ? "" : input.value.charAt(start - 1);
        const letter = input.value.charAt(start);
        if ((before === "" || /\s/.test(before)) && letter !== letter.toUpperCase()) {
            input.value = input.value.slice(0, start) + letter.toUpperCase() + input.value.slice(start + 1);
            input.setSelectionRange(end, end);
        }
    });
}

// ---------- 5. Choosing which tasks to show ----------

// Does this task belong to the day chosen in the day strip?
function matchesListDay(task) {
    if (listDay === "all") return true;
    if (listDay === "none") return task.dueDate === "";
    if (listDay === "overdue") return !task.done && task.dueDate !== "" && task.dueDate < todayString();
    return task.dueDate === listDay;
}

// The "Tasks" page: filters + the chosen day, sorted by time (earliest first).
// While you search, the day is ignored, so you can find a task on any day.
function getFilteredTasks() {
    return tasks.filter(function (task) {
        if (currentStatus === "active" && task.done) return false;
        if (currentStatus === "completed" && !task.done) return false;
        if (currentCategory !== "all" && task.category !== currentCategory) return false;
        if (searchText !== "") return task.text.toLowerCase().includes(searchText);
        return matchesListDay(task);
    }).sort(byDueDate);
}

function getTodayTasks() {
    const today = todayString();
    return tasks
        .filter(function (task) {
            return !task.done && task.dueDate !== "" && task.dueDate <= today;
        })
        .sort(byDueDate);
}

function getTasksOn(dateText) {
    return tasks
        .filter(function (task) { return task.dueDate === dateText; })
        .sort(byDueDate);
}

function getVisibleTasks() {
    if (currentView === "today") return getTodayTasks();
    if (currentView === "calendar") return getTasksOn(selectedDate);
    return getFilteredTasks();
}


// ---------- 6. Drawing the page ----------

function renderTasks() {
    hideTaskHoverTip();     // the task under the mouse may be redrawn
    refreshAreaOptions();   // your own areas, in both dropdowns
    // The "Tasks" page is a clean list: style.css hides the message, stats,
    // Daily Ascent and Quick Add while this class is on.
    document.body.classList.toggle("tasks-page", currentView === "all");
    // The Calendar page: the calendar fills the page (no message, stats or Daily Ascent).
    document.body.classList.toggle("calendar-page", currentView === "calendar");
    // The Notes page: only the notes (style.css hides everything else).
    document.body.classList.toggle("notes-page", currentView === "notes");
    notesPanel.hidden = currentView !== "notes";
    if (currentView === "notes") renderNotes();
    // The Day Checklist page: only today's quick checklist.
    document.body.classList.toggle("checklist-page", currentView === "checklist");
    checklistPanel.hidden = currentView !== "checklist";
    if (currentView === "checklist") renderChecklist();
    toolbar.hidden = currentView !== "all";
    calendar.hidden = currentView !== "calendar";
    if (currentView !== "calendar") calChecklist.hidden = true;

    if (currentView === "all") {
        renderDayStrip();
        tasksHeading.textContent = listHeading();
    } else if (currentView === "today") {
        tasksHeading.textContent = "Today";
    } else {
        tasksHeading.textContent = "Tasks on " + formatDate(selectedDate);
        renderCalendar();
        renderCalendarChecklist();
    }

    const visibleTasks = getVisibleTasks();

    taskList.innerHTML = "";
    visibleTasks.forEach(function (task) {
        taskList.appendChild(createTaskElement(task));
    });
    newTaskId = null;

    updateCounter(visibleTasks);
    updateTodayCount();
    updateStats();
    updateAreas();
    updateAscent();
    updateEmptyMessage(visibleTasks);
}

// The title of the "Tasks" page, e.g. "Today · Sat, Dec 5" or "Work · Mon, Dec 7".
function listHeading() {
    let dayPart;
    if (searchText !== "") dayPart = "Search results";
    else if (listDay === "all") {
        dayPart = currentStatus === "active" ? "In progress"
            : currentStatus === "completed" ? "Completed"
            : "All Tasks";
    }
    else if (listDay === "none") dayPart = "No date";
    else if (listDay === "overdue") dayPart = "Overdue";
    else if (listDay === todayString()) dayPart = "Today · " + formatDate(listDay);
    else dayPart = formatDate(listDay);

    if (currentCategory === "all") return dayPart;
    if (listDay === "all" && searchText === "") return areaName(currentCategory);
    return areaName(currentCategory) + " · " + dayPart;
}

// The row of day buttons at the top of the "Tasks" page:
// All · No date · a week back … today … a month ahead.
function renderDayStrip() {
    const today = todayString();
    const oldScroll = dayStrip.scrollLeft;
    dayStrip.innerHTML = "";

    // Days that still have unfinished tasks get a small dot.
    const busyDays = new Set();
    tasks.forEach(function (task) {
        if (!task.done && task.dueDate !== "") busyDays.add(task.dueDate);
    });

    function addChip(value, topText, mainText, label, hasDot) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "day-chip";
        if (value === today) chip.classList.add("is-today");
        if (value === "all" || value === "none" || value === "overdue") chip.classList.add("day-chip-wide");
        if (value === "overdue") chip.classList.add("day-chip-late");
        const isActive = value === listDay;
        chip.classList.toggle("active", isActive);
        chip.setAttribute("aria-pressed", String(isActive));
        chip.setAttribute("aria-label", label);
        chip.dataset.day = value;

        const top = document.createElement("span");
        top.className = "day-chip-week";
        top.textContent = topText;
        const main = document.createElement("span");
        main.className = "day-chip-num";
        main.textContent = mainText;
        const dot = document.createElement("span");
        dot.className = "day-chip-dot";
        dot.style.visibility = hasDot ? "visible" : "hidden";

        chip.append(top, main, dot);
        dayStrip.appendChild(chip);
    }

    addChip("all", "Every", "All", "All tasks", false);
    addChip("none", "Tasks with", "No date", "Tasks with no date", false);

    // "Overdue" only shows up when something is late (or you chose it).
    const hasOverdue = tasks.some(function (task) {
        return !task.done && task.dueDate !== "" && task.dueDate < today;
    });
    if (hasOverdue || listDay === "overdue") {
        addChip("overdue", "Late", "Overdue", "Overdue tasks", hasOverdue);
    }

    // If you picked a day far away (from a task's date), make sure it is in the strip.
    let first = shiftDate(today, -7);
    let last = shiftDate(today, 30);
    if (listDay !== "all" && listDay !== "none" && listDay !== "overdue") {
        if (listDay < first) first = listDay;
        if (listDay > last) last = listDay;
    }

    for (let day = first; day <= last; day = shiftDate(day, 1)) {
        const date = parseDate(day);
        const week = day === today
            ? "Today"
            : date.toLocaleDateString(LIST_LOCALE, { weekday: "short" });
        const label = date.toLocaleDateString(LIST_LOCALE, { weekday: "long", month: "long", day: "numeric" });
        addChip(day, week, String(date.getDate()), label, busyDays.has(day));
    }

    // Keep the strip where it was, or bring the chosen day to the middle.
    dayStrip.scrollLeft = oldScroll;
    if (centerDayStrip && !toolbar.hidden) {
        const active = dayStrip.querySelector(".day-chip.active");
        if (active) {
            const target = active.offsetLeft - (dayStrip.clientWidth - active.offsetWidth) / 2;
            dayStrip.scrollLeft = target;
        }
    }
    centerDayStrip = false;
}

dayStrip.addEventListener("click", function (event) {
    const chip = event.target.closest(".day-chip");
    if (!chip) return;
    listDay = chip.dataset.day;
    renderTasks();
});

function updateCounter(visibleTasks) {
    if (currentView === "today") {
        const n = visibleTasks.length;
        taskCounter.textContent = n === 0 ? "" : countTasks(n) + " due today or overdue";
        return;
    }
    if (currentView === "calendar") {
        taskCounter.textContent = "";
        return;
    }

    // One day chosen: count that day's tasks only.
    if (listDay !== "all" && searchText === "") {
        const dayTasks = tasks.filter(function (task) {
            if (currentCategory !== "all" && task.category !== currentCategory) return false;
            return matchesListDay(task);
        });
        const dayLeft = dayTasks.filter(function (task) { return !task.done; }).length;
        const dayDone = dayTasks.length - dayLeft;
        if (dayTasks.length === 0) {
            taskCounter.textContent = "";
        } else if (dayLeft === 0) {
            taskCounter.textContent = "All done for this day!";
        } else {
            taskCounter.textContent = countTasks(dayLeft) + " left" + (dayDone > 0 ? " · " + dayDone + " done" : "");
        }
        return;
    }

    const left = tasks.filter(function (task) { return !task.done; }).length;
    if (tasks.length === 0) {
        taskCounter.textContent = "";
    } else if (left === 0) {
        taskCounter.textContent = "All done. Well done!";
    } else {
        taskCounter.textContent = countTasks(left) + " left";
    }
}

// The little number bubble on both "Today" buttons.
function updateTodayCount() {
    const n = getTodayTasks().length;
    todayCounts.forEach(function (bubble) {
        bubble.textContent = n;
        bubble.hidden = n === 0;
    });
}

// The daily briefing: due today, overdue, still open, and % finished.
function updateStats() {
    const today = todayString();
    let dueToday = 0;
    let overdue = 0;
    let left = 0;
    let done = 0;

    tasks.forEach(function (task) {
        if (task.done) {
            done++;
            return;
        }
        left++;
        if (task.dueDate === today) dueToday++;
        if (task.dueDate !== "" && task.dueDate < today) overdue++;
    });

    const percent = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);

    statToday.textContent = dueToday;
    statOverdue.textContent = overdue;
    statOverdue.classList.toggle("is-alert", overdue > 0);
    statLeft.textContent = left;
    statProgressText.textContent = percent + "%";
    statProgressBar.style.width = percent + "%";
    statProgress.setAttribute("aria-valuenow", String(percent));
}

// ---------- Areas: the 4 main ones + any you create ----------
const MAIN_AREAS = ["Work", "Ministry", "Personal", "Home"];

// Your own areas = every area used by a task that isn't one of the 4 main ones.
// (So when the last task of an area is deleted, the area disappears by itself.)
function getCustomAreas() {
    const found = [];
    tasks.forEach(function (task) {
        if (!MAIN_AREAS.includes(task.category) && !found.includes(task.category)) {
            found.push(task.category);
        }
    });
    return found;
}

// English name for the task list ("Ministry & Service", or your own name as you typed it)
function areaName(category) {
    return CATEGORY_NAMES[category] || category;
}

// Badge color: each main area has its own; your areas share one calm color.
function areaClass(category) {
    return MAIN_AREAS.includes(category) ? "category-" + category.toLowerCase() : "category-custom";
}

// Cleans up a typed area name, and reuses an existing area if it's the same name.
// e.g. "  work " → "Work", "الخدمة" → "Ministry", "study" → "Study" (if "Study" exists)
function matchArea(typed) {
    const name = typed.replace(/\s+/g, " ").trim().slice(0, 30);
    const lower = name.toLowerCase();
    const main = MAIN_AREAS.find(function (key) {
        return key.toLowerCase() === lower
            || CATEGORY_NAMES[key].toLowerCase() === lower
            || CATEGORY_LABELS[key] === name;
    });
    if (main) return main;
    const existing = getCustomAreas().find(function (area) { return area.toLowerCase() === lower; });
    return existing || name;
}

// Keeps both dropdowns (Quick Add "Area" and the filter) in step with your areas.
function refreshAreaOptions() {
    const custom = getCustomAreas();

    // If the chosen filter area no longer exists, go back to "All areas".
    if (currentCategory !== "all" && !MAIN_AREAS.includes(currentCategory) && !custom.includes(currentCategory)) {
        currentCategory = "all";
    }

    [categoryInput, categoryFilter].forEach(function (select) {
        const chosen = select.value;
        select.querySelectorAll("option[data-custom]").forEach(function (option) { option.remove(); });
        const newOption = select.querySelector('option[value="__new"]'); // only in Quick Add
        custom.forEach(function (area) {
            const option = new Option(area, area);
            option.dataset.custom = "true";
            select.insertBefore(option, newOption); // before "+ New area…", or at the end
        });
        const stillThere = [...select.options].some(function (option) { return option.value === chosen; });
        select.value = stillThere ? chosen : (select === categoryFilter ? "all" : "Personal");
    });
    categoryFilter.value = currentCategory;
}

// The areas in the sidebar: your own areas are added under the 4 main ones,
// then each shows how many open tasks it has, and which one is chosen.
function updateAreas() {
    areaList.querySelectorAll(".area-link.custom").forEach(function (link) { link.remove(); });
    getCustomAreas().forEach(function (area) {
        const link = document.createElement("button");
        link.type = "button";
        link.className = "area-link custom";
        link.dataset.category = area;

        const dot = document.createElement("span");
        dot.className = "area-dot category-custom";
        dot.setAttribute("aria-hidden", "true");

        const name = document.createElement("span");
        name.dir = "auto";
        name.textContent = area;

        const count = document.createElement("span");
        count.className = "area-count";

        link.append(dot, name, count);
        areaList.appendChild(link);
    });

    areaList.querySelectorAll(".area-link").forEach(function (link) {
        const category = link.dataset.category;
        const open = tasks.filter(function (task) {
            return !task.done && task.category === category;
        }).length;
        link.querySelector(".area-count").textContent = open;

        const isActive = currentView === "all" && currentCategory === category;
        link.classList.toggle("active", isActive);
        link.setAttribute("aria-pressed", String(isActive));
    });
}

// ---------- 6b. THE DAILY ASCENT ----------
// Every task due TODAY that you finish moves the stag one step up the mountain.
// Progress = finished tasks due today ÷ all tasks due today.
// It is about today only, so a new day starts again at Base Camp
// (old tasks stay exactly as they are).

const ASCENT_STAGES = [
    { en: "BASE CAMP",      ar: "معسكر البداية",    message: "كل رحلة تبدأ بخطوة واحدة." },
    { en: "FIRST STEPS",    ar: "الخطوات الأولى",   message: "أنت تبني زخمك." },
    { en: "ON THE RISE",    ar: "في منتصف الصعود",  message: "استمر. أنت تتقدم." },
    { en: "HIGHER GROUND",  ar: "أرض أعلى",          message: "أنت أقرب مما تظن." },
    { en: "SUMMIT REACHED", ar: "بلغت القمة",        message: "وصلت. بلغت القمة اليوم!" }
];

// 0–24% → 0, 25–49% → 1, 50–74% → 2, 75–99% → 3, 100% → 4
function ascentStageFor(percent) {
    if (percent >= 100) return 4;
    if (percent >= 75) return 3;
    if (percent >= 50) return 2;
    if (percent >= 25) return 1;
    return 0;
}

// Today's numbers, taken from the real tasks.
function getAscentProgress() {
    const today = todayString();
    const dueToday = tasks.filter(function (task) { return task.dueDate === today; });
    const done = dueToday.filter(function (task) { return task.done; }).length;
    const total = dueToday.length;
    // No tasks today = 0%, never "divide by zero"
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    return { today: today, done: done, total: total, percent: percent };
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let ascentShownPercent = null;   // where the stag is drawn right now
let ascentFrame = null;          // the running animation, so we can stop it
let ascentCelebrateTimer = null;
let ascentCelebratingStage = -1; // the milestone whose label is on screen (-1 = none)
let ascentStationDots = [];

// Places the stag (and the bronze "walked" line) at a percentage of the trail.
function drawAscent(percent) {
    const length = ascentTrail.getTotalLength();
    const walked = length * percent / 100;
    const point = ascentTrail.getPointAtLength(walked);
    ascentStag.setAttribute("transform", "translate(" + point.x.toFixed(1) + " " + point.y.toFixed(1) + ")");
    ascentProgress.style.strokeDasharray = length + " " + length;
    ascentProgress.style.strokeDashoffset = String(length - walked);
}

// Draws the 25% / 50% / 75% stations once, exactly on the trail.
function buildAscentStations() {
    const length = ascentTrail.getTotalLength();
    [0, 25, 50, 75].forEach(function (stop) {
        const point = ascentTrail.getPointAtLength(length * stop / 100);
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("class", "ascent-station");
        dot.setAttribute("cx", point.x.toFixed(1));
        dot.setAttribute("cy", point.y.toFixed(1));
        dot.setAttribute("r", "5");
        dot.dataset.stop = stop;
        ascentStations.appendChild(dot);
        ascentStationDots.push(dot);
    });
}

// ---------- Sound effects ----------
// The sounds are made by the browser itself (no sound files to download).
// Tap the speaker button at the top to turn them off or on.
const SOUND_KEY = "myday-sound";
const soundToggle = document.getElementById("sound-toggle");
let soundOn = loadSetting(SOUND_KEY, "on") !== "off";
let audioContext = null;

function getAudio() {
    if (!soundOn) return null;
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return null;
    if (!audioContext) audioContext = new AudioEngine();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
}

// One short note: frequency (Hz), when it starts (seconds from now), how long it rings.
function playTone(frequency, startIn, length, options) {
    const audio = getAudio();
    if (!audio) return;
    const settings = options || {};
    const when = audio.currentTime + startIn;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = settings.wave || "sine";
    oscillator.frequency.setValueAtTime(frequency, when);
    if (settings.slideTo) oscillator.frequency.exponentialRampToValueAtTime(settings.slideTo, when + length);
    volume.gain.setValueAtTime(0.0001, when);
    volume.gain.exponentialRampToValueAtTime(settings.volume || 0.18, when + 0.012);   // quick start
    volume.gain.exponentialRampToValueAtTime(0.0001, when + length);                   // soft fade
    oscillator.connect(volume);
    volume.connect(audio.destination);
    oscillator.start(when);
    oscillator.stop(when + length + 0.05);
}

const SOUNDS = {
    // Checking a task: a bright two-note "ding"
    check: function () {
        playTone(880, 0, 0.2, { volume: 0.16 });
        playTone(1318.5, 0.08, 0.4, { volume: 0.15 });
    },
    // Adding a task: a soft rising "pop", then a light note (different from the "ding" of checking)
    add: function () {
        playTone(392, 0, 0.12, { wave: "triangle", volume: 0.16, slideTo: 784 });
        playTone(587.3, 0.1, 0.22, { wave: "triangle", volume: 0.12 });
    },
    // Un-checking: a soft low "tick"
    uncheck: function () {
        playTone(520, 0, 0.14, { wave: "triangle", volume: 0.1, slideTo: 360 });
    },
    // The stag walking: soft hoof steps, climbing in pitch going up (falling going down)
    steps: function (walkTime, goingUp) {
        const count = Math.max(2, Math.min(8, Math.round(walkTime / 230)));
        const gap = walkTime / 1000 / count;
        for (let i = 0; i < count; i++) {
            const pitch = goingUp ? 190 + i * 18 : 300 - i * 18;
            playTone(pitch, i * gap, 0.09, { wave: "triangle", volume: 0.22, slideTo: pitch * 0.55 });
        }
    },
    // A new station on the mountain: a little rising chime
    milestone: function () {
        [659.3, 784, 987.8].forEach(function (f, i) { playTone(f, i * 0.09, 0.45, { volume: 0.12 }); });
    },
    // The summit: a short fanfare
    summit: function () {
        [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { playTone(f, i * 0.12, 0.6, { volume: 0.13 }); });
        playTone(1046.5, 0.55, 1.1, { volume: 0.1 });
        playTone(1568, 0.6, 1.0, { volume: 0.06 });
    }
};

function playSound(name, a, b) {
    try {
        SOUNDS[name](a, b);
    } catch (error) { /* no sound on this device: carry on quietly */ }
}

function updateSoundButton() {
    soundToggle.classList.toggle("muted", !soundOn);
    soundToggle.setAttribute("aria-pressed", String(soundOn));
    soundToggle.setAttribute("aria-label", soundOn ? "إيقاف الأصوات" : "تشغيل الأصوات");
    soundToggle.title = soundOn ? "الأصوات: شغالة" : "الأصوات: مقفولة";
}

soundToggle.addEventListener("click", function () {
    soundOn = !soundOn;
    saveSetting(SOUND_KEY, soundOn ? "on" : "off");
    updateSoundButton();
    if (soundOn) playSound("check");   // a little sample so you hear it's on
});
updateSoundButton();


// Walks the stag along the trail from where it is to the new percentage.
// Returns how long the walk takes (milliseconds).
function moveStag(target) {
    const firstDraw = ascentShownPercent === null;   // opening the app: walk quietly
    const from = firstDraw ? 0 : ascentShownPercent;
    ascentShownPercent = target;
    if (ascentFrame) cancelAnimationFrame(ascentFrame);

    if (prefersReducedMotion.matches || from === target) {
        drawAscent(target);
        ascentStag.classList.remove("moving");
        return 0;
    }

    const duration = 500 + 1100 * Math.abs(target - from) / 100;
    const start = performance.now();
    ascentStag.classList.add("moving");
    if (!firstDraw) playSound("steps", duration, target > from);

    function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // smooth start and stop
        drawAscent(from + (target - from) * eased);
        if (t < 1) {
            ascentFrame = requestAnimationFrame(step);
        } else {
            ascentFrame = null;
            ascentStag.classList.remove("moving");
        }
    }
    ascentFrame = requestAnimationFrame(step);
    return duration;
}

function loadAscentMemory(today) {
    try {
        const saved = JSON.parse(localStorage.getItem(ASCENT_KEY) || "{}");
        if (saved.date === today && typeof saved.level === "number") return saved;
    } catch (error) { /* ignore and start fresh */ }
    return { date: today, level: 0 };
}

// The short "new milestone" moment. Shown once per milestone per day.
function celebrateMilestone(stageIndex, delay) {
    clearTimeout(ascentCelebrateTimer);
    ascentCelebrateTimer = setTimeout(function () {
        const stage = ASCENT_STAGES[stageIndex];
        ascentMilestone.textContent = stageIndex === 4
            ? "بلغت القمة · SUMMIT REACHED"
            : "محطة جديدة: " + stage.ar;
        ascentMilestone.classList.add("show");
        playSound(stageIndex === 4 ? "summit" : "milestone");
        ascentCard.classList.remove("celebrate");
        void ascentCard.offsetWidth;          // restart the ring animation
        ascentCard.classList.add("celebrate");

        ascentCelebrateTimer = setTimeout(function () {
            ascentCelebratingStage = -1;
            ascentMilestone.classList.remove("show");
            ascentCard.classList.remove("celebrate");
        }, 4000);
    }, delay);
}

function updateAscent() {
    if (ascentStationDots.length === 0) buildAscentStations();

    const progress = getAscentProgress();
    const stageIndex = ascentStageFor(progress.percent);
    const stage = ASCENT_STAGES[stageIndex];

    ascentPercent.textContent = progress.percent + "%";
    ascentCount.textContent = progress.total === 0
        ? "لا مهام اليوم"
        : progress.done + " / " + progress.total + " مهام اليوم";
    ascentStageAr.textContent = stage.ar;
    ascentStageEn.textContent = stage.en;
    ascentMessage.textContent = progress.total === 0
        ? "لا مهام بتاريخ اليوم بعد. أضف مهمة لليوم وابدأ الصعود."
        : stage.message;
    ascentCard.classList.toggle("is-summit", stageIndex === 4);
    ascentSvg.setAttribute("aria-label",
        "الأيّل عند " + stage.ar + "، " + progress.percent + "% من مهام اليوم");

    ascentStationDots.forEach(function (dot) {
        dot.classList.toggle("reached", progress.total > 0 && progress.percent >= Number(dot.dataset.stop));
    });

    const walkTime = moveStag(progress.percent);

    // A milestone is celebrated only the first time you reach it today,
    // so refreshing the page or un-checking and re-checking doesn't repeat it.
    const memory = loadAscentMemory(progress.today);
    if (stageIndex > memory.level) {
        memory.level = stageIndex;
        saveSetting(ASCENT_KEY, JSON.stringify(memory));
        ascentCelebratingStage = stageIndex;
        celebrateMilestone(stageIndex, walkTime);
    } else if (stageIndex < ascentCelebratingStage) {
        // A task was un-checked while a milestone label was showing: take it down.
        clearTimeout(ascentCelebrateTimer);
        ascentCelebratingStage = -1;
        ascentMilestone.classList.remove("show");
        ascentCard.classList.remove("celebrate");
    }
}

function updateEmptyMessage(visibleTasks) {
    if (visibleTasks.length > 0) {
        emptyMessage.hidden = true;
        return;
    }
    emptyMessage.hidden = false;

    if (currentView === "today") {
        emptyMessage.textContent = "Nothing due today. A calm day, steady steps.";
    } else if (currentView === "calendar") {
        emptyMessage.textContent = "No tasks on this day. Add one above: the due date is already set.";
    } else if (tasks.length === 0) {
        emptyMessage.textContent = "No tasks yet. Add your first step above!";
    } else if (searchText === "" && listDay === "overdue") {
        emptyMessage.textContent = "Nothing overdue. Well done!";
    } else if (searchText === "" && listDay === "none") {
        emptyMessage.textContent = "No tasks without a date here.";
    } else if (searchText === "" && listDay !== "all") {
        emptyMessage.textContent = "No tasks on this day. Pick another day, or tap Add.";
    } else {
        emptyMessage.textContent = "No tasks match your search or filters.";
    }
}

// Makes one small label ("badge"). An optional icon goes before the words.
function createBadge(text, className, iconName) {
    const badge = document.createElement("span");
    badge.className = "badge " + className;
    if (iconName) {
        badge.appendChild(createIcon(iconName));
    }
    badge.appendChild(document.createTextNode(text));
    return badge;
}

// Builds ONE <li> for ONE task:
// [checkbox] [text + details] [Edit] [Delete]
function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = "task priority-" + task.priority;
    li.dataset.id = task.id;   // lets the calendar find this task in the list
    if (task.done) li.classList.add("done");
    if (task.color) {
        li.classList.add("has-color");
        li.style.setProperty("--task-color", task.color);
    }
    if (task.id === newTaskId) li.classList.add("task-enter");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Mark as done: " + task.text);
    checkbox.addEventListener("change", function () {
        task.done = checkbox.checked;
        playSound(task.done ? "check" : "uncheck");
        saveTasks();
        renderTasks();
    });

    const main = document.createElement("div");
    main.className = "task-main";

    // textContent (not innerHTML) so typed text can never be treated as code.
    const text = document.createElement("span");
    text.className = "task-text";
    text.dir = "auto"; // an Arabic task still reads right-to-left
    text.textContent = task.text;

    const details = document.createElement("div");
    details.className = "task-details";
    details.appendChild(createBadge(areaName(task.category), areaClass(task.category)));
    details.appendChild(createBadge(PRIORITY_LABELS[task.priority], "priority-badge"));

    if (task.dueDate) {
        const today = todayString();
        const timePart = task.dueTime ? (task.endTime ? ", " : " at ") + timeRange(task) : "";
        let label = "Due " + formatDate(task.dueDate) + timePart;
        let className = "due";

        if (!task.done && task.dueDate < today) {
            label = "Overdue: " + formatDate(task.dueDate) + timePart;
            className = "due overdue";
        } else if (!task.done && task.dueDate === today) {
            label = "Today" + timePart;
            className = "due today";
        }
        details.appendChild(createBadge(label, className, "i-calendar"));
    }

    if (task.dueTime && !task.done && !task.notified) {
        details.appendChild(createBadge("Reminder on", "reminder", "i-bell"));
    }

    main.append(text, details);

    // "Add to Calendar": only for unfinished tasks that have a date
    let calendarButton = null;
    if (task.dueDate && !task.done) {
        calendarButton = document.createElement("button");
        calendarButton.type = "button";
        calendarButton.className = "secondary cal-btn";
        calendarButton.title = "Add to Calendar";
        calendarButton.setAttribute("aria-label", "Add to Calendar: " + task.text);
        calendarButton.appendChild(createIcon("i-calendar-plus"));
        calendarButton.addEventListener("click", function () {
            addToCalendar(task);
        });
    }

    // "Show in Calendar": opens AYYEL's Calendar on this task's day and points at it
    let showButton = null;
    if (task.dueDate) {
        showButton = document.createElement("button");
        showButton.type = "button";
        showButton.className = "secondary cal-btn";
        showButton.title = "Show in Calendar";
        showButton.setAttribute("aria-label", "Show in Calendar: " + task.text);
        showButton.appendChild(createIcon("i-calendar-show"));
        showButton.addEventListener("click", function () {
            showTaskInCalendar(task);
        });
    }

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.className = "secondary";
    editButton.setAttribute("aria-label", "Edit: " + task.text);
    editButton.addEventListener("click", function () {
        startEditing(li, task);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.className = "danger";
    deleteButton.setAttribute("aria-label", "Delete: " + task.text);
    deleteButton.addEventListener("click", function () {
        deleteButton.disabled = true;
        li.classList.add("task-leave");
        setTimeout(function () {
            tasks = tasks.filter(function (t) { return t.id !== task.id; });
            saveTasks();
            renderTasks();
        }, 200);
    });

    const actions = document.createElement("div");
    actions.className = "task-actions";
    if (calendarButton) actions.appendChild(calendarButton);
    if (showButton) actions.appendChild(showButton);
    actions.append(editButton, deleteButton);

    li.append(checkbox, main, actions);
    return li;
}


// ---------- 6c. "Add to Calendar" (iPhone Calendar, Google, Outlook…) ----------
// We build a small ".ics" calendar file for ONE task. Every calendar app understands it.
// It includes an alert, so your phone reminds you even when AYYEL is closed.
// It only goes one way: changing the task in AYYEL later won't change the calendar.

// Calendar files need special characters "escaped" (\ ; , and new lines).
function icsText(text) {
    return text
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");
}

// "2026-12-06" → "20261206"
function icsDate(dateText) {
    return dateText.replace(/-/g, "");
}

// A Date → "20261206T153000" (your local time)
function icsLocalTime(date) {
    return icsDate(toDateString(date)) + "T"
        + String(date.getHours()).padStart(2, "0")
        + String(date.getMinutes()).padStart(2, "0") + "00";
}

// When the task ends: its end time, or 30 minutes after it starts
function endMoment(task) {
    const start = reminderMoment(task);
    if (!task.endTime) return new Date(start.getTime() + 30 * 60000);
    const end = parseDate(task.dueDate);
    const parts = task.endTime.split(":");
    end.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
    return end;
}

function buildCalendarFile(task) {
    const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//AYYEL//Tasks//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:ayyel-" + task.id + "@ayyel",
        "DTSTAMP:" + now,
        "SUMMARY:" + icsText(task.text),
        "DESCRIPTION:" + icsText("AYYEL · " + areaName(task.category) + " · " + PRIORITY_LABELS[task.priority])
    ];

    if (task.dueTime) {
        // A task with a time: from start to end (or 30 minutes), with an alert right at the start
        const start = reminderMoment(task);
        const end = endMoment(task);
        lines.push("DTSTART:" + icsLocalTime(start), "DTEND:" + icsLocalTime(end));
        lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(task.text), "TRIGGER:PT0M", "END:VALARM");
    } else {
        // A task with only a date: an all-day event, with an alert at 9:00 that morning
        const nextDay = parseDate(task.dueDate);
        nextDay.setDate(nextDay.getDate() + 1);
        lines.push("DTSTART;VALUE=DATE:" + icsDate(task.dueDate), "DTEND;VALUE=DATE:" + icsDate(toDateString(nextDay)));
        lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(task.text), "TRIGGER:PT9H", "END:VALARM");
    }

    lines.push("END:VEVENT", "END:VCALENDAR");
    return lines.join("\r\n") + "\r\n"; // calendar files use "\r\n" line endings
}

// iPhones and iPads (newer iPads say they are a Mac, but they have a touch screen)
function isAppleMobile() {
    return /iPhone|iPad|iPod/.test(navigator.userAgent)
        || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

// Chrome, Firefox or Edge on an iPhone (they block the direct "data:" trick that Safari allows)
function isOtherIosBrowser() {
    return /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
}

// Saves the calendar file to the device ("Downloads"); opening it adds the event.
function downloadCalendarFile(task) {
    const blob = new Blob([buildCalendarFile(task)], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "ayyel-task.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 4000);
}

// Apple Calendar on iPhone/iPad:
//  1. Best: open "ayyel-event.ics". Our service worker (sw.js) builds it on the spot
//     and sends it as a real calendar file, which every iPhone accepts.
//  2. If the service worker isn't running yet: the older "data:" trick.
// On a computer: download the file.
function addToAppleCalendar(task) {
    const file = buildCalendarFile(task);
    if (isAppleMobile() && "serviceWorker" in navigator && navigator.serviceWorker.controller) {
        window.location.href = "ayyel-event.ics?d=" + encodeURIComponent(file);
        return;
    }
    if (isAppleMobile() && !isOtherIosBrowser()) {
        window.location.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(buildCalendarFile(task));
        return;
    }
    downloadCalendarFile(task);
}

// Google Calendar: opens Google's "new event" page, already filled in.
// (Google uses your own default notification, usually 30 minutes before.)
function addToGoogleCalendar(task) {
    let dates;
    if (task.dueTime) {
        dates = icsLocalTime(reminderMoment(task)) + "/" + icsLocalTime(endMoment(task));
    } else {
        dates = icsDate(task.dueDate) + "/" + icsDate(shiftDate(task.dueDate, 1));
    }
    const params = new URLSearchParams({
        action: "TEMPLATE",
        text: task.text,
        dates: dates,
        details: "AYYEL · " + areaName(task.category) + " · " + PRIORITY_LABELS[task.priority]
    });
    try {
        params.set("ctz", Intl.DateTimeFormat().resolvedOptions().timeZone);
    } catch (error) { /* no time zone info: Google uses the account's own */ }
    window.open("https://calendar.google.com/calendar/render?" + params.toString(), "_blank", "noopener");
}

// The little "which calendar?" window
const calDialog = document.getElementById("cal-dialog");
const calTaskText = document.getElementById("cal-task");
let calTask = null;

function addToCalendar(task) {
    calTask = task;
    const timePart = task.dueTime ? ", " + timeRange(task) : "";
    // Name on one line, date on the next (so Arabic and English don't get mixed up)
    calTaskText.textContent = "";
    const nameLine = document.createElement("span");
    nameLine.className = "cal-task-name";
    nameLine.dir = "auto";
    nameLine.textContent = task.text;
    const dateLine = document.createElement("span");
    dateLine.textContent = formatDate(task.dueDate) + timePart;
    calTaskText.append(nameLine, dateLine);
    // Put the most likely choice first: Apple on iPhone/Mac, Google on Android.
    const isAndroid = /Android/.test(navigator.userAgent);
    calDialog.querySelector(".cal-body").insertBefore(
        document.getElementById(isAndroid ? "cal-google" : "cal-apple"),
        document.getElementById(isAndroid ? "cal-apple" : "cal-google")
    );
    calDialog.showModal();
}

function chooseCalendar(action) {
    const task = calTask;
    calDialog.close();
    if (task) action(task);
}

document.getElementById("cal-apple").addEventListener("click", function () { chooseCalendar(addToAppleCalendar); });
document.getElementById("cal-google").addEventListener("click", function () { chooseCalendar(addToGoogleCalendar); });
document.getElementById("cal-file").addEventListener("click", function () { chooseCalendar(downloadCalendarFile); });
document.getElementById("cal-close").addEventListener("click", function () { calDialog.close(); });
// Tap outside the window to close it
calDialog.addEventListener("click", function (event) {
    if (event.target === calDialog) calDialog.close();
});


// ---------- 7. The calendar: Day, Week or Month ----------

// Which calendar layout you picked. Phones start on "Day" (a week is too wide for them).
let calMode = loadSetting("myday-calmode", window.innerWidth < 600 ? "day" : "week");
if (!["day", "week", "month"].includes(calMode)) calMode = "week";

// Each area fills its task boxes with one solid color.
// The 4 main areas use the brand colors (see --fill-* in style.css).
// Areas you create get a color from this list, always the same one for the same name.
const CUSTOM_FILLS = ["#3E5C76", "#7D5A7A", "#5E7D5B", "#8A6B3F", "#4F6D7A", "#6B5B95"];

function areaFill(category) {
    const key = category.toLowerCase();
    if (MAIN_AREAS.includes(category)) {
        return { bg: "var(--fill-" + key + ")", fg: "var(--fill-" + key + "-text)" };
    }
    let sum = 0;
    for (let i = 0; i < category.length; i++) sum += category.charCodeAt(i);
    return { bg: CUSTOM_FILLS[sum % CUSTOM_FILLS.length], fg: "#F4F1E9" };
}

function paintArea(element, category) {
    const fill = areaFill(category);
    element.style.backgroundColor = fill.bg;
    element.style.color = fill.fg;
}

// A task's own color if you picked one, otherwise its area's color
function paintTask(element, task) {
    if (task.color) {
        element.style.backgroundColor = task.color;
        element.style.color = textOn(task.color);
    } else {
        paintArea(element, task.category);
    }
}

// How tall one hour is in the Day / Week calendar
const HOUR_HEIGHT = 56;

// "13:30" → 13
function hourOf(timeText) {
    return Number(timeText.split(":")[0]);
}

// "7 AM", "1 PM"
function hourLabel(hour) {
    return new Date(2000, 0, 1, hour).toLocaleTimeString(LIST_LOCALE, { hour: "numeric" });
}

// The 7 days (Sunday → Saturday) of the week that holds this date
function weekDays(dateText) {
    // The week starts on Saturday: Sat, Sun, Mon … Fri
    const start = shiftDate(dateText, -((parseDate(dateText).getDay() + 1) % 7));
    const days = [];
    for (let i = 0; i < 7; i++) days.push(shiftDate(start, i));
    return days;
}

// Picking a day: the list under the calendar follows, and so does Quick Add's date.
function selectCalendarDay(dateText) {
    selectedDate = dateText;
    dueInput.value = dateText;
    calendarMonth = parseDate(dateText);
}

function renderCalendar() {
    calModeButtons.forEach(function (button) {
        const isActive = button.dataset.mode === calMode;
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
    calSchedule.hidden = calMode === "month";
    calMonth.hidden = calMode !== "month";

    if (calMode === "month") {
        renderMonth();
    } else {
        renderSchedule();
    }
}

// Hover a task in the calendar with the mouse: a small box shows its full text.
// (Boxes in the calendar are often too small for the whole name.) Mouse only: on a phone, a tap already opens the task.
const taskHoverTip = document.createElement("div");
taskHoverTip.className = "task-hover-tip";
taskHoverTip.setAttribute("role", "tooltip");
taskHoverTip.hidden = true;
document.body.appendChild(taskHoverTip);

function hideTaskHoverTip() {
    taskHoverTip.hidden = true;
}

function showTaskHoverTip(element, task) {
    if (calPress && calPress.dragging) return;   // no tip while you drag a task
    taskHoverTip.innerHTML = "";
    const text = document.createElement("div");
    text.className = "task-hover-tip-text";
    text.dir = "auto";
    text.textContent = task.text;
    const meta = document.createElement("div");
    meta.className = "task-hover-tip-meta";
    meta.dir = "ltr";   // time, area and priority are English
    meta.textContent = [task.dueTime ? timeRange(task) : "", areaName(task.category), task.done ? "✓ Done" : PRIORITY_LABELS[task.priority]]
        .filter(Boolean).join(" · ");
    taskHoverTip.append(text, meta);
    paintTask(taskHoverTip, task);   // the same color as the task itself
    taskHoverTip.classList.toggle("done", task.done === true);   // done: crossed out, like the task
    taskHoverTip.hidden = false;

    // Below the task if there is room, otherwise above it; always inside the window.
    const box = element.getBoundingClientRect();
    const tip = taskHoverTip.getBoundingClientRect();
    const gap = 6;
    let top = box.bottom + gap;
    if (top + tip.height > window.innerHeight - 8) top = Math.max(8, box.top - tip.height - gap);
    const left = Math.min(Math.max(8, box.left), window.innerWidth - tip.width - 8);
    taskHoverTip.style.top = top + "px";
    taskHoverTip.style.left = left + "px";
}

function addTaskHoverTip(element, task) {
    element.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "mouse") showTaskHoverTip(element, task);
    });
    element.addEventListener("pointerleave", hideTaskHoverTip);
    element.addEventListener("click", hideTaskHoverTip);
}
window.addEventListener("scroll", hideTaskHoverTip, true);

// "Show in Calendar" on a task: open the Calendar on the task's day,
// then scroll to its box and make it glow for a moment.
function showTaskInCalendar(task) {
    selectCalendarDay(task.dueDate);
    showView("calendar");
    const box = document.querySelector('.cal-card[data-id="' + task.id + '"]');
    const target = box || calendar;   // month view or no time: just the calendar
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    if (box) {
        box.classList.add("cal-flash");
        setTimeout(function () { box.classList.remove("cal-flash"); }, 1800);
    }
}

// One task box in the Day/Week grid, filled with its area's color.
function createCalendarCard(task) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cal-card";
    card.dataset.id = task.id;
    if (task.done) card.classList.add("done");
    paintTask(card, task);

    const title = document.createElement("span");
    title.className = "cal-card-title";
    title.dir = "auto";
    title.textContent = task.text;

    const meta = document.createElement("span");
    meta.className = "cal-card-meta";
    meta.textContent = (task.dueTime ? timeRange(task) + " · " : "") + areaName(task.category);

    const status = document.createElement("span");
    status.className = "cal-card-status";
    status.textContent = task.done ? "✓ Done" : "● " + PRIORITY_LABELS[task.priority];

    card.append(title, meta, status);
    card.setAttribute("aria-label", task.text + ", " + meta.textContent + (task.done ? ", done" : ""));
    addTaskHoverTip(card, task);
    enableCalendarPress(card, task);

    // Tap a box: show that day's list below, and point at this task in it.
    card.addEventListener("click", function () {
        selectCalendarDay(task.dueDate);
        renderTasks();
        const item = taskList.querySelector('[data-id="' + task.id + '"]');
        if (item) {
            item.scrollIntoView({ behavior: "smooth", block: "center" });
            item.classList.add("task-flash");
            setTimeout(function () { item.classList.remove("task-flash"); }, 1600);
        }
    });
    return card;
}

// Tap an empty spot in the calendar: Quick Add gets that day and hour (one hour long).
function startTaskAt(dateText, hour) {
    selectCalendarDay(dateText);
    renderTasks();
    timeInput.value = hour === null ? "" : String(hour).padStart(2, "0") + ":00";
    endInput.value = hour === null || hour >= 23 ? "" : String(hour + 1).padStart(2, "0") + ":00";
    captureCard.scrollIntoView({ behavior: "smooth", block: "center" });
    taskInput.focus({ preventScroll: true });
}

// A task box shows as many WHOLE lines as fit in its height: a line that would be
// cut in half is shortened with "…" instead, and the lines after it are hidden.
// (Before, a one-hour task showed the top sliver of its last line.)
function fitCalendarCards(root) {
    root.querySelectorAll(".cal-card.timed:not(.short)").forEach(function (card) {
        const parts = Array.from(card.children);
        parts.forEach(function (part) {
            part.hidden = false;
            part.classList.remove("cal-clamped");
            part.style.removeProperty("--clamp");
        });
        if (card.clientHeight === 0) return;   // not on screen (another page is open)
        const bottom = card.clientHeight - parseFloat(getComputedStyle(card).paddingBottom);
        let full = false;
        parts.forEach(function (part) {
            if (full) {
                part.hidden = true;
                return;
            }
            const lineHeight = parseFloat(getComputedStyle(part).lineHeight) || 14;
            if (part.offsetTop + part.offsetHeight <= bottom + 0.5) return;   // fits whole
            const lines = Math.floor((bottom - part.offsetTop + 0.5) / lineHeight);
            if (lines < 1) {
                part.hidden = true;
            } else {
                part.classList.add("cal-clamped");
                part.style.setProperty("--clamp", lines);
            }
            full = true;
        });
    });
}

let fitCardsTimer = null;
window.addEventListener("resize", function () {
    clearTimeout(fitCardsTimer);
    fitCardsTimer = setTimeout(function () { fitCalendarCards(calSchedule); }, 120);
});
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { fitCalendarCards(calSchedule); });
}

// Places the timed tasks of one day. Tasks at the same time sit side by side.
function layoutDay(list, firstHour) {
    const items = list.filter(function (task) { return task.dueTime; }).map(function (task) {
        const start = minutesOf(task.dueTime);
        return { task: task, start: start, end: task.endTime ? minutesOf(task.endTime) : start + 60 };
    }).sort(function (a, b) { return a.start - b.start || b.end - a.end; });

    // Group tasks that overlap, then give each one a lane inside its group.
    let group = [];
    let groupEnd = -1;
    function finishGroup() {
        const lanes = [];   // when each lane is free again
        group.forEach(function (item) {
            let lane = lanes.findIndex(function (freeAt) { return freeAt <= item.start; });
            if (lane === -1) {
                lane = lanes.length;
                lanes.push(0);
            }
            lanes[lane] = item.end;
            item.lane = lane;
        });
        group.forEach(function (item) { item.lanes = lanes.length; });
    }
    items.forEach(function (item) {
        if (group.length > 0 && item.start >= groupEnd) {
            finishGroup();
            group = [];
            groupEnd = -1;
        }
        group.push(item);
        groupEnd = Math.max(groupEnd, item.end);
    });
    if (group.length > 0) finishGroup();

    return items.map(function (item) {
        const card = createCalendarCard(item.task);
        const top = (item.start - firstHour * 60) / 60 * HOUR_HEIGHT;
        const height = Math.max((item.end - item.start) / 60 * HOUR_HEIGHT, 24) - 2;
        card.classList.add("timed");
        if (height < 46) card.classList.add("short");
        card.style.top = top + "px";
        card.style.height = height + "px";
        card.style.left = "calc(" + (item.lane / item.lanes * 100) + "% + 2px)";
        card.style.width = "calc(" + (100 / item.lanes) + "% - 4px)";
        return card;
    });
}

// Day and Week: a grid with the hours down the side and one column per day.
function renderSchedule() {
    const today = todayString();
    const days = calMode === "day" ? [selectedDate] : weekDays(selectedDate);

    // Title: "Saturday, December 12, 2026" or "Dec 6 – 12, 2026"
    if (calMode === "day") {
        calendarTitle.textContent = parseDate(selectedDate)
            .toLocaleDateString(LIST_LOCALE, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    } else {
        const first = parseDate(days[0]);
        const last = parseDate(days[6]);
        const sameMonth = first.getMonth() === last.getMonth();
        calendarTitle.textContent = first.toLocaleDateString(LIST_LOCALE, { month: "short", day: "numeric" })
            + " – " + last.toLocaleDateString(LIST_LOCALE, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" })
            + ", " + last.getFullYear();
    }

    // Which hours to show: 7 AM to 10 PM, stretched if a task is earlier or later.
    const dayTasks = days.map(getTasksOn);
    let firstHour = 7;
    let lastHour = 22;
    dayTasks.forEach(function (list) {
        list.forEach(function (task) {
            if (!task.dueTime) return;
            const endMinutes = task.endTime ? minutesOf(task.endTime) : minutesOf(task.dueTime) + 60;
            firstHour = Math.min(firstHour, hourOf(task.dueTime));
            lastHour = Math.max(lastHour, Math.ceil(endMinutes / 60) - 1);
        });
    });
    lastHour = Math.min(lastHour, 23);
    const hasAllDay = dayTasks.some(function (list) {
        return list.some(function (task) { return !task.dueTime; });
    });

    calSchedule.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "cal-grid cal-" + calMode;
    grid.style.setProperty("--cal-days", days.length);

    // Row 1: the day names
    const corner = document.createElement("div");
    corner.className = "cal-corner";
    grid.appendChild(corner);
    days.forEach(function (day) {
        const head = document.createElement("button");
        head.type = "button";
        head.className = "cal-day-head";
        if (day === today) head.classList.add("is-today");
        if (day === selectedDate && calMode === "week") head.classList.add("is-selected");
        const date = parseDate(day);
        const week = document.createElement("span");
        week.className = "cal-day-week";
        week.textContent = date.toLocaleDateString(LIST_LOCALE, { weekday: "short" });
        const num = document.createElement("span");
        num.className = "cal-day-num";
        num.textContent = date.getDate();
        head.append(week, num);
        head.setAttribute("aria-label", formatDate(day));
        head.addEventListener("click", function () {
            selectCalendarDay(day);
            renderTasks();
        });
        grid.appendChild(head);
    });

    // Tasks with a date but no time: a row at the top
    if (hasAllDay) {
        const side = document.createElement("div");
        side.className = "cal-time cal-allday-label";
        side.textContent = "All day";
        grid.appendChild(side);
        days.forEach(function (day, index) {
            const cell = document.createElement("div");
            cell.className = "cal-cell cal-allday";
            cell.dataset.date = day;   // a task dropped or pasted here gets this day, with no time
            if (day === today) cell.classList.add("is-today");
            cell.addEventListener("click", function (event) {
                if (event.target === cell) startTaskAt(day, null);
            });
            enableCalendarPress(cell, null);
            dayTasks[index].filter(function (task) { return !task.dueTime; }).forEach(function (task) {
                cell.appendChild(createCalendarCard(task));
            });
            grid.appendChild(cell);
        });
    }

    // The hours: a column of times, then one tall column per day.
    // Each task box starts at its "From" time and is as tall as it lasts.
    const bodyHeight = (lastHour - firstHour + 1) * HOUR_HEIGHT;
    const hours = document.createElement("div");
    hours.className = "cal-hours";
    hours.style.height = bodyHeight + "px";
    for (let hour = firstHour; hour <= lastHour; hour++) {
        const label = document.createElement("span");
        label.className = "cal-hour-label";
        label.style.top = (hour - firstHour) * HOUR_HEIGHT + "px";
        label.textContent = hourLabel(hour);
        hours.appendChild(label);
    }
    grid.appendChild(hours);

    days.forEach(function (day, index) {
        const column = document.createElement("div");
        column.className = "cal-col";
        column.dataset.date = day;               // used to drop or paste a task at an hour of this day
        column.dataset.firstHour = firstHour;
        column.dataset.lastHour = lastHour;
        if (day === today) column.classList.add("is-today");
        column.style.height = bodyHeight + "px";
        column.style.setProperty("--hour", HOUR_HEIGHT + "px");
        column.setAttribute("aria-label", formatDate(day));
        // Tap an empty spot to add a task at that hour
        column.addEventListener("click", function (event) {
            if (event.target !== column) return;
            startTaskAt(day, firstHour + Math.floor(event.offsetY / HOUR_HEIGHT));
        });
        enableCalendarPress(column, null);
        layoutDay(dayTasks[index], firstHour).forEach(function (card) { column.appendChild(card); });

        // A red line at the current time, on today's column
        if (day === today) {
            const now = new Date();
            const minutes = now.getHours() * 60 + now.getMinutes();
            if (minutes >= firstHour * 60 && minutes < (lastHour + 1) * 60) {
                const line = document.createElement("div");
                line.className = "cal-now";
                line.style.top = (minutes - firstHour * 60) / 60 * HOUR_HEIGHT + "px";
                column.appendChild(line);
            }
        }
        grid.appendChild(column);
    });

    calSchedule.appendChild(grid);
    fitCalendarCards(grid);

    // A new week (or switching to Week): start from the left, so Saturday shows first.
    const scheduleKey = calMode + "|" + days[0];
    if (scheduleKey !== lastScheduleKey) {
        calSchedule.scrollLeft = 0;
        lastScheduleKey = scheduleKey;
    }
}
var lastScheduleKey = "";   // "var" so it exists even if the calendar draws early

// Month: one box per day, with colored task names inside.
function renderMonth() {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    calendarTitle.textContent = new Date(year, month, 1)
        .toLocaleDateString(LIST_LOCALE, { month: "long", year: "numeric" });

    // Empty boxes before the 1st. The week starts on Saturday (0 = Saturday).
    const firstWeekday = (new Date(year, month, 1).getDay() + 1) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = todayString();

    calendarGrid.innerHTML = "";

    for (let i = 0; i < firstWeekday; i++) {
        const blank = document.createElement("div");
        blank.className = "calendar-day empty";
        calendarGrid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateText = toDateString(new Date(year, month, day));
        const dayTasks = getTasksOn(dateText);

        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "calendar-day";
        cell.dataset.date = dateText;   // a task dropped or pasted here moves to this day, same time
        if (dateText === today) cell.classList.add("is-today");
        if (dateText === selectedDate) cell.classList.add("is-selected");
        cell.setAttribute("aria-pressed", String(dateText === selectedDate));
        cell.setAttribute("aria-label", formatDate(dateText) + ", " + countTasks(dayTasks.length));

        const number = document.createElement("span");
        number.className = "day-number";
        number.textContent = day;
        cell.appendChild(number);

        const chips = document.createElement("div");
        chips.className = "day-chips";
        dayTasks.slice(0, 3).forEach(function (task) {
            const chip = document.createElement("span");
            chip.className = "chip";
            paintTask(chip, task);   // the whole chip in the task's (or area's) color
            if (task.done) chip.classList.add("done");
            chip.dir = "auto";
            chip.textContent = task.text;
            addTaskHoverTip(chip, task);
            enableCalendarPress(chip, task);
            chips.appendChild(chip);
        });
        if (dayTasks.length > 3) {
            const more = document.createElement("span");
            more.className = "chip more";
            more.textContent = "+" + (dayTasks.length - 3) + " more";
            chips.appendChild(more);
        }
        // The Day Checklist of this day: "✓ 2/5"
        const dayChecklist = checklistOn(dateText);
        if (dayChecklist.length > 0) {
            const doneCount = dayChecklist.filter(function (item) { return item.done; }).length;
            const listChip = document.createElement("span");
            listChip.className = "chip checklist-chip" + (doneCount === dayChecklist.length ? " all-done" : "");
            listChip.textContent = "✓ " + doneCount + "/" + dayChecklist.length;
            listChip.title = "Day Checklist: " + doneCount + " of " + dayChecklist.length + " done";
            chips.appendChild(listChip);
        }
        cell.appendChild(chips);

        cell.addEventListener("click", function () {
            selectedDate = dateText;
            dueInput.value = dateText;
            renderTasks();
        });
        enableCalendarPress(cell, null);

        calendarGrid.appendChild(cell);
    }
}

// The arrows move by one day, one week or one month, depending on the layout.
function moveCalendar(step) {
    if (calMode === "month") {
        calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + step, 1);
    } else {
        selectCalendarDay(shiftDate(selectedDate, step * (calMode === "week" ? 7 : 1)));
    }
    renderTasks();
}
prevMonthButton.addEventListener("click", function () { moveCalendar(-1); });
nextMonthButton.addEventListener("click", function () { moveCalendar(1); });

calTodayButton.addEventListener("click", function () {
    selectCalendarDay(todayString());
    renderTasks();
});

calModeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        calMode = button.dataset.mode;
        saveSetting("myday-calmode", calMode);
        calendarMonth = parseDate(selectedDate);   // Month opens on the chosen day's month
        renderTasks();
    });
});


// ---------- 7b. Calendar: drag a task to move it, long-press to copy and paste ----------
// Works with a mouse and with a finger (pointer events):
//   - Mouse: press a task and move it → it follows; let go on another hour / day.
//   - Finger: press and hold a task (about half a second), then move it.
//   - Press and hold a task without moving (or right-click it) → "Copy task".
//   - Press and hold an empty hour / day (or right-click it) → "Paste here".
// Day/Week: a task snaps to the hour slot you drop it on and keeps its length.
// The "All day" row takes the time away. Month: the day changes, the time stays.
// Only unfinished tasks can be moved; any task can be copied.
const LONG_PRESS_MS = 450;
const DRAG_START_PX = 6;
let calPress = null;        // the press (or drag) in progress
let copiedTask = null;      // the task you copied, waiting to be pasted
let lastPressPointer = "mouse";
let suppressClickUntil = 0;

const calMenu = document.createElement("div");
calMenu.className = "cal-menu";
calMenu.setAttribute("role", "menu");
calMenu.hidden = true;
document.body.appendChild(calMenu);

const dropMark = document.createElement("div");
dropMark.className = "cal-drop-mark";
dropMark.setAttribute("aria-hidden", "true");

// "09:00" from 540 minutes
function timeText(minutes) {
    return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}

// Which slot is under this point of the screen: an hour of a day, an "All day" cell or a Month day.
function calendarSlotAt(x, y) {
    const element = document.elementFromPoint(x, y);
    if (!element) return null;
    const column = element.closest(".cal-col");
    if (column) {
        const first = Number(column.dataset.firstHour);
        const last = Number(column.dataset.lastHour);
        const box = column.getBoundingClientRect();
        const hour = Math.min(last, Math.max(first, first + Math.floor((y - box.top) / HOUR_HEIGHT)));
        return { kind: "hour", date: column.dataset.date, hour: hour, element: column, top: (hour - first) * HOUR_HEIGHT };
    }
    const allDay = element.closest(".cal-allday");
    if (allDay) return { kind: "allday", date: allDay.dataset.date, element: allDay };
    const monthDay = element.closest(".calendar-day[data-date]");
    if (monthDay) return { kind: "month", date: monthDay.dataset.date, element: monthDay };
    return null;
}

// Puts a task's date (and time) on a slot. A task keeps its length; one with no end time keeps none.
function placeTaskOn(task, slot) {
    task.dueDate = slot.date;
    if (slot.kind === "allday") {
        task.dueTime = "";
        task.endTime = "";
    } else if (slot.kind === "hour") {
        const length = task.dueTime && task.endTime ? minutesOf(task.endTime) - minutesOf(task.dueTime) : 0;
        const start = slot.hour * 60;
        task.dueTime = timeText(start);
        task.endTime = length > 0 ? cleanEndTime(task.dueTime, timeText(Math.min(start + length, 23 * 60 + 59))) : "";
    }
    task.notified = false;   // the reminder comes again at the new time
}

function slotLabel(slot) {
    const day = parseDate(slot.date).toLocaleDateString(LIST_LOCALE, { weekday: "short", month: "short", day: "numeric" });
    return slot.kind === "hour" ? day + " · " + hourLabel(slot.hour) : day;
}

// ----- The small menu: "Copy task" / "Paste here" -----
function hideCalendarMenu() {
    calMenu.hidden = true;
    calMenu.innerHTML = "";
}

function showCalendarMenu(x, y, items) {
    calMenu.innerHTML = "";
    items.forEach(function (item) {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "menuitem");
        button.appendChild(createIcon(item.icon));
        const label = document.createElement("span");
        label.textContent = item.label;
        button.appendChild(label);
        if (item.note) {
            const note = document.createElement("small");
            note.dir = "auto";
            note.textContent = item.note;
            button.appendChild(note);
        }
        button.addEventListener("click", function () {
            hideCalendarMenu();
            item.run();
        });
        calMenu.appendChild(button);
    });
    calMenu.hidden = false;
    const box = calMenu.getBoundingClientRect();
    calMenu.style.left = Math.min(Math.max(8, x), window.innerWidth - box.width - 8) + "px";
    calMenu.style.top = Math.min(Math.max(8, y), window.innerHeight - box.height - 8) + "px";
    calMenu.querySelector("button").focus({ preventScroll: true });
}

function copyTaskMenu(x, y, task) {
    showCalendarMenu(x, y, [{
        icon: "i-copy", label: "Copy task", note: task.text,
        run: function () {
            copiedTask = JSON.parse(JSON.stringify(task));
            showToast("تم نسخ المهمة. اضغط ضغطة طويلة على وقت فاضي للصقها.", "i-copy");
        }
    }]);
}

function pasteMenu(x, y, slot) {
    if (!copiedTask) return false;
    showCalendarMenu(x, y, [{
        icon: "i-paste", label: "Paste here", note: copiedTask.text + " → " + slotLabel(slot),
        run: function () {
            const copy = JSON.parse(JSON.stringify(copiedTask));
            copy.id = Date.now();
            copy.done = false;
            placeTaskOn(copy, slot);
            tasks.push(copy);
            saveTasks();
            renderTasks();
            playSound("add");
            showToast("تم لصق المهمة: " + copy.text, "i-paste");
        }
    }]);
    return true;
}

// ----- Pressing a task (element + task) or an empty slot (element + null) -----
function enableCalendarPress(element, task) {
    element.addEventListener("pointerdown", function (event) {
        if (event.calPressHandled) return;   // a task inside a slot already took this press
        event.calPressHandled = true;
        lastPressPointer = event.pointerType || "mouse";
        if (event.button !== 0) return;
        if (!task && event.target !== element && !element.classList.contains("calendar-day")) return;
        hideCalendarMenu();
        startCalendarPress(event, element, task);
    });
    // Right-click (mouse): the same menu, straight away
    element.addEventListener("contextmenu", function (event) {
        if (event.calPressHandled) return;
        event.calPressHandled = true;
        event.preventDefault();             // no browser menu (and no phone "copy text" bubble)
        if (lastPressPointer !== "mouse") return;   // a finger uses the long press instead
        if (task) {
            copyTaskMenu(event.clientX, event.clientY, task);
        } else {
            const slot = calendarSlotAt(event.clientX, event.clientY);
            if (slot) pasteMenu(event.clientX, event.clientY, slot);
        }
    });
}

function startCalendarPress(event, element, task) {
    cancelCalendarPress();
    calPress = {
        element: element, task: task, pointerId: event.pointerId, pointer: event.pointerType,
        startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY,
        armed: false, dragging: false, ghost: null, slot: null, scrollTimer: null
    };
    const press = calPress;
    press.timer = setTimeout(function () {
        if (calPress !== press) return;
        press.armed = true;
        element.classList.add("cal-pressed");
        if (navigator.vibrate) navigator.vibrate(12);
    }, LONG_PRESS_MS);
}

function cancelCalendarPress() {
    if (!calPress) return;
    clearTimeout(calPress.timer);
    clearInterval(calPress.scrollTimer);
    calPress.element.classList.remove("cal-pressed", "cal-dragging");
    if (calPress.ghost) calPress.ghost.remove();
    dropMark.remove();
    document.querySelectorAll(".cal-drop-target").forEach(function (el) { el.classList.remove("cal-drop-target"); });
    document.body.classList.remove("cal-drag-active");
    calPress = null;
}

function startCalendarDrag() {
    const press = calPress;
    press.dragging = true;
    clearTimeout(press.timer);
    hideTaskHoverTip();
    document.body.classList.add("cal-drag-active");

    // A copy of the box follows the pointer; the real one fades where it was.
    const box = press.element.getBoundingClientRect();
    const ghost = press.element.cloneNode(true);
    ghost.classList.add("cal-drag-ghost");
    ghost.dir = getComputedStyle(press.element).direction;   // the page is RTL, the calendar is not
    ghost.classList.remove("cal-pressed");
    ghost.style.width = Math.max(box.width, 120) + "px";
    ghost.style.height = Math.min(Math.max(box.height, 28), 120) + "px";
    ghost.style.left = "0";
    ghost.style.top = "0";
    press.offsetX = Math.min(press.startX - box.left, Math.max(box.width, 120) - 10);
    press.offsetY = Math.min(press.startY - box.top, 20);
    document.body.appendChild(ghost);
    press.ghost = ghost;
    press.element.classList.add("cal-dragging");

    // Near an edge, the page (or the week, on a phone) scrolls by itself.
    press.scrollTimer = setInterval(function () {
        if (calPress !== press) return;
        const edge = 56;
        const bottomEdge = window.innerHeight - (window.innerWidth <= 900 ? 110 : edge);
        let dy = 0;
        if (press.y < edge) dy = -12;
        else if (press.y > bottomEdge) dy = 12;
        if (dy) window.scrollBy(0, dy);
        const area = calSchedule.getBoundingClientRect();
        if (!calSchedule.hidden && area.width > 0) {
            if (press.x < area.left + 40) calSchedule.scrollBy(-14, 0);
            else if (press.x > area.right - 40) calSchedule.scrollBy(14, 0);
        }
        updateCalendarDrag();
    }, 30);
    updateCalendarDrag();
}

function updateCalendarDrag() {
    const press = calPress;
    press.ghost.style.transform = "translate(" + (press.x - press.offsetX) + "px, " + (press.y - press.offsetY) + "px)";
    const slot = calendarSlotAt(press.x, press.y);
    document.querySelectorAll(".cal-drop-target").forEach(function (el) {
        if (!slot || el !== slot.element) el.classList.remove("cal-drop-target");
    });
    press.slot = slot;
    if (!slot) {
        dropMark.remove();
        return;
    }
    if (slot.kind === "hour") {
        const task = press.task;
        const length = task.dueTime && task.endTime ? minutesOf(task.endTime) - minutesOf(task.dueTime) : 60;
        dropMark.style.top = slot.top + "px";
        dropMark.style.height = Math.max(length / 60 * HOUR_HEIGHT, 24) - 2 + "px";
        dropMark.textContent = slotLabel(slot);
        if (dropMark.parentNode !== slot.element) slot.element.appendChild(dropMark);
    } else {
        dropMark.remove();
        slot.element.classList.add("cal-drop-target");
    }
}

function finishCalendarDrag() {
    const press = calPress;
    const slot = press.slot;
    // The task may have been redrawn meanwhile (e.g. a sync), so find it again by its id.
    const task = tasks.find(function (t) { return t.id === press.task.id; });
    cancelCalendarPress();
    if (!slot || !task) return;
    const before = task.dueDate + " " + task.dueTime + " " + task.endTime;
    placeTaskOn(task, slot);
    if (before === task.dueDate + " " + task.dueTime + " " + task.endTime) return;
    saveTasks();
    renderTasks();
    playSound("check");
}

document.addEventListener("pointermove", function (event) {
    if (!calPress || event.pointerId !== calPress.pointerId) return;
    calPress.x = event.clientX;
    calPress.y = event.clientY;
    if (calPress.dragging) {
        updateCalendarDrag();
        return;
    }
    const moved = Math.hypot(event.clientX - calPress.startX, event.clientY - calPress.startY);
    if (moved < DRAG_START_PX) return;
    const canMove = calPress.task && !calPress.task.done;
    if (canMove && (calPress.pointer === "mouse" || calPress.armed)) {
        startCalendarDrag();
    } else {
        cancelCalendarPress();   // a finger that moves before the long press is scrolling the page
    }
});

document.addEventListener("pointerup", function (event) {
    if (!calPress || event.pointerId !== calPress.pointerId) return;
    const press = calPress;
    if (press.dragging) {
        suppressClickUntil = Date.now() + 400;
        finishCalendarDrag();
        return;
    }
    if (press.armed) {
        // A long press without moving: the menu
        suppressClickUntil = Date.now() + 400;
        cancelCalendarPress();
        if (press.task) {
            copyTaskMenu(press.x, press.y, press.task);
        } else {
            const slot = calendarSlotAt(press.x, press.y);
            if (!slot || !pasteMenu(press.x, press.y, slot)) suppressClickUntil = 0;
        }
        return;
    }
    cancelCalendarPress();
});

document.addEventListener("pointercancel", function (event) {
    if (calPress && event.pointerId === calPress.pointerId) cancelCalendarPress();
});

// While a finger holds or drags a task, the page must not scroll under it.
document.addEventListener("touchmove", function (event) {
    if (calPress && (calPress.armed || calPress.dragging)) event.preventDefault();
}, { passive: false });

// The click that ends a drag or a long press must not also open the day or Quick Add.
document.addEventListener("click", function (event) {
    if (Date.now() < suppressClickUntil) {
        suppressClickUntil = 0;
        event.stopPropagation();
        event.preventDefault();
    }
}, true);

document.addEventListener("pointerdown", function (event) {
    if (!calMenu.hidden && !calMenu.contains(event.target)) hideCalendarMenu();
}, true);
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        hideCalendarMenu();
        cancelCalendarPress();
    }
});
window.addEventListener("scroll", function () {
    if (!calPress || !calPress.dragging) hideCalendarMenu();
}, true);


// ---------- 8. Switching views ----------

function showView(view) {
    const wasCalendar = currentView === "calendar";
    currentView = view;
    saveSetting(VIEW_KEY, view);

    viewTabs.forEach(function (tab) {
        const isActive = tab.dataset.view === view;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-pressed", String(isActive));
    });

    // In Calendar view, the form's due date follows the selected day.
    // When you LEAVE the calendar, clear it, so a new task doesn't get that day by surprise.
    if (view === "calendar") {
        dueInput.value = selectedDate;
    } else if (wasCalendar) {
        dueInput.value = "";
    }

    // Opening the "Tasks" page: bring the chosen day into view in the day strip.
    // and start at the top, since the page above the list is now empty.
    if (view === "all") {
        centerDayStrip = true;
        window.scrollTo(0, 0);
    }

    // The Day Checklist always opens on today.
    if (view === "checklist") {
        checklistDay = todayString();
        window.scrollTo(0, 0);
    }

    renderTasks();
}

viewTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
        showView(tab.dataset.view);
    });
});

// Life areas: click one to see only its tasks; click it again to see everything.
function setCategory(category) {
    currentCategory = category;
    categoryFilter.value = category; // keep the dropdown in step
}

// One listener for the whole list, so areas added later work too.
areaList.addEventListener("click", function (event) {
    const link = event.target.closest(".area-link");
    if (!link) return;
    const chosen = link.dataset.category;
    const alreadyChosen = currentView === "all" && currentCategory === chosen;
    setCategory(alreadyChosen ? "all" : chosen);
    listDay = "all";   // an area shows ALL its tasks, on every day
    showView("all");
});

// Quick Add: choosing "+ New area…" shows a box to type the new area's name.
categoryInput.addEventListener("change", function () {
    const isNew = categoryInput.value === "__new";
    newAreaField.hidden = !isNew;
    if (isNew) newAreaInput.focus();
});

// The "إضافة" button in the phone's bottom bar: jump to the add box.
quickAddButton.addEventListener("click", function () {
    // On the Notes page, "Add" starts a new note.
    if (currentView === "notes") {
        openNote(null);
        return;
    }
    // On the Day Checklist, "Add" goes to the checklist box.
    if (currentView === "checklist") {
        checklistInput.focus();
        return;
    }
    // The Tasks page has no add box, so go back to Today first.
    if (currentView === "all") showView("today");
    captureCard.scrollIntoView({ behavior: "smooth", block: "start" });
    taskInput.focus({ preventScroll: true });
});


// ---------- 9. Editing a task (text, date, time, area, priority) ----------

// A small labeled box for the edit form: <label><span>Date</span><input></label>
function editField(labelText, control) {
    const label = document.createElement("label");
    label.className = "edit-field";
    const caption = document.createElement("span");
    caption.textContent = labelText;
    label.append(caption, control);
    return label;
}

// A copy of a Quick Add dropdown (without "+ New area…"), set to this task's value.
function copySelect(source, value) {
    const select = document.createElement("select");
    Array.from(source.options).forEach(function (option) {
        if (option.value === "__new") return;
        select.appendChild(new Option(option.textContent, option.value));
    });
    select.value = value;
    return select;
}

function startEditing(li, task) {
    li.classList.add("editing");
    const main = li.querySelector(".task-main");

    const form = document.createElement("form");
    form.className = "edit-form";

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.className = "edit-input";
    textInput.value = task.text;
    textInput.maxLength = 200;
    textInput.dir = "auto";
    textInput.setAttribute("aria-label", "Task");
    capitalizeWords(textInput);

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = task.dueDate;

    const timeEdit = document.createElement("input");
    timeEdit.type = "time";
    timeEdit.value = task.dueTime;

    const endEdit = document.createElement("input");
    endEdit.type = "time";
    endEdit.value = task.endTime || "";

    const areaSelect = copySelect(categoryInput, task.category);
    const prioritySelect = copySelect(priorityInput, task.priority);
    const colorEdit = document.createElement("div");
    colorEdit.className = "color-picker";
    colorEdit.setAttribute("role", "group");
    colorEdit.setAttribute("aria-label", "Task color");
    buildColorPicker(colorEdit, task.color);

    const row0 = document.createElement("div");
    row0.className = "edit-row";
    row0.append(editField("Due date", dateInput));

    const row1 = document.createElement("div");
    row1.className = "edit-row";
    row1.append(editField("From", timeEdit), editField("To", endEdit));

    const row2 = document.createElement("div");
    row2.className = "edit-row";
    row2.append(editField("Area", areaSelect), editField("Priority", prioritySelect));

    const row3 = document.createElement("div");
    row3.className = "edit-row";
    const colorWrap = document.createElement("div");
    colorWrap.className = "edit-field";
    const colorLabel = document.createElement("span");
    colorLabel.textContent = "Color";
    colorWrap.append(colorLabel, colorEdit);
    row3.append(colorWrap);

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.textContent = "Save";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "secondary";
    cancelButton.textContent = "Cancel";
    const buttons = document.createElement("div");
    buttons.className = "edit-buttons";
    buttons.append(saveButton, cancelButton);

    form.append(textInput, row0, row1, row2, row3, buttons);
    main.replaceWith(form);
    textInput.focus();

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        const newText = textInput.value.trim();
        if (newText === "") {
            textInput.focus();
            return;
        }
        let newDate = dateInput.value;
        if (timeEdit.value !== "" && newDate === "") newDate = todayString(); // a time needs a day
        if (endEdit.value !== "" && cleanEndTime(timeEdit.value, endEdit.value) === "") {
            showToast(timeEdit.value === "" ? "Pick a start time (From) first." : "The end time must be after the start time.", "i-bell");
            (timeEdit.value === "" ? timeEdit : endEdit).focus();
            return;
        }
        task.endTime = cleanEndTime(timeEdit.value, endEdit.value);
        task.color = colorEdit.dataset.value || "";

        // A new date or time means a new reminder
        if (newDate !== task.dueDate || timeEdit.value !== task.dueTime) task.notified = false;

        task.text = newText;
        task.dueDate = newDate;
        task.dueTime = timeEdit.value;
        task.category = areaSelect.value;
        task.priority = prioritySelect.value;
        saveTasks();
        renderTasks();
    });

    cancelButton.addEventListener("click", function () { renderTasks(); });
    form.addEventListener("keydown", function (event) {
        if (event.key === "Escape") renderTasks();
    });
}


// ---------- 10. Adding a new task ----------
capitalizeWords(taskInput);   // "send payslip" → "Send Payslip" (see section 4)
taskForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const text = taskInput.value.trim();
    if (text === "") return;

    // Which area: one from the list, or a new one you typed
    let category = categoryInput.value;
    if (category === "__new") {
        if (newAreaInput.value.trim() === "") {
            newAreaInput.focus(); // the new area needs a name first
            return;
        }
        category = matchArea(newAreaInput.value);
    }

    let dueDate = dueInput.value;
    if (timeInput.value !== "" && dueDate === "") {
        dueDate = todayString();
    }
    // "To" must be after "From"
    if (endInput.value !== "" && cleanEndTime(timeInput.value, endInput.value) === "") {
        showToast(timeInput.value === "" ? "Pick a start time (From) first." : "The end time must be after the start time.", "i-bell");
        (timeInput.value === "" ? timeInput : endInput).focus();
        return;
    }

    const id = Date.now();
    newTaskId = id;

    tasks.push({
        id: id,
        text: text,
        done: false,
        category: category,
        priority: priorityInput.value,
        dueDate: dueDate,
        dueTime: timeInput.value,
        endTime: cleanEndTime(timeInput.value, endInput.value),
        color: colorInput.dataset.value || "",
        notified: false
    });
    playSound("add");

    // On the "Tasks" page, jump to the new task's day so you see it appear.
    if (currentView === "all" && listDay !== "all") {
        listDay = dueDate || "none";
        centerDayStrip = true;
    }

    saveTasks();
    renderTasks();

    // The new area is now in the list: select it, and hide the "new area" box.
    if (categoryInput.value === "__new") {
        categoryInput.value = category;
        newAreaInput.value = "";
        newAreaField.hidden = true;
    }

    taskInput.value = "";
    timeInput.value = "";
    endInput.value = "";
    buildColorPicker(colorInput, "");
    dueInput.value = currentView === "calendar" ? selectedDate : "";
    taskInput.focus();
});


// ---------- 11. Search and filters (All Tasks view) ----------

searchInput.addEventListener("input", function () {
    searchText = searchInput.value.trim().toLowerCase();
    renderTasks();
});

categoryFilter.addEventListener("change", function () {
    setCategory(categoryFilter.value);
    renderTasks();
});

// All / Active / Completed
function setStatus(status) {
    currentStatus = status;
    filterButtons.forEach(function (b) {
        const isActive = b.dataset.status === status;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
    });
}

filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        setStatus(button.dataset.status);
        renderTasks();
    });
});

// The 4 summary boxes at the top: tap one to see exactly those tasks on the Tasks page.
document.querySelectorAll(".stat[data-show]").forEach(function (box) {
    box.addEventListener("click", function () {
        const show = box.dataset.show;
        // Start from a clean list: every area, no search.
        setCategory("all");
        searchText = "";
        searchInput.value = "";

        if (show === "today") {
            listDay = todayString();
            setStatus("active");
        } else if (show === "overdue") {
            listDay = "overdue";
            setStatus("active");
        } else if (show === "active") {
            listDay = "all";
            setStatus("active");
        } else {
            listDay = "all";
            setStatus("completed");
        }
        showView("all");
    });
});


// ---------- 12. Reminders ----------

function showToast(message, iconName) {
    const toast = document.createElement("div");
    toast.className = "toast";

    if (iconName) toast.appendChild(createIcon(iconName));

    const text = document.createElement("span");
    text.textContent = message;

    const close = document.createElement("button");
    close.type = "button";
    close.className = "toast-close";
    close.setAttribute("aria-label", "إغلاق");
    close.appendChild(createIcon("i-close"));
    close.addEventListener("click", function () { toast.remove(); });

    toast.append(text, close);
    toastArea.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 10000);
}

function showSystemNotification(task) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (pushIsOn()) return;   // the server sends this one, so it doesn't arrive twice

    // Only the task itself: its text is the notification's title, with nothing under it.
    const title = task.text;
    const options = { icon: "icon-192.png", tag: "myday-" + task.id, dir: "auto" };
    try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.ready.then(function (registration) {
                registration.showNotification(title, options);
            });
        } else {
            new Notification(title, options);
        }
    } catch (error) {
        console.warn("Could not show notification:", error);
    }
}

function checkReminders() {
    const now = new Date();
    let changed = false;

    tasks.forEach(function (task) {
        if (task.done || task.notified || !task.dueDate || !task.dueTime) return;

        if (reminderMoment(task) <= now) {
            task.notified = true;
            changed = true;
            showToast("تذكير: " + task.text, "i-bell");
            showSystemNotification(task);
        }
    });

    if (changed) {
        saveTasks();
        renderTasks();
    }
}

// The bell at the top shows until reminders are fully on (including "when the app is closed").
function updateNotifyButton() {
    if (!("Notification" in window)) {
        notifyButton.hidden = true;
        return;
    }
    const permission = Notification.permission;
    notifyButton.hidden = !(permission === "default" || (permission === "granted" && pushSupported() && !pushIsOn()));
}

notifyButton.addEventListener("click", function () {
    Notification.requestPermission().then(function (answer) {
        if (answer !== "granted") {
            updateNotifyButton();
            showToast("ستظهر التذكيرات داخل التطبيق فقط.", "i-bell");
            return;
        }
        if (!pushSupported()) {
            updateNotifyButton();
            showToast("تم تفعيل التذكيرات. سيصلك إشعار عند موعد المهمة والتطبيق مفتوح.", "i-bell");
            return;
        }
        return enablePush().then(function () {
            updateNotifyButton();
            showToast("تم تفعيل التنبيهات. هتوصلك في معادها حتى لو أيّل مقفول.", "i-bell");
        }).catch(function (error) {
            console.warn("Push setup failed:", error);
            updateNotifyButton();
            if (error && error.notSignedIn) {
                showToast("سجّل دخولك أولًا من ملفي الشخصي، ثم اضغط الجرس مرة أخرى لتصلك التنبيهات والتطبيق مغلق.", "i-bell");
                return;
            }
            showToast("التنبيهات شغالة والتطبيق مفتوح بس. ما قدرناش نوصل للسيرفر، دوس على الجرس تاني بعد شوية.", "i-bell");
        });
    });
});


// ---------- 12b. Reminders from the server (they arrive even when AYYEL is closed) ----------
// How it works:
//   1. You sign in to your account (ملفي الشخصي ← حسابي).
//   2. The phone registers for notifications ("push") and gives Supabase its address.
//   3. After every change, the app sends Supabase the list of upcoming reminder times.
//   4. Every minute Supabase checks the times and sends the notification to the phone.
// The publishable key below is meant to be inside apps: it is safe to be public.
var CLOUD_URL = "https://enonamzwyysxprsazweb.supabase.co";
var CLOUD_KEY = "sb_publishable_j0RRWNc8k9PmC4d6eOQlhA_b3p4yjG1";
var PUSH_KEY = "myday-push";                 // "on" once this phone is registered
var PUSH_USER_KEY = "myday-push-user";       // which account the phone was registered with
var VAPID_CACHE_KEY = "myday-vapid";         // the server's public key
var reminderSyncTimer = null;

function pushSupported() {
    return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function pushIsOn() {
    return "Notification" in window && Notification.permission === "granted" && loadSetting(PUSH_KEY, "") === "on";
}

// Uses the account you signed in with (ملفي الشخصي ← حسابي, see sync.js).
// Reminders need an account, so the server knows whose phone to wake up.
async function cloudSession() {
    const session = typeof window.ayyelSession === "function" ? await window.ayyelSession() : null;
    if (!session || !session.access_token) {
        const error = new Error("not signed in");
        error.notSignedIn = true;
        throw error;
    }
    return { access_token: session.access_token, user_id: session.user ? session.user.id : "" };
}

// Calls one of the functions from supabase/2-reminders-setup.sql
async function cloudCall(name, args) {
    const session = await cloudSession();
    const response = await fetch(CLOUD_URL + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: {
            apikey: CLOUD_KEY,
            Authorization: "Bearer " + session.access_token,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(args)
    });
    if (!response.ok) throw new Error(name + " failed: " + response.status + " " + await response.text());
    return session;
}

// The server's public key (asked once, then remembered)
async function getVapidKey() {
    const saved = loadSetting(VAPID_CACHE_KEY, "");
    if (saved) return saved;
    const response = await fetch(CLOUD_URL + "/functions/v1/send-reminders");
    const data = await response.json();
    if (!data.publicKey) throw new Error("The server has no public key yet");
    saveSetting(VAPID_CACHE_KEY, data.publicKey);
    return data.publicKey;
}

function base64UrlToBytes(text) {
    const base64 = (text + "===".slice((text.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
}

async function savePushSubscription(subscription) {
    const info = subscription.toJSON();
    const session = await cloudCall("save_push_subscription", {
        p_endpoint: info.endpoint, p_p256dh: info.keys.p256dh, p_auth: info.keys.auth
    });
    saveSetting(PUSH_USER_KEY, session.user_id || "");
}

// Called when you tap the bell
async function enablePush() {
    await cloudSession();   // stops here with a clear message if you are not signed in
    const key = await getVapidKey();
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
        subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: base64UrlToBytes(key)
        });
    }
    await savePushSubscription(subscription);
    saveSetting(PUSH_KEY, "on");
    await syncRemindersNow();
}

// Sends the server every upcoming reminder (tasks not done, with a date and a time)
async function syncRemindersNow() {
    if (!pushIsOn()) return;
    const session = await cloudSession();

    // A different account on this phone: register the phone for that account
    if (loadSetting(PUSH_USER_KEY, "") !== session.user_id) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
            saveSetting(PUSH_KEY, "");
            updateNotifyButton();
            return;
        }
        await savePushSubscription(subscription);
    }

    const fromNow = Date.now() - 60 * 1000;
    const items = tasks
        .filter(function (task) { return !task.done && task.dueDate && task.dueTime; })
        .map(function (task) {
            return { task_id: String(task.id), title: task.text, remind_at: reminderMoment(task).toISOString() };
        })
        .filter(function (item) { return new Date(item.remind_at).getTime() > fromNow; })
        .slice(0, 500);
    await cloudCall("sync_reminders", { items: items });
}

// Waits a moment (so many quick changes become one message), then syncs
function scheduleReminderSync() {
    if (!pushIsOn()) return;
    clearTimeout(reminderSyncTimer);
    reminderSyncTimer = setTimeout(function () {
        syncRemindersNow().catch(function (error) { console.warn("Reminder sync failed:", error); });
    }, 1500);
}

window.addEventListener("online", scheduleReminderSync);


// ---------- 13. Dark mode ----------
// style.css shows the moon or the sun icon by itself; here we only update the label.
function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const label = theme === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
}

function getStartingTheme() {
    const saved = loadSetting(THEME_KEY, "");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

themeToggle.addEventListener("click", function () {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    saveSetting(THEME_KEY, next);
});


// ---------- 14. The motivational message, and today's date ----------
// A new message each time you open the app (never the same one twice in a row).
// English on top, the Arabic underneath.
// "Move with Purpose." is the brand signature: it lives under the logo instead.
const MESSAGES = [
    { en: "Make Every Step Count.",           ar: "اجعل لكل خطوة قيمة." },
    { en: "Focus. Move. Achieve.",            ar: "ركّز. تحرّك. أنجز." },
    { en: "Small Steps. Big Progress.",       ar: "خطوات صغيرة، تقدم كبير." },
    { en: "Your Next Move Matters.",          ar: "خطوتك القادمة تصنع الفرق." },
    { en: "Keep Moving. Keep Growing.",       ar: "استمر في التقدم والنمو." },
    { en: "The Heights Are Worth the Climb.", ar: "المرتفعات تستحق الصعود." },
    { en: "A Steady Step. A Higher Goal.",    ar: "خطوة ثابتة.. وهدف أعلى." }
];
const MESSAGE_KEY = "myday-message"; // remembers the last message shown

function showMessage() {
    const last = Number(loadSetting(MESSAGE_KEY, "-1"));
    let index = Math.floor(Math.random() * MESSAGES.length);
    if (index === last) {
        index = (index + 1) % MESSAGES.length; // don't repeat the one you just saw
    }
    saveSetting(MESSAGE_KEY, String(index));

    greetingTitle.textContent = MESSAGES[index].en;
    greetingSub.textContent = MESSAGES[index].ar;

    // Restart the soft fade-in
    const card = greetingTitle.parentElement;
    card.classList.remove("message-enter");
    void card.offsetWidth;
    card.classList.add("message-enter");
}

// The line under the box: the date (and your name, if you made a profile).
function showGreeting() {
    const now = new Date();

    // With a profile: "أهلاً، سارة · السبت، 5 ديسمبر 2026"
    const dateText = now.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    todayLine.textContent = profile ? "أهلاً، " + profile.name + " · " + dateText : dateText;
}


// ---------- 14b. The menu: your profile + About AYYEL ----------

// Shows either your saved profile, or the form to create / edit it.
function renderProfile(editing) {
    const showForm = editing || !profile;
    profileView.hidden = showForm;
    profileForm.hidden = !showForm;
    profileCancelButton.hidden = !profile;     // nothing to go back to without a profile
    menuDot.hidden = profile !== null;         // the dot invites you to create one

    if (profile) {
        profileNameText.textContent = profile.name;
        profileGoalText.textContent = profile.goal || "لم تحدد هدفًا بعد.";
        profileGoalText.classList.toggle("is-empty", !profile.goal);
    }

    if (showForm) {
        profileIntro.textContent = profile ? "عدّل ملفك الشخصي." : "أنشئ ملفك ليناديك أيّل باسمك.";
        profileNameInput.value = profile ? profile.name : "";
        profileGoalInput.value = profile ? profile.goal : "";
    }
}

function openMenu() {
    renderProfile(false);
    if (typeof menuDialog.showModal === "function") {
        menuDialog.showModal();
    } else {
        menuDialog.setAttribute("open", ""); // very old browsers
    }
}

function closeMenu() {
    if (typeof menuDialog.close === "function") {
        menuDialog.close();
    } else {
        menuDialog.removeAttribute("open");
    }
}

menuButton.addEventListener("click", openMenu);
menuClose.addEventListener("click", closeMenu);

// Clicking the dark area outside the window closes it too.
menuDialog.addEventListener("click", function (event) {
    if (event.target === menuDialog) closeMenu();
});

profileEditButton.addEventListener("click", function () {
    renderProfile(true);
    profileNameInput.focus();
});

profileCancelButton.addEventListener("click", function () {
    renderProfile(false);
});

profileForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const name = profileNameInput.value.trim();
    if (name === "") {
        profileNameInput.focus();
        return;
    }
    profile = { name: name.slice(0, 40), goal: profileGoalInput.value.trim().slice(0, 140) };
    saveSetting(PROFILE_KEY, JSON.stringify(profile));
    renderProfile(false);
    showGreeting();
});

// Deletes only the profile (your name and goal). Tasks are not touched.
profileDeleteButton.addEventListener("click", function () {
    if (!window.confirm("حذف ملفك الشخصي؟ مهامك لن تتأثر.")) return;
    try {
        localStorage.removeItem(PROFILE_KEY);
    } catch (error) {
        console.warn("Could not delete profile:", error);
    }
    profile = null;
    renderProfile(false);
    showGreeting();
});


// ---------- 15. Install as an app (PWA) ----------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(function (error) {
        console.warn("Service worker failed:", error);
    });
}


// ---------- 15a. Day Checklist ----------
// A quick list for one day: just text and a tick. No time, no area.
// Each item looks like: { id: 1734600000000, date: "2026-12-20", text: "Call the bank", done: false }
// Saved on this device (like tasks), and synced to your account by sync.js.
const CHECKLIST_KEY = "ayyel-checklist";
const checklistPanel = document.getElementById("checklist-panel");
const checklistDateText = document.getElementById("checklist-date");
const checklistForm = document.getElementById("checklist-form");
const checklistInput = document.getElementById("checklist-input");
capitalizeWords(checklistInput);
const checklistList = document.getElementById("checklist-list");
const checklistEmpty = document.getElementById("checklist-empty");
const checklistProgress = document.getElementById("checklist-progress");
const checklistProgressText = document.getElementById("checklist-progress-text");
const checklistBarFill = document.getElementById("checklist-bar-fill");
const checklistTodayButton = document.getElementById("checklist-today");

const calChecklist = document.getElementById("cal-checklist");
const calChecklistList = document.getElementById("cal-checklist-list");
const calChecklistCount = document.getElementById("cal-checklist-count");

let checklist = loadChecklist();
let checklistDay = todayString();

// The items of one day, in the order you added them.
function checklistOn(dateText) {
    return checklist.filter(function (item) { return item.date === dateText; });
}

// In the Calendar: the chosen day's checklist, under the calendar.
function renderCalendarChecklist() {
    const items = checklistOn(selectedDate);
    calChecklist.hidden = items.length === 0;
    if (items.length === 0) return;
    const doneCount = items.filter(function (item) { return item.done; }).length;
    calChecklistCount.textContent = doneCount + " of " + items.length + " done";
    calChecklistList.innerHTML = "";
    items.forEach(function (item) {
        calChecklistList.appendChild(createChecklistItem(item));
    });
}

// Opens the Day Checklist page on a given day.
function openChecklistOn(dateText) {
    showView("checklist");
    checklistDay = dateText;
    renderChecklist();
}

function loadChecklist() {
    try {
        const saved = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "[]");
        if (!Array.isArray(saved)) return [];
        return saved.filter(function (item) {
            return item && typeof item.text === "string" && typeof item.date === "string";
        }).map(function (item) {
            return {
                id: Number(item.id) || Date.now(),
                date: item.date,
                text: item.text.slice(0, 200),
                done: item.done === true
            };
        });
    } catch (error) {
        return [];
    }
}

function saveChecklist() {
    try {
        localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checklist));
    } catch (error) {
        console.warn("Could not save the checklist:", error);
    }
}

function renderChecklist() {
    const today = todayString();
    const date = new Date(checklistDay + "T00:00:00");
    const longDate = date.toLocaleDateString(LIST_LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    checklistDateText.textContent = checklistDay === today ? "Today · " + longDate
        : checklistDay === shiftDate(today, -1) ? "Yesterday · " + longDate
        : checklistDay === shiftDate(today, 1) ? "Tomorrow · " + longDate
        : longDate;
    checklistTodayButton.hidden = checklistDay === today;

    const items = checklistOn(checklistDay);
    const doneCount = items.filter(function (item) { return item.done; }).length;

    checklistList.innerHTML = "";
    items.forEach(function (item) {
        checklistList.appendChild(createChecklistItem(item));
    });

    checklistEmpty.hidden = items.length > 0;
    checklistProgress.hidden = items.length === 0;
    checklistProgressText.textContent = doneCount + " of " + items.length + " done";
    checklistBarFill.style.width = (items.length ? Math.round(doneCount / items.length * 100) : 0) + "%";
}

function createChecklistItem(item) {
    const li = document.createElement("li");
    li.className = "checklist-item" + (item.done ? " done" : "");

    const label = document.createElement("label");
    label.className = "checklist-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", function () {
        item.done = checkbox.checked;
        playSound(item.done ? "check" : "uncheck");
        saveChecklist();
        renderTasks();   // redraws the checklist page or the calendar, wherever you are
    });

    const text = document.createElement("span");
    text.className = "checklist-text";
    text.dir = "auto";
    text.textContent = item.text;

    label.append(checkbox, text);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-btn small checklist-remove";
    remove.setAttribute("aria-label", "Delete “" + item.text + "”");
    remove.title = "Delete";
    remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>';
    remove.addEventListener("click", function () {
        checklist = checklist.filter(function (other) { return other !== item; });
        saveChecklist();
        renderTasks();
    });

    li.append(label, remove);
    return li;
}

checklistForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const text = checklistInput.value.trim();
    if (text === "") {
        checklistInput.focus();
        return;
    }
    checklist.push({ id: Date.now(), date: checklistDay, text: text.slice(0, 200), done: false });
    checklistInput.value = "";
    saveChecklist();
    renderChecklist();
    checklistInput.focus();   // ready for the next item
});

document.getElementById("checklist-prev").addEventListener("click", function () {
    checklistDay = shiftDate(checklistDay, -1);
    renderChecklist();
});
document.getElementById("checklist-next").addEventListener("click", function () {
    checklistDay = shiftDate(checklistDay, 1);
    renderChecklist();
});
document.getElementById("cal-checklist-open").addEventListener("click", function () {
    openChecklistOn(selectedDate);
});
checklistTodayButton.addEventListener("click", function () {
    checklistDay = todayString();
    renderChecklist();
});


// ---------- 15b. Notes ----------
// Each note looks like:
//   { id, title, html: "<div>…</div>", text: "plain text for the preview", color: "sage", updated }
// Notes are saved on this device in localStorage, like your tasks.
// Pictures are bigger, so they live in the browser's own database (IndexedDB);
// the note only keeps a small tag like <img data-img="img-123">.
const NOTES_KEY = "myday-notes";
const notesPanel = document.getElementById("notes-panel");
const notesCount = document.getElementById("notes-count");
const noteList = document.getElementById("note-list");
const noteNewButton = document.getElementById("note-new");
const noteDialog = document.getElementById("note-dialog");
const noteDialogTitle = document.getElementById("note-dialog-title");
const noteForm = document.getElementById("note-form");
const noteTitleInput = document.getElementById("note-title");
const noteEditor = document.getElementById("note-editor");
const noteDeleteButton = document.getElementById("note-delete");
const noteTray = document.getElementById("note-tray");
const noteImageInput = document.getElementById("note-image-input");

// Note backgrounds. "ink" is the text color that reads well on top.
const NOTE_COLORS = [
    { key: "default",  label: "Default",  bg: "",        ink: "" },
    { key: "sand",     label: "Sand",     bg: "#F3E7D3", ink: "#2A2118" },
    { key: "bronze",   label: "Bronze",   bg: "#E7C9A6", ink: "#2A1A0C" },
    { key: "lemon",    label: "Lemon",    bg: "#F3EAB9", ink: "#2A2610" },
    { key: "sage",     label: "Sage",     bg: "#D9E2CE", ink: "#1C2719" },
    { key: "mint",     label: "Mint",     bg: "#CBE5DC", ink: "#12291F" },
    { key: "sky",      label: "Sky",      bg: "#D2E1EE", ink: "#14222F" },
    { key: "lavender", label: "Lavender", bg: "#E1D8EC", ink: "#231A30" },
    { key: "blush",    label: "Blush",    bg: "#F2D7D3", ink: "#2E1A17" },
    { key: "forest",   label: "Forest",   bg: "#1F3B33", ink: "#F4F1E9" }
];
// Text colors you can write with
const TEXT_COLORS = ["#1F2A24", "#18352D", "#3E7D4F", "#2F5E8C", "#6B4E8C",
                     "#B23A3A", "#C46A1E", "#B78353", "#7A7062", "#FFFFFF"];
const NOTE_FONTS = [
    { label: "Cairo",  value: "Cairo",       sample: "Cairo · كايرو" },
    { label: "Inter",  value: "Inter",       sample: "Inter · Aa" },
    { label: "Amiri",  value: "Amiri",       sample: "أميري · نسخ" },
    { label: "Serif",  value: "Georgia",     sample: "Serif · Aa" },
    { label: "Mono",   value: "Courier New", sample: "Mono · Aa" }
];
// The browser's text sizes go from 1 (tiny) to 7 (huge)
const NOTE_SIZES = [
    { label: "Small", value: 2 },
    { label: "Normal", value: 3 },
    { label: "Large", value: 5 },
    { label: "Title", value: 6 },
    { label: "Huge", value: 7 }
];
// Lines and shapes. They take the text color you picked.
const NOTE_SHAPES = [
    { key: "line",     label: "Line" },
    { key: "dashed",   label: "Dashed line" },
    { key: "arrow",    label: "Arrow" },
    { key: "square",   label: "Square" },
    { key: "circle",   label: "Circle" },
    { key: "triangle", label: "Triangle" },
    { key: "star",     label: "Star" },
    { key: "heart",    label: "Heart" }
];

let notes = loadNotes();
let editingNoteId = null;     // null = writing a new note
let noteColor = "default";    // background of the note being written
let penColor = TEXT_COLORS[0];
let savedRange = null;        // where your cursor was in the note
let noteStartState = "";      // to know if something changed before closing
let addedImageIds = [];       // pictures added since the note was opened

function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Old notes were plain text: turn each line into its own line block.
function textToHtml(text) {
    return text.split("\n").map(function (line) {
        return "<div>" + (line === "" ? "<br>" : escapeHtml(line)) + "</div>";
    }).join("");
}

function loadNotes() {
    try {
        const saved = JSON.parse(localStorage.getItem(NOTES_KEY) || "[]");
        if (!Array.isArray(saved)) return [];
        return saved.filter(function (note) {
            return note && (typeof note.text === "string" || typeof note.html === "string");
        }).map(function (note) {
            const text = typeof note.text === "string" ? note.text : "";
            return {
                id: Number(note.id) || Date.now(),
                title: typeof note.title === "string" ? note.title : "",
                html: typeof note.html === "string" ? note.html : textToHtml(text),
                text: text,
                color: NOTE_COLORS.some(function (c) { return c.key === note.color; }) ? note.color : "default",
                shapes: Array.isArray(note.shapes) ? note.shapes : [],
                updated: Number(note.updated) || Date.now()
            };
        });
    } catch (error) {
        return [];
    }
}

function colorOf(key) {
    return NOTE_COLORS.find(function (c) { return c.key === key; }) || NOTE_COLORS[0];
}

// Paints a card or the writing page with a note color.
function paintNote(element, key) {
    const color = colorOf(key);
    element.style.setProperty("--note-bg", color.bg || "var(--surface)");
    element.style.setProperty("--note-ink", color.ink || "var(--text)");
    element.dataset.color = color.key;
}

// Keeps only safe formatting (stops anything pasted from the web running code).
function cleanNoteHtml(html) {
    const box = document.createElement("div");
    box.innerHTML = html;
    box.querySelectorAll("script, style, iframe, object, embed, link, meta, form, input, button, textarea, select").forEach(function (el) {
        el.remove();
    });
    box.querySelectorAll("*").forEach(function (el) {
        [...el.attributes].forEach(function (attr) {
            const name = attr.name.toLowerCase();
            const value = attr.value.trim().toLowerCase();
            if (name.startsWith("on") || value.startsWith("javascript:")) el.removeAttribute(attr.name);
            if (name === "src" && el.tagName === "IMG" && !value.startsWith("data:image/") && !value.startsWith("blob:")) {
                el.removeAttribute(attr.name);
            }
        });
    });
    return box.innerHTML;
}


// ---- Picture storage (IndexedDB) ----
let imageDbPromise = null;
function openImageDb() {
    if (!imageDbPromise) {
        imageDbPromise = new Promise(function (resolve, reject) {
            const request = indexedDB.open("ayyel-note-images", 1);
            request.onupgradeneeded = function () { request.result.createObjectStore("images"); };
            request.onsuccess = function () { resolve(request.result); };
            request.onerror = function () { reject(request.error); };
        });
    }
    return imageDbPromise;
}
function imageStore(mode, work) {
    return openImageDb().then(function (db) {
        return new Promise(function (resolve, reject) {
            const tx = db.transaction("images", mode);
            const result = work(tx.objectStore("images"));
            tx.oncomplete = function () { resolve(result && "result" in result ? result.result : undefined); };
            tx.onerror = function () { reject(tx.error); };
            tx.onabort = function () { reject(tx.error); };
        });
    });
}
function putImage(id, dataUrl) {
    return imageStore("readwrite", function (store) { store.put(dataUrl, id); });
}
function getImage(id) {
    return imageStore("readonly", function (store) { return store.get(id); });
}
function deleteImages(ids) {
    if (ids.length === 0) return Promise.resolve();
    return imageStore("readwrite", function (store) {
        ids.forEach(function (id) { store.delete(id); });
    }).catch(function () {});
}
function imageIdsIn(html) {
    const ids = [];
    html.replace(/data-img="([^"]+)"/g, function (match, id) { ids.push(id); return match; });
    return ids;
}
// Fills in the pictures inside an element from the database.
function loadImagesInto(element) {
    element.querySelectorAll("img[data-img]").forEach(function (img) {
        getImage(img.dataset.img).then(function (src) {
            if (src) img.src = src;
        }).catch(function () {});
    });
}

// Makes a phone photo smaller (max 1400px wide) so it saves quickly.
function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = function () {
            const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = function () {
            URL.revokeObjectURL(url);
            reject(new Error("Could not read this picture"));
        };
        img.src = url;
    });
}

function saveNotes() {
    try {
        localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    } catch (error) {
        console.warn("Could not save notes:", error);
    }
}

// "Dec 12" for this year, "Dec 12, 2025" for older notes
function formatNoteDate(timestamp) {
    const date = new Date(timestamp);
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return date.toLocaleDateString(LIST_LOCALE, sameYear
        ? { month: "short", day: "numeric" }
        : { month: "short", day: "numeric", year: "numeric" });
}

// The Notes page: newest first. Tap a note to open it.
function renderNotes() {
    notesCount.textContent = notes.length === 0 ? ""
        : notes.length + (notes.length === 1 ? " note" : " notes");

    noteList.innerHTML = "";
    notes.slice().sort(function (a, b) { return b.updated - a.updated; }).forEach(function (note) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "note-card";
        paintNote(card, note.color);

        // No title? Use the first line of the note instead.
        const lines = note.text.split("\n").filter(function (line) { return line.trim() !== ""; });
        const titleText = note.title.trim() || lines[0] || "Untitled";
        const rest = note.title.trim() ? lines.join("\n") : lines.slice(1).join("\n");

        const title = document.createElement("span");
        title.className = "note-card-title";
        title.dir = "auto";
        title.textContent = titleText;
        card.appendChild(title);

        // The first picture in the note, as a small preview
        const firstImageId = imageIdsIn(note.html)[0];
        if (firstImageId) {
            const thumb = document.createElement("img");
            thumb.className = "note-card-img";
            thumb.alt = "";
            thumb.dataset.img = firstImageId;
            card.appendChild(thumb);
            loadImagesInto(card);
        }

        if (rest.trim() !== "") {
            const preview = document.createElement("span");
            preview.className = "note-card-text";
            preview.dir = "auto";
            preview.textContent = rest.trim();
            card.appendChild(preview);
        }

        const date = document.createElement("span");
        date.className = "note-card-date";
        date.textContent = formatNoteDate(note.updated);
        card.appendChild(date);

        card.setAttribute("aria-label", "Open note: " + titleText);
        card.addEventListener("click", function () { openNote(note); });
        noteList.appendChild(card);
    });
}

// What the note looks like right now (to know if you changed anything)
function currentNoteState() {
    return noteTitleInput.value + "\u0000" + noteEditor.innerHTML + "\u0000" + noteColor +
        "\u0000" + JSON.stringify(noteShapes);
}

// Opens the full-screen note: empty for a new note, filled in for an existing one.
function openNote(note) {
    editingNoteId = note ? note.id : null;
    noteDialogTitle.textContent = note ? "Edit note" : "New note";
    noteTitleInput.value = note ? note.title : "";
    noteEditor.innerHTML = note ? cleanNoteHtml(note.html) : "";
    loadImagesInto(noteEditor);
    noteDeleteButton.hidden = !note;
    setNoteColor(note ? note.color : "default");
    setPenColor(TEXT_COLORS[0]);
    if (note && colorOf(note.color).key === "forest") setPenColor("#FFFFFF");
    closeTray();
    savedRange = null;
    addedImageIds = [];
    noteShapesLayer.innerHTML = "";
    closeNoteMenu();
    noteDialog.showModal();
    fitNoteToScreen();
    noteDialog.querySelector(".note-page").scrollTop = 0;
    // Shapes are drawn after the page is open, so they know how wide it is.
    noteShapes = cleanShapes(note ? note.shapes : []).map(function (s) { return Object.assign({}, s); });
    liftOldShapes();
    redrawShapes();
    noteStartState = currentNoteState();
    if (note) {
        noteEditor.focus();
        placeCursorAtEnd();
    } else {
        noteTitleInput.focus();
    }
}

// Closes the note. If something changed, asks first.
function closeNote(askFirst) {
    if (askFirst && currentNoteState() !== noteStartState &&
        !confirm("Close without saving? Your changes will be lost.")) {
        return;
    }
    // Pictures added but never saved: remove them from storage
    const saved = notes.find(function (n) { return n.id === editingNoteId; });
    const keep = saved ? imageIdsIn(saved.html) : [];
    deleteImages(addedImageIds.filter(function (id) { return keep.indexOf(id) === -1; }));
    addedImageIds = [];
    closeTray();
    closeNoteMenu();
    noteDialog.close();
    noteDialog.style.height = "";
    noteDialog.style.top = "";
}

function placeCursorAtEnd() {
    const range = document.createRange();
    range.selectNodeContents(noteEditor);
    range.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    savedRange = range.cloneRange();
}

// Remember where the cursor is in the note, so the tool buttons work there.
document.addEventListener("selectionchange", function () {
    const selection = window.getSelection();
    if (selection.rangeCount > 0 && noteEditor.contains(selection.anchorNode)) {
        savedRange = selection.getRangeAt(0).cloneRange();
        updateToolStates();
    }
});

// Put the cursor back where it was before you tapped a tool.
function restoreCursor() {
    const current = window.getSelection();
    if (document.activeElement === noteEditor && current.rangeCount > 0 && noteEditor.contains(current.anchorNode)) {
        return;   // the cursor never left the note
    }
    noteEditor.focus();
    if (savedRange && noteEditor.contains(savedRange.startContainer)) {
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(savedRange);
    } else {
        placeCursorAtEnd();
    }
}

// Runs a formatting command (bold, color, font…) on the selected text,
// or on what you type next if nothing is selected.
function formatNote(command, value) {
    restoreCursor();
    // Nothing selected: style what you type next.
    const fontAttribute = { foreColor: "color", fontName: "face", fontSize: "size" }[command];
    const selection0 = window.getSelection();
    if (fontAttribute && selection0.rangeCount > 0 && selection0.getRangeAt(0).collapsed) {
        styleAtCursor(fontAttribute, value);
        return;
    }
    document.execCommand("styleWithCSS", false, false);
    document.execCommand(command, false, value);
    const selection = window.getSelection();
    if (selection.rangeCount > 0) savedRange = selection.getRangeAt(0).cloneRange();
    updateToolStates();
}

// Puts a small invisible "pen" at the cursor with your color / font / size,
// so everything you type next comes out in that style. Picking several
// styles in a row adds them all to the same pen.
function styleAtCursor(attribute, value) {
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    const host = node.nodeType === Node.TEXT_NODE ? node.parentNode : node;
    let pen = host && host.closest ? host.closest("font.pen") : null;
    if (pen && pen.textContent.replace(/​/g, "") !== "") pen = null;   // already has text: start a new pen
    if (!pen || !noteEditor.contains(pen)) {
        pen = document.createElement("font");
        pen.className = "pen";
        pen.textContent = "​";
        range.insertNode(pen);
    }
    pen.setAttribute(attribute, value);
    const after = document.createRange();
    after.setStart(pen.firstChild, pen.firstChild.length);
    after.collapse(true);
    selection.removeAllRanges();
    selection.addRange(after);
    savedRange = after.cloneRange();
}

function insertIntoNote(html) {
    restoreCursor();
    document.execCommand("insertHTML", false, html);
    const selection = window.getSelection();
    if (selection.rangeCount > 0) savedRange = selection.getRangeAt(0).cloneRange();
}

function updateToolStates() {
    noteDialog.querySelectorAll("[data-cmd]").forEach(function (button) {
        let on = false;
        try { on = document.queryCommandState(button.dataset.cmd); } catch (error) { on = false; }
        button.classList.toggle("active", on);
    });
}

function setNoteColor(key) {
    noteColor = colorOf(key).key;
    paintNote(noteDialog, noteColor);
    paintNote(document.getElementById("tool-bg-swatch"), noteColor);
}

function setPenColor(color) {
    penColor = color;
    document.getElementById("tool-text-swatch").style.setProperty("--pen", color);
}


// ---- The tray under the tools (colors, fonts, sizes, shapes) ----
let openTrayName = "";

function closeTray() {
    openTrayName = "";
    noteTray.hidden = true;
    noteTray.innerHTML = "";
    noteDialog.querySelectorAll(".note-tool[data-tray]").forEach(function (button) {
        button.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
    });
}

function sheetButton(parent, label, className, onPick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", onPick);
    parent.appendChild(button);
    return button;
}

// One row of the panel, with an optional small label above it
function sheetRow(label, className) {
    if (label) {
        const p = document.createElement("p");
        p.className = "sheet-label";
        p.textContent = label;
        noteTray.appendChild(p);
    }
    const row = document.createElement("div");
    row.className = "sheet-row " + (className || "");
    noteTray.appendChild(row);
    return row;
}

// Text styles, like a phone notes app
const NOTE_STYLES = [
    { label: "Title",      block: "h1" },
    { label: "Heading",    block: "h2" },
    { label: "Subheading", block: "h3" },
    { label: "Body",       block: "div" },
    { label: "Monospaced", block: "pre" }
];

// The list the cursor is in right now (or null)
function currentList() {
    const selection = window.getSelection();
    if (selection.rangeCount === 0) return null;
    let node = selection.anchorNode;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentNode;
    const list = node && node.closest ? node.closest("ul, ol") : null;
    return list && noteEditor.contains(list) ? list : null;
}

// kind: "bullet", "dashed", "numbered" or "checklist". Tapping the same one again turns it off.
function toggleList(kind) {
    restoreCursor();
    let list = currentList();
    const wantNumbers = kind === "numbered";
    const special = kind === "checklist" || kind === "dashed" ? kind : "";
    const sameKind = list && (wantNumbers ? list.tagName === "OL"
        : list.tagName === "UL" && (special ? list.classList.contains(special)
            : !list.classList.contains("checklist") && !list.classList.contains("dashed")));
    if (sameKind) {
        document.execCommand(wantNumbers ? "insertOrderedList" : "insertUnorderedList");
    } else {
        if (!list || list.tagName !== (wantNumbers ? "OL" : "UL")) {
            document.execCommand(wantNumbers ? "insertOrderedList" : "insertUnorderedList");
            list = currentList();
        }
        if (list) {
            list.classList.remove("checklist", "dashed");
            if (special) list.classList.add(special);
            if (!list.className) list.removeAttribute("class");
        }
    }
    const selection = window.getSelection();
    if (selection.rangeCount > 0) savedRange = selection.getRangeAt(0).cloneRange();
}

// Was the tap on the round checkbox at the start of the line?
// (Arabic lines start on the right, English lines on the left.)
function clickedOnCheckbox(item, x) {
    const box = item.getBoundingClientRect();
    const firstLetter = (item.textContent.match(/[A-Za-z؀-ۿ]/) || [""])[0];
    const arabic = /[؀-ۿ]/.test(firstLetter);
    return arabic ? x > box.right - 34 : x < box.left + 34;
}

function openTray(name) {
    if (openTrayName === name) {
        closeTray();
        return;
    }
    closeTray();
    openTrayName = name;
    noteTray.hidden = false;
    noteTray.dataset.tray = name;
    const toolButton = noteDialog.querySelector('.note-tool[data-tray="' + name + '"]');
    toolButton.classList.add("open");
    toolButton.setAttribute("aria-expanded", "true");

    // Panel header: name + close
    const head = document.createElement("div");
    head.className = "sheet-head";
    const heading = document.createElement("h3");
    heading.textContent = { format: "Format", shape: "Shapes", bg: "Note color" }[name] || "";
    head.appendChild(heading);
    const close = sheetButton(head, "Close", "sheet-close", closeTray);
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
    noteTray.appendChild(head);

    if (name === "format") {
        // Title · Heading · Subheading · Body · Monospaced
        const styles = sheetRow("", "styles");
        NOTE_STYLES.forEach(function (style) {
            const button = sheetButton(styles, style.label, "style-chip style-" + style.block, function () {
                formatNote("formatBlock", "<" + style.block + ">");
            });
            button.textContent = style.label;
        });

        // B I U S   ·   lists   ·   indent
        const marks = sheetRow("", "marks");
        const group1 = document.createElement("div");
        group1.className = "seg";
        marks.appendChild(group1);
        [["bold", "<b>B</b>", "Bold"], ["italic", "<i>I</i>", "Italic"],
         ["underline", "<u>U</u>", "Underline"], ["strikeThrough", "<s>S</s>", "Strikethrough"]].forEach(function (m) {
            const button = sheetButton(group1, m[2], "seg-btn", function () { formatNote(m[0]); });
            button.dataset.cmd = m[0];
            button.innerHTML = m[1];
        });

        const lists = sheetRow("", "marks");
        const group2 = document.createElement("div");
        group2.className = "seg";
        lists.appendChild(group2);
        [["bullet", "•", "Bullet list"], ["dashed", "–", "Dashed list"],
         ["numbered", "1.", "Numbered list"], ["checklist", "◯", "Checklist"]].forEach(function (l) {
            const button = sheetButton(group2, l[2], "seg-btn", function () { toggleList(l[0]); });
            button.textContent = l[1];
        });
        const group3 = document.createElement("div");
        group3.className = "seg";
        lists.appendChild(group3);
        [["outdent", "⇤", "Move left"], ["indent", "⇥", "Move right"]].forEach(function (m) {
            const button = sheetButton(group3, m[2], "seg-btn", function () { formatNote(m[0]); });
            button.textContent = m[1];
        });

        // Text color (also colors a selected shape)
        const colors = sheetRow("Text color", "swatches");
        TEXT_COLORS.forEach(function (color) {
            const button = sheetButton(colors, "Text color " + color, "tray-swatch pen", function () {
                setPenColor(color);
                colors.querySelectorAll(".tray-swatch").forEach(function (b) { b.classList.remove("chosen"); });
                button.classList.add("chosen");
                if (selectedShape) {
                    selectedShape.shape.color = color;
                    selectedShape.querySelector(".ink").setAttribute("stroke", color);
                } else {
                    formatNote("foreColor", color);
                }
            });
            button.style.setProperty("--pen", color);
            button.classList.toggle("chosen", color === penColor);
        });

        const fonts = sheetRow("Font", "pills");
        NOTE_FONTS.forEach(function (font) {
            const button = sheetButton(fonts, "Font " + font.label, "tray-pill", function () {
                formatNote("fontName", font.value);
            });
            button.textContent = font.sample;
            button.style.fontFamily = '"' + font.value + '"';
        });

        const sizes = sheetRow("Size", "pills");
        NOTE_SIZES.forEach(function (size) {
            const button = sheetButton(sizes, "Size " + size.label, "tray-pill size-" + size.value, function () {
                formatNote("fontSize", size.value);
            });
            button.textContent = size.label;
        });
        updateToolStates();
    }

    if (name === "shape") {
        const hint = document.createElement("p");
        hint.className = "sheet-hint";
        hint.textContent = "Tap a shape to add it. Drag it to move, pull the dot to resize, ✕ to delete.";
        noteTray.appendChild(hint);
        const shapes = sheetRow("", "shapes");
        NOTE_SHAPES.forEach(function (shape) {
            const button = sheetButton(shapes, "Add " + shape.label, "tray-shape", function () {
                closeTray();
                addShape(shape.key);
            });
            button.innerHTML = shapeSvg(shape.key, "currentColor");
            button.title = shape.label;
        });
        const colors = sheetRow("Shape color", "swatches");
        TEXT_COLORS.forEach(function (color) {
            const button = sheetButton(colors, "Shape color " + color, "tray-swatch pen", function () {
                setPenColor(color);
                colors.querySelectorAll(".tray-swatch").forEach(function (b) { b.classList.remove("chosen"); });
                button.classList.add("chosen");
                if (selectedShape) {
                    selectedShape.shape.color = color;
                    selectedShape.querySelector(".ink").setAttribute("stroke", color);
                }
            });
            button.style.setProperty("--pen", color);
            button.classList.toggle("chosen", color === penColor);
        });
    }

    if (name === "bg") {
        const colors = sheetRow("", "swatches");
        NOTE_COLORS.forEach(function (color) {
            const button = sheetButton(colors, color.label + " note", "tray-swatch", function () {
                setNoteColor(color.key);
                colors.querySelectorAll(".tray-swatch").forEach(function (b) { b.classList.remove("chosen"); });
                button.classList.add("chosen");
            });
            paintNote(button, color.key);
            button.classList.toggle("chosen", color.key === noteColor);
            button.title = color.label;
        });
    }
}

// ---- Shapes: outlines that float on top of the text ----
// Each shape: { key: "circle", color: "#B23A3A", x: 0.3 (share of the width), y: 120, w: 110, h: 110 }
// Drag a shape to move it, drag its corner dot to make it bigger or smaller.
const noteCanvas = document.getElementById("note-canvas");
const noteShapesLayer = document.getElementById("note-shapes");
const SHAPE_PATHS = {
    line:     "M2 50H98",
    dashed:   "M2 50H98",
    arrow:    "M2 50H97M82 18L97 50L82 82",
    square:   "M4 4H96V96H4Z",
    circle:   "M50 3A47 47 0 1 1 49.99 3Z",
    triangle: "M50 4L96 96H4Z",
    star:     "M50 6L63 34.4L93 38.6L71 59.2L76.5 90L50 75L23.5 90L29 59.2L7 38.6L37 34.4Z",
    heart:    "M50 92C50 92 4 64 4 34A23 23 0 0 1 50 26A23 23 0 0 1 96 34C96 64 50 92 50 92Z"
};
const LINE_SHAPES = ["line", "dashed", "arrow"];
let noteShapes = [];
let selectedShape = null;   // the shape element you tapped

// The drawing. "hit" is a wide invisible line so a thin shape is easy to grab.
function shapeSvg(key, color) {
    const path = SHAPE_PATHS[key] || SHAPE_PATHS.line;
    const dash = key === "dashed" ? ' stroke-dasharray="9 8"' : "";
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path class="hit" d="' + path + '"/>' +
        '<path class="ink" d="' + path + '" stroke="' + color + '"' + dash + '/></svg>';
}

function cleanShapes(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (s) {
        return s && SHAPE_PATHS[s.key] && [s.x, s.y, s.w, s.h].every(function (n) { return typeof n === "number" && isFinite(n); });
    }).map(function (s) {
        return {
            key: s.key,
            color: /^#[0-9a-f]{3,8}$/i.test(s.color) ? s.color : TEXT_COLORS[0],
            x: s.x, y: s.y, w: s.w, h: s.h
        };
    });
}

// Draws one shape on the page
function drawShape(shape) {
    const el = document.createElement("div");
    el.className = "float-shape" + (LINE_SHAPES.indexOf(shape.key) !== -1 ? " is-line" : "");
    el.innerHTML = shapeSvg(shape.key, shape.color) +
        '<button type="button" class="shape-del" aria-label="Delete shape">×</button>' +
        '<span class="shape-handle" aria-hidden="true"></span>';
    el.shape = shape;
    placeShape(el);
    noteShapesLayer.appendChild(el);
    return el;
}

function placeShape(el) {
    const s = el.shape;
    el.style.left = (s.x * noteCanvas.clientWidth) + "px";
    el.style.top = s.y + "px";
    el.style.width = s.w + "px";
    el.style.height = s.h + "px";
}

function redrawShapes() {
    noteShapesLayer.innerHTML = "";
    selectedShape = null;
    noteShapes.forEach(drawShape);
    growCanvas();
}

// Make the page tall enough for shapes dragged below the text
function growCanvas() {
    let bottom = 0;
    noteShapes.forEach(function (s) { bottom = Math.max(bottom, s.y + s.h); });
    noteCanvas.style.minHeight = bottom > 0 ? (bottom + 60) + "px" : "";
}

function selectShape(el) {
    if (selectedShape === el) return;
    if (selectedShape) selectedShape.classList.remove("selected");
    selectedShape = el;
    if (el) {
        el.classList.add("selected");
        noteShapesLayer.appendChild(el);   // bring to the front
        if (document.activeElement === noteEditor) noteEditor.blur();
    }
}

function removeShape(el) {
    noteShapes = noteShapes.filter(function (s) { return s !== el.shape; });
    el.remove();
    if (selectedShape === el) selectedShape = null;
    growCanvas();
}

// Adds a new shape in the middle of what you're looking at
function addShape(key) {
    const page = noteDialog.querySelector(".note-page");
    const width = noteCanvas.clientWidth;
    const isLine = LINE_SHAPES.indexOf(key) !== -1;
    const w = isLine ? Math.min(220, width - 20) : 110;
    const h = isLine ? (key === "arrow" ? 36 : 22) : 110;
    const visibleTop = Math.max(0, page.scrollTop - noteCanvas.offsetTop);
    const shape = {
        key: key,
        color: penColor,
        x: Math.max(0, (width - w) / 2) / width,
        y: visibleTop + 60,
        w: w,
        h: h
    };
    noteShapes.push(shape);
    const el = drawShape(shape);
    growCanvas();
    selectShape(el);
}

// Old notes had shapes inside the text: turn them into floating shapes.
function liftOldShapes() {
    noteEditor.querySelectorAll(".note-shape").forEach(function (old) {
        const key = old.dataset.shape || "line";
        const ink = old.querySelector("[stroke]:not([stroke='none']), [fill]:not([fill='none'])");
        const color = ink ? (ink.getAttribute("stroke") && ink.getAttribute("stroke") !== "none"
            ? ink.getAttribute("stroke") : ink.getAttribute("fill")) : TEXT_COLORS[0];
        const width = noteCanvas.clientWidth || 1;
        const isLine = LINE_SHAPES.indexOf(key) !== -1;
        noteShapes.push({
            key: SHAPE_PATHS[key] ? key : "line",
            color: color,
            x: Math.max(0, old.offsetLeft) / width,
            y: old.offsetTop,
            w: isLine ? Math.min(220, width - 20) : 84,
            h: isLine ? 22 : 84
        });
        old.remove();
    });
}

// Moving and resizing with a finger or the mouse
let shapeDrag = null;

noteShapesLayer.addEventListener("pointerdown", function (event) {
    const el = event.target.closest(".float-shape");
    if (!el) return;
    event.preventDefault();
    if (event.target.closest(".shape-del")) {
        removeShape(el);
        return;
    }
    selectShape(el);
    const s = el.shape;
    shapeDrag = {
        el: el,
        mode: event.target.closest(".shape-handle") ? "resize" : "move",
        startX: event.clientX,
        startY: event.clientY,
        left: s.x * noteCanvas.clientWidth,
        top: s.y,
        w: s.w,
        h: s.h
    };
    el.setPointerCapture(event.pointerId);
});

noteShapesLayer.addEventListener("pointermove", function (event) {
    if (!shapeDrag) return;
    event.preventDefault();
    const d = shapeDrag;
    const s = d.el.shape;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    const width = noteCanvas.clientWidth;
    if (d.mode === "move") {
        const left = Math.min(Math.max(d.left + dx, 0), Math.max(0, width - s.w));
        s.x = left / width;
        s.y = Math.max(0, d.top + dy);
    } else {
        const isLine = d.el.classList.contains("is-line");
        s.w = Math.max(24, Math.min(d.w + dx, width - d.left));
        s.h = Math.max(isLine ? 12 : 24, d.h + dy);
    }
    placeShape(d.el);
});

function endShapeDrag() {
    if (!shapeDrag) return;
    shapeDrag = null;
    growCanvas();
}
noteShapesLayer.addEventListener("pointerup", endShapeDrag);
noteShapesLayer.addEventListener("pointercancel", endShapeDrag);

// Tap anywhere else: the shape is no longer selected
noteDialog.addEventListener("pointerdown", function (event) {
    if (!selectedShape) return;
    if (event.target.closest(".float-shape") || event.target.closest(".note-tools, #note-tray")) return;
    selectShape(null);
});

// Delete / Backspace removes the selected shape (on a keyboard)
noteDialog.addEventListener("keydown", function (event) {
    if (!selectedShape || document.activeElement === noteEditor || document.activeElement === noteTitleInput) return;
    if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeShape(selectedShape);
    }
});

// Keep shapes in place when the screen turns or the window changes size
window.addEventListener("resize", function () {
    if (!noteDialog.open) return;
    noteShapesLayer.querySelectorAll(".float-shape").forEach(placeShape);
});


// ---- Buttons ----
noteDialog.querySelector(".note-tools").addEventListener("click", function (event) {
    const button = event.target.closest(".note-tool");
    if (!button) return;
    closeNoteMenu();
    if (button.dataset.tray) openTray(button.dataset.tray);
});

// Checklist button: turns the line into a checklist (or back to normal text)
document.getElementById("note-check-btn").addEventListener("click", function () {
    closeTray();
    toggleList("checklist");
});

// Table button: a small 3 × 3 table
document.getElementById("note-table-btn").addEventListener("click", function () {
    closeTray();
    let rows = "";
    for (let r = 0; r < 3; r++) {
        rows += "<tr>" + "<td><br></td><td><br></td><td><br></td>" + "</tr>";
    }
    insertIntoNote('<table class="note-table"><tbody>' + rows + "</tbody></table><div><br></div>");
});

// Tapping a tool should not take the cursor out of the note.
[noteDialog.querySelector(".note-tools"), noteTray].forEach(function (bar) {
    bar.addEventListener("mousedown", function (event) {
        if (event.target.closest("button")) event.preventDefault();
    });
});

document.getElementById("note-image-btn").addEventListener("click", function () {
    closeTray();
    noteImageInput.click();
});

noteImageInput.addEventListener("change", function () {
    const file = noteImageInput.files[0];
    noteImageInput.value = "";
    if (!file) return;
    shrinkImage(file).then(function (dataUrl) {
        const id = "img-" + Date.now();
        return putImage(id, dataUrl).then(function () {
            addedImageIds.push(id);
            insertIntoNote('<img class="note-img" data-img="' + id + '" src="' + dataUrl + '" alt=""><div><br></div>');
        });
    }).catch(function () {
        showToast("Couldn't add this picture. Try another one.", "i-note");
    });
});

// Tap a picture to select it; press Backspace/Delete to remove it.
// Tap the circle in front of a checklist line to tick it.
noteEditor.addEventListener("click", function (event) {
    const item = event.target.closest("ul.checklist > li");
    if (item && clickedOnCheckbox(item, event.clientX)) {
        item.classList.toggle("done");
        return;
    }
    const thing = event.target.closest(".note-img");
    if (!thing) return;
    const range = document.createRange();
    range.selectNode(thing);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    savedRange = range.cloneRange();
});

// Saves the note. Returns false if the note is still empty (nothing to save).
function saveCurrentNote() {
    const title = noteTitleInput.value.trim();

    // Save the note without the picture data (that is kept in the database).
    const copy = document.createElement("div");
    copy.innerHTML = cleanNoteHtml(noteEditor.innerHTML);
    copy.querySelectorAll("img[data-img]").forEach(function (img) { img.removeAttribute("src"); });
    const html = copy.innerHTML;
    const text = (noteEditor.innerText || "").replace(/​/g, "").replace(/\n{3,}/g, "\n\n").trim();
    const hasPictureOrShape = copy.querySelector("img") !== null || noteShapes.length > 0;
    const shapes = cleanShapes(noteShapes).map(function (s) {
        return { key: s.key, color: s.color, x: Math.round(s.x * 1000) / 1000,
                 y: Math.round(s.y), w: Math.round(s.w), h: Math.round(s.h) };
    });

    if (title === "" && text === "" && !hasPictureOrShape) return false;

    const existing = notes.find(function (n) { return n.id === editingNoteId; });
    if (existing) {
        // Pictures you removed from the note: delete them from storage too
        const stillThere = imageIdsIn(html);
        deleteImages(imageIdsIn(existing.html).filter(function (id) { return stillThere.indexOf(id) === -1; }));
        existing.title = title;
        existing.html = html;
        existing.text = text;
        existing.color = noteColor;
        existing.shapes = shapes;
        existing.updated = Date.now();
    } else {
        editingNoteId = Date.now();
        notes.push({ id: editingNoteId, title: title, html: html, text: text, color: noteColor, shapes: shapes, updated: Date.now() });
    }
    saveNotes();
    renderNotes();
    noteStartState = currentNoteState();
    noteDeleteButton.hidden = false;
    noteDialogTitle.textContent = "Edit note";
    return true;
}

// ✓ Done: save, hide the keyboard and the panels, stay in the note
noteForm.addEventListener("submit", function (event) {
    event.preventDefault();
    closeTray();
    closeNoteMenu();
    selectShape(null);
    if (document.activeElement) document.activeElement.blur();
    if (currentNoteState() !== noteStartState && saveCurrentNote()) {
        showToast("Note saved", "i-note");
    }
});

// ‹ Back: save automatically (like a phone notes app) and go back to the list
function leaveNote() {
    if (currentNoteState() !== noteStartState) saveCurrentNote();
    closeNote(false);
}
document.getElementById("note-back").addEventListener("click", leaveNote);
// The Esc key / back gesture does the same
noteDialog.addEventListener("cancel", function (event) {
    event.preventDefault();
    leaveNote();
});

noteDeleteButton.addEventListener("click", function () {
    closeNoteMenu();
    if (!confirm("Delete this note? This can't be undone.")) return;
    const note = notes.find(function (n) { return n.id === editingNoteId; });
    if (note) deleteImages(imageIdsIn(note.html));
    notes = notes.filter(function (n) { return n.id !== editingNoteId; });
    saveNotes();
    closeNote(false);
    renderNotes();
});

noteNewButton.addEventListener("click", function () { openNote(null); });


// ---- Share ----
document.getElementById("note-share").addEventListener("click", function () {
    closeNoteMenu();
    const title = noteTitleInput.value.trim();
    const body = (noteEditor.innerText || "").replace(/​/g, "").replace(/\n{3,}/g, "\n\n").trim();
    const text = title && body ? title + "\n\n" + body : (title || body);
    if (text === "") {
        showToast("Write something first, then share it.", "i-note");
        return;
    }
    if (navigator.share) {
        navigator.share({ title: title || "Note", text: text }).catch(function () {});
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
            showToast("Note copied. Paste it anywhere.", "i-note");
        }).catch(function () {});
    }
});


// ---- The "…" menu: note color and delete ----
const noteMenu = document.getElementById("note-menu");
const noteMoreButton = document.getElementById("note-more");

function closeNoteMenu() {
    noteMenu.hidden = true;
    noteMoreButton.setAttribute("aria-expanded", "false");
}

noteMoreButton.addEventListener("click", function () {
    if (!noteMenu.hidden) {
        closeNoteMenu();
        return;
    }
    closeTray();
    const holder = document.getElementById("note-menu-colors");
    holder.innerHTML = "";
    NOTE_COLORS.forEach(function (color) {
        const button = sheetButton(holder, color.label + " note", "tray-swatch", function () {
            setNoteColor(color.key);
            holder.querySelectorAll(".tray-swatch").forEach(function (b) { b.classList.remove("chosen"); });
            button.classList.add("chosen");
        });
        paintNote(button, color.key);
        button.classList.toggle("chosen", color.key === noteColor);
        button.title = color.label;
    });
    noteMenu.hidden = false;
    noteMoreButton.setAttribute("aria-expanded", "true");
});

// Tap outside the menu: close it
noteDialog.addEventListener("pointerdown", function (event) {
    if (noteMenu.hidden) return;
    if (event.target.closest("#note-menu, #note-more")) return;
    closeNoteMenu();
});


// ---- Keep the tool bar just above the phone keyboard ----
// On iPhone the keyboard covers the page instead of shrinking it,
// so the note window is resized to the part of the screen you can see.
function fitNoteToScreen() {
    const view = window.visualViewport;
    if (!view || !noteDialog.open) return;
    noteDialog.style.height = view.height + "px";
    noteDialog.style.top = view.offsetTop + "px";
}
if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitNoteToScreen);
    window.visualViewport.addEventListener("scroll", fitNoteToScreen);
}


// ---------- 16. Start the app ----------
applyTheme(getStartingTheme());
buildColorPicker(colorInput, "");
showMessage();
showGreeting();
renderProfile(false);
updateNotifyButton();
showView(currentView);
checkReminders();
// Get the server's key ready ahead of time (so tapping the bell is quick), and resend reminders
if (pushSupported() && Notification.permission !== "denied") {
    getVapidKey().catch(function () { /* the server isn't set up yet: try again next time */ });
}
scheduleReminderSync();

// Every 30 seconds: check reminders, and notice when a new day has started
// (then the greeting, "Today" and the Daily Ascent start fresh by themselves).
let lastSeenDay = todayString();
setInterval(function () {
    checkReminders();
    if (todayString() !== lastSeenDay) {
        // If you were looking at "today", follow it to the new day.
        if (listDay === lastSeenDay) {
            listDay = todayString();
            centerDayStrip = true;
        }
        lastSeenDay = todayString();
        showGreeting();
        renderTasks();
    }
}, 30000);
// On a phone, "closing" the app usually just sends it to the background.
// So when you come back after at least 10 seconds away, you get a new message too.
let hiddenSince = null;
document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
        hiddenSince = Date.now();
        return;
    }
    if (hiddenSince !== null && Date.now() - hiddenSince >= 10000) {
        showMessage();
    }
    hiddenSince = null;
    if (!document.hidden) {
        showGreeting(); // the day may have changed while the app was in the background
        checkReminders();
        renderTasks();
    }
});
