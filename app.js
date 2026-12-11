(() => {
  const ROLE_STORAGE_KEY = "studyPlannerRole";
  const QUOTE_INDEX_KEY = "studyPlannerQuoteIdx";
  const SHOWCASE_INTERVAL_MS = 3000;

  const PRESETS = {
    "25-5": { focusMinutes: 25, breakMinutes: 5 },
    "50-10": { focusMinutes: 50, breakMinutes: 10 },
  };

  const ROLE_CONFIG = {
    student: {
      badge: "Student Mode",
      greeting: "Academic Study Planner",
      avatar: "assets/student.jpg",
      priorityPlaceholder: "e.g., Master Calculus Chapter 5",
      todoPlaceholder: "e.g., Summarize lecture notes & flashcards",
      goalPlaceholder: "e.g., Score 90%+ on midterms",
      defaultPriorities: [
        { id: "sp1", text: "Review Algorithms lecture slides", completed: false },
        { id: "sp2", text: "Complete weekly problem set", completed: false },
      ],
      defaultTodos: [
        { id: "st1", text: "Organize study flashcards", completed: false },
        { id: "st2", text: "Read textbook Chapter 4", completed: false },
        { id: "st3", text: "Practice 3 past exam questions", completed: false },
      ],
      defaultGoals: [
        { id: "sg1", text: "Finish exam prep 3 days early", completed: false },
        { id: "sg2", text: "Complete 4 focused Pomodoro rounds daily", completed: false },
      ],
    },
    professional: {
      badge: "Working Professional Mode",
      greeting: "Career & Deep Work Planner",
      avatar: "assets/professional.jpg",
      priorityPlaceholder: "e.g., Ship API refactor spec",
      todoPlaceholder: "e.g., Complete system design practice module",
      goalPlaceholder: "e.g., Earn AWS Solutions Architect cert",
      defaultPriorities: [
        { id: "pp1", text: "Deep work: Architecture RFC review", completed: false },
        { id: "pp2", text: "Complete certification practice lab", completed: false },
      ],
      defaultTodos: [
        { id: "pt1", text: "Clear priority code review queue", completed: false },
        { id: "pt2", text: "Study 30 mins of distributed systems", completed: false },
        { id: "pt3", text: "Document sprint learnings", completed: false },
      ],
      defaultGoals: [
        { id: "pg1", text: "Complete cloud certification this quarter", completed: false },
        { id: "pg2", text: "Protect 2 hours of distraction-free deep work", completed: false },
      ],
    },
  };

  const MOTIVATIONAL_QUOTES = [
    "Small consistent steps every day build extraordinary mastery.",
    "Focus is not about doing more; it is about giving your best to what matters now.",
    "One finished Pomodoro brings you closer to the goal than ten hours of planning.",
    "Progress beats perfection. Keep showing up for your future self.",
    "Deep work today turns tomorrow's hardest challenges into second nature.",
    "Every completed task is proof that your discipline works.",
    "Rest well during breaks, return sharp for the next round.",
  ];

  const CLOCK_RING_CIRCUMFERENCE = 2 * Math.PI * 95;

  // DOM Elements — Landing & Topbar
  const landingView = document.getElementById("landing-view");
  const dashboardView = document.getElementById("dashboard-view");
  const slides = Array.from(document.querySelectorAll(".showcase-slide"));
  const dots = Array.from(document.querySelectorAll(".showcase-dots .dot"));
  const roleButtons = Array.from(document.querySelectorAll(".role-btn"));
  const changeRoleBtn = document.getElementById("change-role-btn");
  const dashAvatar = document.getElementById("dash-avatar");
  const dashRoleBadge = document.getElementById("dash-role-badge");
  const dashGreeting = document.getElementById("dash-greeting");

  // DOM Elements — Left Column (Santa Pomodoro Journey)
  const journeyLane = document.getElementById("journey-lane");
  const journeyTrackFill = document.getElementById("journey-track-fill");
  const journeyProgressLabel = document.getElementById("journey-progress-label");
  const santaRunner = document.getElementById("santa-runner");
  const giftStation = document.getElementById("gift-station");
  const giftStationLabel = document.getElementById("gift-station-label");
  const confettiLayer = document.getElementById("confetti-layer");
  const previewFinishBtn = document.getElementById("preview-finish-btn");
  const resetJourneyBtn = document.getElementById("reset-journey-btn");

  // DOM Elements — Middle Column (Priority, To-Do, Pomodoro Clock)
  const priorityForm = document.getElementById("priority-form");
  const priorityInput = document.getElementById("priority-input");
  const priorityListEl = document.getElementById("priority-list");
  const priorityCountEl = document.getElementById("priority-count");
  const priorityEmptyEl = document.getElementById("priority-empty");

  const todoForm = document.getElementById("todo-form");
  const todoInput = document.getElementById("todo-input");
  const todoListEl = document.getElementById("todo-list");
  const todoCountEl = document.getElementById("todo-count");
  const todoEmptyEl = document.getElementById("todo-empty");

  const modeButtons = Array.from(document.querySelectorAll(".mode-btn"));
  const clockDialMarks = document.getElementById("clock-dial-marks");
  const clockProgressRing = document.getElementById("clock-progress-ring");
  const clockPhaseEl = document.getElementById("clock-phase");
  const timerDisplay = document.getElementById("timer-display");
  const autoBreakCheckbox = document.getElementById("auto-break-checkbox");
  const startBreakBtn = document.getElementById("start-break-btn");
  const timerStartBtn = document.getElementById("timer-start-btn");
  const timerPauseBtn = document.getElementById("timer-pause-btn");
  const timerResetBtn = document.getElementById("timer-reset-btn");

  // DOM Elements — Right Column (Calendar, Goals, Motivation)
  const festiveBannerEl = document.getElementById("festive-banner");
  const calMonthBannerEl = document.getElementById("cal-month-banner");
  const calYearLabelEl = document.getElementById("cal-year-label");
  const calDaysGridEl = document.getElementById("cal-days-grid");
  const calPrevBtn = document.getElementById("cal-prev-btn");
  const calNextBtn = document.getElementById("cal-next-btn");

  const goalForm = document.getElementById("goal-form");
  const goalInput = document.getElementById("goal-input");
  const goalsListEl = document.getElementById("goals-list");
  const goalsCountEl = document.getElementById("goals-count");
  const goalsEmptyEl = document.getElementById("goals-empty");

  const motivationQuoteEl = document.getElementById("motivation-quote");
  const nextQuoteBtn = document.getElementById("next-quote-btn");

  // App State
  let activeRole = "student";
  let activeSlideIndex = 0;
  let showcaseTimerId = null;

  let activePresetKey = "25-5";
  let currentPhase = "focus"; // "focus" | "break"
  let totalPhaseSeconds = PRESETS["25-5"].focusMinutes * 60;
  let remainingSeconds = totalPhaseSeconds;
  let timerIntervalId = null;
  let isFinishPreview = false;

  const today = new Date();
  let calendarYear = today.getFullYear();
  let calendarMonth = today.getMonth();
  let selectedDayKey = formatDateKey(today);

  let quoteIndex = Number(localStorage.getItem(QUOTE_INDEX_KEY)) || 0;

  /* =========================================================
     Landing Showcase Rotation (every 3 seconds)
     ========================================================= */
  function showSlide(nextIndex) {
    if (slides.length < 2 || nextIndex === activeSlideIndex) return;
    const prevIndex = activeSlideIndex;

    slides.forEach((slide, idx) => {
      slide.classList.remove("is-active", "is-leaving");
      if (idx === prevIndex) {
        slide.classList.add("is-leaving");
      } else if (idx === nextIndex) {
        slide.classList.add("is-active");
      }
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === nextIndex);
    });

    activeSlideIndex = nextIndex;
  }

  function startShowcase() {
    stopShowcase();
    showcaseTimerId = window.setInterval(() => {
      showSlide((activeSlideIndex + 1) % slides.length);
    }, SHOWCASE_INTERVAL_MS);
  }

  function stopShowcase() {
    if (showcaseTimerId !== null) {
      window.clearInterval(showcaseTimerId);
      showcaseTimerId = null;
    }
  }

  /* =========================================================
     Storage Helpers (Role-Scoped Lists)
     ========================================================= */
  function getStorageKey(kind) {
    return `studyPlanner_${kind}_${activeRole}`;
  }

  function loadList(kind, defaults) {
    try {
      const raw = localStorage.getItem(getStorageKey(kind));
      if (raw === null) {
        localStorage.setItem(getStorageKey(kind), JSON.stringify(defaults));
        return defaults.map((item) => ({ ...item }));
      }
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  function saveList(kind, items) {
    localStorage.setItem(getStorageKey(kind), JSON.stringify(items));
  }

  /* =========================================================
     Role Selection & View Transition
     ========================================================= */
  function configureDashboardForRole(role) {
    activeRole = ROLE_CONFIG[role] ? role : "student";
    const config = ROLE_CONFIG[activeRole];

    dashAvatar.src = config.avatar;
    dashRoleBadge.textContent = config.badge;
    dashGreeting.textContent = config.greeting;
    priorityInput.placeholder = config.priorityPlaceholder;
    todoInput.placeholder = config.todoPlaceholder;
    goalInput.placeholder = config.goalPlaceholder;

    renderPriorities();
    renderTodos();
    renderGoals();
    renderCalendar();
    renderQuote();
    updateTimerAndJourneyUI();
  }

  function transitionToDashboard(role, immediate = false) {
    stopShowcase();
    configureDashboardForRole(role);

    if (immediate) {
      landingView.classList.add("is-hidden");
      landingView.hidden = true;
      dashboardView.hidden = false;
      dashboardView.classList.remove("is-hidden");
      dashboardView.classList.add("is-visible");
      requestAnimationFrame(updateJourneyPosition);
      return;
    }

    landingView.classList.add("is-exiting");
    window.setTimeout(() => {
      landingView.classList.add("is-hidden");
      landingView.classList.remove("is-exiting");
      landingView.hidden = true;

      dashboardView.hidden = false;
      dashboardView.classList.remove("is-hidden");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          dashboardView.classList.add("is-visible");
          updateJourneyPosition();
        });
      });
    }, 360);
  }

  function transitionToLanding() {
    localStorage.removeItem(ROLE_STORAGE_KEY);
    pauseTimer();

    dashboardView.classList.remove("is-visible");
    window.setTimeout(() => {
      dashboardView.classList.add("is-hidden");
      dashboardView.hidden = true;

      landingView.hidden = false;
      landingView.classList.remove("is-hidden");
      landingView.classList.add("is-exiting");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          landingView.classList.remove("is-exiting");
        });
      });
      startShowcase();
    }, 340);
  }

  /* =========================================================
     Pomodoro Clean Numbered Dial & Timer (25m / 50m + Optional Break)
     ========================================================= */
  function buildClockDial() {
    if (!clockDialMarks) return;
    clockDialMarks.innerHTML = "";
    const cx = 110;
    const cy = 110;

    for (let i = 0; i < 60; i += 1) {
      const angleRad = ((i * 6 - 90) * Math.PI) / 180;
      const isMajor = i % 5 === 0;
      const rOuter = 90;
      const rInner = isMajor ? 82 : 86;

      const x1 = cx + rInner * Math.cos(angleRad);
      const y1 = cy + rInner * Math.sin(angleRad);
      const x2 = cx + rOuter * Math.cos(angleRad);
      const y2 = cy + rOuter * Math.sin(angleRad);

      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", x1.toFixed(2));
      line.setAttribute("y1", y1.toFixed(2));
      line.setAttribute("x2", x2.toFixed(2));
      line.setAttribute("y2", y2.toFixed(2));
      line.setAttribute("stroke-width", isMajor ? "1.8" : "0.9");
      line.setAttribute("class", "clock-tick");
      clockDialMarks.appendChild(line);

      if (isMajor) {
        const rText = 71;
        const tx = cx + rText * Math.cos(angleRad);
        const ty = cy + rText * Math.sin(angleRad);
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", tx.toFixed(2));
        text.setAttribute("y", ty.toFixed(2));
        text.setAttribute("class", "clock-number");
        text.textContent = String(i);
        clockDialMarks.appendChild(text);
      }
    }

    if (clockProgressRing) {
      clockProgressRing.style.strokeDasharray = `${CLOCK_RING_CIRCUMFERENCE.toFixed(2)}`;
      clockProgressRing.style.strokeDashoffset = "0";
    }
  }

  function updateClockRing(secondsLeft, totalSecs) {
    if (!clockProgressRing) return;
    const fraction = totalSecs > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSecs)) : 0;
    const offset = CLOCK_RING_CIRCUMFERENCE * (1 - fraction);
    clockProgressRing.style.strokeDashoffset = offset.toFixed(2);
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function getJourneyProgress() {
    if (isFinishPreview) return 1;
    if (totalPhaseSeconds <= 0) return 0;
    const elapsed = totalPhaseSeconds - remainingSeconds;
    return Math.max(0, Math.min(1, elapsed / totalPhaseSeconds));
  }

  function updateJourneyPosition() {
    const progress = getJourneyProgress();
    const pct = Math.round(progress * 100);

    if (journeyProgressLabel) {
      journeyProgressLabel.textContent = `${pct}%`;
    }
    if (journeyTrackFill) {
      journeyTrackFill.style.height = `${pct}%`;
    }
    if (santaRunner && journeyLane) {
      const startTop = 34;
      const laneHeight = journeyLane.clientHeight || 450;
      const stationHeight = giftStation ? giftStation.offsetHeight + 14 : 98;
      const runnerHeight = santaRunner.offsetHeight || 130;
      const maxTop = Math.max(startTop, laneHeight - stationHeight - runnerHeight + 6);
      const currentTop = startTop + (maxTop - startTop) * progress;
      santaRunner.style.top = `${currentTop.toFixed(1)}px`;
      santaRunner.classList.toggle("is-running", timerIntervalId !== null);
      santaRunner.classList.toggle("is-celebrating", isFinishPreview);
    }
  }

  function updateBreakButtonVisibility(show) {
    if (!startBreakBtn) return;
    const breakMins = PRESETS[activePresetKey].breakMinutes;
    startBreakBtn.textContent = `Start ${breakMins}m Break`;
    startBreakBtn.hidden = !show;
    startBreakBtn.classList.toggle("is-hidden", !show);
  }

  function updateTimerAndJourneyUI() {
    const preset = PRESETS[activePresetKey];
    const phaseLabel =
      currentPhase === "focus"
        ? `Focus • ${preset.focusMinutes}m`
        : `Break • ${preset.breakMinutes}m`;

    timerDisplay.textContent = formatTime(remainingSeconds);
    clockPhaseEl.textContent = phaseLabel;
    updateClockRing(remainingSeconds, totalPhaseSeconds);
    updateJourneyPosition();
  }

  function clearCelebration() {
    isFinishPreview = false;
    giftStation.classList.remove("is-opened");
    giftStationLabel.textContent = "Finish Station";
    santaRunner.classList.remove("is-celebrating");
    if (confettiLayer) {
      confettiLayer.innerHTML = "";
    }
  }

  function spawnConfetti() {
    if (!confettiLayer) return;
    confettiLayer.innerHTML = "";
    const colors = ["#E11D48", "#16A34A", "#F59E0B", "#2563EB", "#D97706", "#EC4899"];

    for (let i = 0; i < 42; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.left = `${10 + Math.random() * 80}%`;
      piece.style.bottom = `${56 + Math.random() * 32}px`;
      piece.style.setProperty("--dx-mid", `${(Math.random() - 0.5) * 96}px`);
      piece.style.setProperty("--dx-end", `${(Math.random() - 0.5) * 150}px`);
      piece.style.animationDelay = `${(Math.random() * 0.45).toFixed(2)}s`;
      confettiLayer.appendChild(piece);
    }
  }

  function triggerGiftCelebration() {
    isFinishPreview = true;
    updateJourneyPosition();
    giftStation.classList.remove("is-opened");
    void giftStation.offsetWidth;
    giftStation.classList.add("is-opened");
    giftStationLabel.textContent = "Gift Opened!";
    spawnConfetti();
  }

  function setPreset(presetKey) {
    if (!PRESETS[presetKey]) return;
    pauseTimer();
    clearCelebration();
    updateBreakButtonVisibility(false);

    activePresetKey = presetKey;
    currentPhase = "focus";
    totalPhaseSeconds = PRESETS[presetKey].focusMinutes * 60;
    remainingSeconds = totalPhaseSeconds;

    modeButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.preset === presetKey);
    });
    updateTimerAndJourneyUI();
  }

  function startBreakSession() {
    pauseTimer();
    clearCelebration();
    updateBreakButtonVisibility(false);

    currentPhase = "break";
    totalPhaseSeconds = PRESETS[activePresetKey].breakMinutes * 60;
    remainingSeconds = totalPhaseSeconds;
    updateTimerAndJourneyUI();
    startTimer();
  }

  function startTimer() {
    if (timerIntervalId !== null) return;
    if (isFinishPreview) {
      clearCelebration();
    }
    updateBreakButtonVisibility(false);

    if (remainingSeconds <= 0) {
      currentPhase = "focus";
      totalPhaseSeconds = PRESETS[activePresetKey].focusMinutes * 60;
      remainingSeconds = totalPhaseSeconds;
    }

    timerIntervalId = window.setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        updateTimerAndJourneyUI();
        if (remainingSeconds === 0) {
          handlePhaseComplete();
        }
      }
    }, 1000);

    updateTimerAndJourneyUI();
  }

  function pauseTimer() {
    if (timerIntervalId !== null) {
      window.clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    updateJourneyPosition();
  }

  function resetTimer() {
    pauseTimer();
    clearCelebration();
    updateBreakButtonVisibility(false);

    currentPhase = "focus";
    totalPhaseSeconds = PRESETS[activePresetKey].focusMinutes * 60;
    remainingSeconds = totalPhaseSeconds;
    updateTimerAndJourneyUI();
  }

  function handlePhaseComplete() {
    pauseTimer();
    if (currentPhase === "focus") {
      triggerGiftCelebration();
      if (autoBreakCheckbox && autoBreakCheckbox.checked) {
        startBreakSession();
      } else {
        updateBreakButtonVisibility(true);
      }
    } else {
      resetTimer();
    }
  }

  /* =========================================================
     Shared Task & Goal List Rendering
     ========================================================= */
  function createCheckItemElement(item, options) {
    const li = document.createElement("li");
    li.className = `check-item${item.completed ? " is-completed" : ""}`;

    const left = document.createElement("div");
    left.className = "check-item-left";

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "check-circle";
    checkBtn.setAttribute("aria-pressed", String(Boolean(item.completed)));
    checkBtn.setAttribute("aria-label", `Toggle ${item.text}`);
    checkBtn.textContent = "✓";
    checkBtn.addEventListener("click", () => options.onToggle(item.id));

    const textSpan = document.createElement("span");
    textSpan.className = "check-item-text";
    textSpan.textContent = item.text;

    left.append(checkBtn, textSpan);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    if (options.onEdit) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "item-icon-btn";
      editBtn.textContent = "✎";
      editBtn.setAttribute("aria-label", `Edit ${item.text}`);
      editBtn.addEventListener("click", () => {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "goal-edit-input";
        input.value = item.text;
        input.maxLength = 120;

        let committed = false;
        const commit = () => {
          if (committed) return;
          committed = true;
          const nextText = input.value.trim();
          options.onEdit(item.id, nextText || item.text);
        };

        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            committed = true;
            options.onEdit(item.id, item.text);
          }
        });
        input.addEventListener("blur", commit);

        left.replaceChild(input, textSpan);
        input.focus();
        input.select();
      });
      actions.appendChild(editBtn);
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "item-icon-btn";
    deleteBtn.textContent = "×";
    deleteBtn.setAttribute("aria-label", `Delete ${item.text}`);
    deleteBtn.addEventListener("click", () => options.onDelete(item.id));
    actions.appendChild(deleteBtn);

    li.append(left, actions);
    return li;
  }

  function renderCheckCollection({ kind, defaults, listEl, countEl, emptyEl, onEdit, advanceOnComplete }) {
    const items = loadList(kind, defaults);
    listEl.innerHTML = "";
    const completedCount = items.filter((item) => item.completed).length;
    countEl.textContent = `${completedCount}/${items.length}`;
    emptyEl.classList.toggle("is-hidden", items.length > 0);

    items.forEach((item) => {
      const el = createCheckItemElement(item, {
        onToggle: (id) => {
          let becameCompleted = false;
          const updated = items.map((entry) => {
            if (entry.id !== id) return entry;
            becameCompleted = !entry.completed;
            return { ...entry, completed: !entry.completed };
          });
          saveList(kind, updated);
          renderAllLists();
          if (advanceOnComplete && becameCompleted) {
            advanceQuote();
          }
        },
        onEdit: onEdit
          ? (id, nextText) => {
              const updated = items.map((entry) =>
                entry.id === id ? { ...entry, text: nextText } : entry
              );
              saveList(kind, updated);
              renderAllLists();
            }
          : null,
        onDelete: (id) => {
          const updated = items.filter((entry) => entry.id !== id);
          saveList(kind, updated);
          renderAllLists();
        },
      });
      listEl.appendChild(el);
    });
  }

  function renderPriorities() {
    renderCheckCollection({
      kind: "priorities",
      defaults: ROLE_CONFIG[activeRole].defaultPriorities,
      listEl: priorityListEl,
      countEl: priorityCountEl,
      emptyEl: priorityEmptyEl,
      advanceOnComplete: true,
    });
  }

  function renderTodos() {
    renderCheckCollection({
      kind: "todos",
      defaults: ROLE_CONFIG[activeRole].defaultTodos,
      listEl: todoListEl,
      countEl: todoCountEl,
      emptyEl: todoEmptyEl,
      advanceOnComplete: true,
    });
  }

  function renderGoals() {
    renderCheckCollection({
      kind: "goals",
      defaults: ROLE_CONFIG[activeRole].defaultGoals,
      listEl: goalsListEl,
      countEl: goalsCountEl,
      emptyEl: goalsEmptyEl,
      onEdit: true,
      advanceOnComplete: false,
    });
  }

  function renderAllLists() {
    renderPriorities();
    renderTodos();
    renderGoals();
  }

  /* =========================================================
     Right Column — Calendar with Festive Hanging Month Banner
     ========================================================= */
  function formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getSeasonForMonth(monthIndex) {
    if (monthIndex === 11 || monthIndex <= 1) return "winter";
    if (monthIndex >= 2 && monthIndex <= 4) return "spring";
    if (monthIndex >= 5 && monthIndex <= 7) return "summer";
    return "autumn";
  }

  function renderCalendar() {
    const viewDate = new Date(calendarYear, calendarMonth, 1);
    const monthName = viewDate
      .toLocaleString("en-US", { month: "long" })
      .toUpperCase();

    if (festiveBannerEl) {
      festiveBannerEl.dataset.season = getSeasonForMonth(calendarMonth);
    }

    if (calMonthBannerEl) {
      calMonthBannerEl.innerHTML = "";
      calMonthBannerEl.setAttribute("aria-label", `${monthName} ${calendarYear}`);
      Array.from(monthName).forEach((ch) => {
        const tag = document.createElement("span");
        tag.className = "ornament-char";
        tag.textContent = ch;
        calMonthBannerEl.appendChild(tag);
      });
    }

    if (calYearLabelEl) {
      calYearLabelEl.textContent = String(calendarYear);
    }

    calDaysGridEl.innerHTML = "";
    const firstWeekday = viewDate.getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const todayKey = formatDateKey(today);

    for (let blank = 0; blank < firstWeekday; blank += 1) {
      const emptyBtn = document.createElement("span");
      emptyBtn.className = "cal-day is-empty";
      calDaysGridEl.appendChild(emptyBtn);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const cellDate = new Date(calendarYear, calendarMonth, day);
      const cellKey = formatDateKey(cellDate);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(day);

      if (cellKey === todayKey) {
        btn.classList.add("is-today");
      }
      if (cellKey === selectedDayKey) {
        btn.classList.add("is-selected");
      }

      btn.addEventListener("click", () => {
        selectedDayKey = cellKey;
        renderCalendar();
      });

      calDaysGridEl.appendChild(btn);
    }
  }

  /* =========================================================
     Right Column — Motivational Quotes
     ========================================================= */
  function renderQuote() {
    const safeIdx = ((quoteIndex % MOTIVATIONAL_QUOTES.length) + MOTIVATIONAL_QUOTES.length) % MOTIVATIONAL_QUOTES.length;
    motivationQuoteEl.textContent = `"${MOTIVATIONAL_QUOTES[safeIdx]}"`;
  }

  function advanceQuote() {
    quoteIndex = (quoteIndex + 1) % MOTIVATIONAL_QUOTES.length;
    localStorage.setItem(QUOTE_INDEX_KEY, String(quoteIndex));
    renderQuote();
  }

  /* =========================================================
     Event Wiring & Initialization
     ========================================================= */
  roleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const role = btn.dataset.role;
      if (!ROLE_CONFIG[role]) return;
      localStorage.setItem(ROLE_STORAGE_KEY, role);
      transitionToDashboard(role, false);
    });
  });

  changeRoleBtn.addEventListener("click", transitionToLanding);

  priorityForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = priorityInput.value.trim();
    if (!text) return;
    const items = loadList("priorities", ROLE_CONFIG[activeRole].defaultPriorities);
    items.unshift({ id: `p-${Date.now()}`, text, completed: false });
    saveList("priorities", items);
    priorityInput.value = "";
    renderPriorities();
  });

  todoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (!text) return;
    const items = loadList("todos", ROLE_CONFIG[activeRole].defaultTodos);
    items.unshift({ id: `t-${Date.now()}`, text, completed: false });
    saveList("todos", items);
    todoInput.value = "";
    renderTodos();
  });

  goalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = goalInput.value.trim();
    if (!text) return;
    const items = loadList("goals", ROLE_CONFIG[activeRole].defaultGoals);
    items.unshift({ id: `g-${Date.now()}`, text, completed: false });
    saveList("goals", items);
    goalInput.value = "";
    renderGoals();
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setPreset(btn.dataset.preset));
  });

  if (startBreakBtn) {
    startBreakBtn.addEventListener("click", startBreakSession);
  }

  timerStartBtn.addEventListener("click", startTimer);
  timerPauseBtn.addEventListener("click", pauseTimer);
  timerResetBtn.addEventListener("click", resetTimer);

  previewFinishBtn.addEventListener("click", () => {
    pauseTimer();
    triggerGiftCelebration();
    updateBreakButtonVisibility(true);
  });

  resetJourneyBtn.addEventListener("click", resetTimer);

  calPrevBtn.addEventListener("click", () => {
    calendarMonth -= 1;
    if (calendarMonth < 0) {
      calendarMonth = 11;
      calendarYear -= 1;
    }
    renderCalendar();
  });

  calNextBtn.addEventListener("click", () => {
    calendarMonth += 1;
    if (calendarMonth > 11) {
      calendarMonth = 0;
      calendarYear += 1;
    }
    renderCalendar();
  });

  nextQuoteBtn.addEventListener("click", advanceQuote);

  window.addEventListener("resize", () => {
    if (!dashboardView.hidden) {
      updateJourneyPosition();
    }
  });

  /* =========================================================
     Sparkling Glitter Cursor Trail (Scoped to Game Lane Only)
     ========================================================= */
  function initGlitterTrail() {
    const canvas = document.getElementById("glitter-canvas");
    if (!canvas || !journeyLane) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const MAX_SPARKLES = 48;
    const COLORS = ["#FFFFFF", "#E0F2FE", "#BAE6FD", "#93C5FD"];
    const particles = [];
    let rafId = null;
    let lastSpawnX = -999;
    let lastSpawnY = -999;
    let lastFrameTime = performance.now();
    let logicalWidth = 0;
    let logicalHeight = 0;

    function resizeCanvas() {
      const width = journeyLane.clientWidth;
      const height = journeyLane.clientHeight;
      if (width <= 0 || height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalWidth = width;
      logicalHeight = height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFourPointStar(x, y, radius, alpha, color, rotation) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.shadowColor = "#BAE6FD";
      ctx.shadowBlur = radius * 2.2;

      const inner = radius * 0.26;
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.lineTo(inner, -inner);
      ctx.lineTo(radius, 0);
      ctx.lineTo(inner, inner);
      ctx.lineTo(0, radius);
      ctx.lineTo(-inner, inner);
      ctx.lineTo(-radius, 0);
      ctx.lineTo(-inner, -inner);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawGlowDot(x, y, radius, alpha, color) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.shadowColor = "#93C5FD";
      ctx.shadowBlur = radius * 3.5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function spawnSparkle(x, y) {
      if (particles.length >= MAX_SPARKLES) {
        particles.shift();
      }
      const isStar = Math.random() < 0.45;
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.55,
        vy: 0.15 + Math.random() * 0.45,
        size: isStar ? 4 + Math.random() * 4.5 : 1.4 + Math.random() * 2.1,
        isStar,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.04,
        twinklePhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 520 + Math.random() * 340,
      });
    }

    function renderFrame(now) {
      const dt = Math.min(now - lastFrameTime, 48);
      lastFrameTime = now;

      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        const progress = p.life / p.maxLife;
        const fade = (1 - progress) * (1 - progress * 0.4);
        const twinkle = 0.65 + 0.35 * Math.sin(p.twinklePhase + p.life * 0.018);
        const alpha = Math.max(0, Math.min(1, fade * twinkle));

        p.x += p.vx * (dt * 0.06);
        p.y += p.vy * (dt * 0.06);
        p.rotation += p.rotSpeed * (dt * 0.06);

        if (p.isStar) {
          drawFourPointStar(p.x, p.y, p.size * (0.65 + 0.35 * twinkle), alpha, p.color, p.rotation);
        } else {
          drawGlowDot(p.x, p.y, p.size, alpha, p.color);
        }
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    }

    function startLoop() {
      if (rafId === null) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    journeyLane.addEventListener("pointermove", (e) => {
      if (logicalWidth === 0 || logicalHeight === 0) {
        resizeCanvas();
      }
      const rect = journeyLane.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const dx = x - lastSpawnX;
      const dy = y - lastSpawnY;
      if (dx * dx + dy * dy < 36) return;

      lastSpawnX = x;
      lastSpawnY = y;
      spawnSparkle(x, y);
      if (Math.random() < 0.55) {
        spawnSparkle(x, y);
      }
      startLoop();
    }, { passive: true });

    journeyLane.addEventListener("pointerleave", () => {
      lastSpawnX = -999;
      lastSpawnY = -999;
    });

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(resizeCanvas);
      observer.observe(journeyLane);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }
    resizeCanvas();
  }

  // Init
  buildClockDial();
  initGlitterTrail();
  const savedRole = localStorage.getItem(ROLE_STORAGE_KEY);
  if (savedRole && ROLE_CONFIG[savedRole]) {
    transitionToDashboard(savedRole, true);
  } else {
    startShowcase();
  }
})();
