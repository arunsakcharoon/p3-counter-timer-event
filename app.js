/* ================================================================
   Countdown Timer PWA — app.js
   Vanilla JS, no dependencies, no build tools
   ================================================================ */

'use strict';

/* ── ① Constants & Config ──────────────────────────────────────── */

const STORAGE_KEYS = {
  EVENTS:       'pct_events',
  ACTIVE_ID:    'pct_active_id',
  NOTIF_ASKED:  'pct_notif_asked'
};

/**
 * 8 color themes. Each sets CSS custom properties on :root.
 * accent-rgb must match accent in RGB for rgba() usage.
 */
const THEMES = {
  aurora: {
    name: 'Aurora',
    '--grad-a': '#0f0c29',
    '--grad-b': '#302b63',
    '--grad-c': '#24243e',
    '--accent': '#a855f7',
    '--accent-rgb': '168, 85, 247',
    '--card-bg-top': 'rgba(30, 28, 60, 0.92)',
    '--card-bg-bot': 'rgba(20, 18, 45, 0.96)',
    dot: '#a855f7'
  },
  sunset: {
    name: 'Sunset',
    '--grad-a': '#c0392b',
    '--grad-b': '#8e44ad',
    '--grad-c': '#e74c3c',
    '--accent': '#f5576c',
    '--accent-rgb': '245, 87, 108',
    '--card-bg-top': 'rgba(50, 20, 30, 0.92)',
    '--card-bg-bot': 'rgba(35, 12, 20, 0.96)',
    dot: '#f5576c'
  },
  ocean: {
    name: 'Ocean',
    '--grad-a': '#0052d4',
    '--grad-b': '#1a237e',
    '--grad-c': '#006994',
    '--accent': '#4fc3f7',
    '--accent-rgb': '79, 195, 247',
    '--card-bg-top': 'rgba(0, 20, 60, 0.92)',
    '--card-bg-bot': 'rgba(0, 12, 40, 0.96)',
    dot: '#4fc3f7'
  },
  forest: {
    name: 'Forest',
    '--grad-a': '#134e5e',
    '--grad-b': '#1b5e20',
    '--grad-c': '#2d6a4f',
    '--accent': '#66bb6a',
    '--accent-rgb': '102, 187, 106',
    '--card-bg-top': 'rgba(10, 30, 20, 0.92)',
    '--card-bg-bot': 'rgba(5, 20, 12, 0.96)',
    dot: '#66bb6a'
  },
  midnight: {
    name: 'Midnight',
    '--grad-a': '#0f2027',
    '--grad-b': '#203a43',
    '--grad-c': '#2c5364',
    '--accent': '#38bdf8',
    '--accent-rgb': '56, 189, 248',
    '--card-bg-top': 'rgba(10, 25, 35, 0.92)',
    '--card-bg-bot': 'rgba(5, 15, 22, 0.96)',
    dot: '#38bdf8'
  },
  fire: {
    name: 'Fire',
    '--grad-a': '#7f1d1d',
    '--grad-b': '#991b1b',
    '--grad-c': '#b45309',
    '--accent': '#fb923c',
    '--accent-rgb': '251, 146, 60',
    '--card-bg-top': 'rgba(40, 15, 5, 0.92)',
    '--card-bg-bot': 'rgba(25, 8, 2, 0.96)',
    dot: '#fb923c'
  },
  rose: {
    name: 'Rose',
    '--grad-a': '#4a044e',
    '--grad-b': '#831843',
    '--grad-c': '#9d174d',
    '--accent': '#f472b6',
    '--accent-rgb': '244, 114, 182',
    '--card-bg-top': 'rgba(40, 5, 25, 0.92)',
    '--card-bg-bot': 'rgba(25, 2, 15, 0.96)',
    dot: '#f472b6'
  },
  slate: {
    name: 'Slate',
    '--grad-a': '#0f172a',
    '--grad-b': '#1e293b',
    '--grad-c': '#334155',
    '--accent': '#94a3b8',
    '--accent-rgb': '148, 163, 184',
    '--card-bg-top': 'rgba(15, 23, 42, 0.95)',
    '--card-bg-bot': 'rgba(8, 13, 25, 0.98)',
    dot: '#94a3b8'
  }
};

/* ── ② FlipClockDigit class ────────────────────────────────────── */

class FlipClockDigit {
  constructor(containerEl) {
    this.el           = containerEl;
    this.currentValue = -1;    // -1 = uninitialized, forces first render
    this.isAnimating  = false;
    this._queryFaces();
  }

  _queryFaces() {
    this.upperFront  = this.el.querySelector('.upper-card  .card-face');
    this.lowerFront  = this.el.querySelector('.lower-card  .card-face');
    this.flipTopFace  = this.el.querySelector('.flip-card--top  .card-face');
    this.flipBotFace  = this.el.querySelector('.flip-card--bottom .card-face');
    this.flipTop      = this.el.querySelector('.flip-card--top');
    this.flipBot      = this.el.querySelector('.flip-card--bottom');
  }

  /**
   * Update the digit display. If the value hasn't changed, does nothing.
   * First call snaps without animation. Subsequent calls animate.
   */
  update(newValue) {
    if (newValue === this.currentValue) return;

    const prev = this.currentValue < 0 ? newValue : this.currentValue;
    const next  = newValue;

    if (this.currentValue < 0) {
      // First render: snap into place
      this._snapTo(next);
      return;
    }

    if (this.isAnimating) {
      // Mid-animation: just snap to avoid visual glitches on tab refocus
      this._snapTo(next);
      return;
    }

    this.isAnimating = true;

    // 1. Static cards show the CURRENT (prev) digit
    this.upperFront.textContent = prev;
    this.lowerFront.textContent = prev;

    // 2. Flip-top shows CURRENT on front (visible before fold)
    this.flipTopFace.textContent = prev;

    // 3. Flip-bottom shows NEXT digit (will be revealed)
    this.flipBotFace.textContent = next;

    // 4. Animate flip-top: current digit folds down (0 → -90°)
    this._resetAnim(this.flipTop);
    this.flipTop.classList.add('animating');

    const dur = parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue('--flip-duration')) || 280;

    // 5. After flip-top finishes, update lower static card and start flip-bottom
    setTimeout(() => {
      // Update lower static card to NEXT digit
      this.lowerFront.textContent = next;

      // Animate flip-bottom: next digit unfolds from behind (90° → 0°)
      this._resetAnim(this.flipBot);
      this.flipBot.classList.add('animating');

      // 6. After flip-bottom finishes, clean up
      setTimeout(() => {
        this.upperFront.textContent = next;
        this.flipTop.classList.remove('animating');
        this.flipBot.classList.remove('animating');
        // Force reflow so CSS resets animation state before next trigger
        void this.flipTop.offsetWidth;
        void this.flipBot.offsetWidth;
        this.currentValue = next;
        this.isAnimating  = false;
      }, dur + 10);

    }, dur);

    // Track immediately to prevent re-triggering in same interval
    this.currentValue = next;
  }

  /** Snap to a value with no animation */
  _snapTo(value) {
    this.upperFront.textContent  = value;
    this.lowerFront.textContent  = value;
    this.flipTopFace.textContent = value;
    this.flipBotFace.textContent = value;
    this.currentValue            = value;
    this.isAnimating             = false;
  }

  /** Remove animating class and force reflow to reset CSS animation */
  _resetAnim(el) {
    el.classList.remove('animating');
    void el.offsetWidth; // flush
  }
}

/* ── ③ FlipClock class ─────────────────────────────────────────── */

class FlipClock {
  constructor() {
    this.groups = {}; // 'days'|'hours'|'minutes'|'seconds' → FlipClockDigit[]
  }

  /** Build DOM and initialize digit instances */
  init() {
    this._initGroup('days',    document.getElementById('digits-days'),    3);
    this._initGroup('hours',   document.getElementById('digits-hours'),   2);
    this._initGroup('minutes', document.getElementById('digits-minutes'), 2);
    this._initGroup('seconds', document.getElementById('digits-seconds'), 2);
  }

  _initGroup(name, containerEl, digitCount) {
    this.groups[name] = [];
    for (let i = 0; i < digitCount; i++) {
      const slot = document.createElement('div');
      slot.className = 'flip-digit';
      slot.innerHTML = this._digitTemplate();
      containerEl.appendChild(slot);
      this.groups[name].push(new FlipClockDigit(slot));
    }
  }

  /** HTML template for a single digit slot (4 cards) */
  _digitTemplate() {
    return `
      <div class="card upper-card"><div class="card-face">0</div></div>
      <div class="card lower-card"><div class="card-face">0</div></div>
      <div class="card flip-card flip-card--top"><div class="card-face">0</div></div>
      <div class="card flip-card flip-card--bottom"><div class="card-face">0</div></div>
    `;
  }

  /** Update all digit groups from a timeLeft object */
  update({ days, hours, minutes, seconds }) {
    this._updateGroup('days',    days,    3);
    this._updateGroup('hours',   hours,   2);
    this._updateGroup('minutes', minutes, 2);
    this._updateGroup('seconds', seconds, 2);
  }

  _updateGroup(name, value, minDigits) {
    const digits = String(Math.max(0, value))
      .padStart(minDigits, '0')
      .split('')
      .map(Number);
    digits.forEach((d, i) => {
      if (this.groups[name][i]) this.groups[name][i].update(d);
    });
  }

  /** Reset all digits to 0 (used on event switch) */
  reset() {
    for (const name of ['days', 'hours', 'minutes', 'seconds']) {
      if (this.groups[name]) {
        this.groups[name].forEach(d => d._snapTo(0));
      }
    }
  }
}

/* ── ④ EventManager ────────────────────────────────────────────── */

const EventManager = {
  events:   [],
  activeId: null,

  /** Load events and active ID from localStorage */
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.EVENTS);
      this.events = raw ? JSON.parse(raw) : [];
    } catch {
      this.events = [];
      localStorage.removeItem(STORAGE_KEYS.EVENTS);
    }
    this.activeId = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID) || null;
    // If saved activeId no longer exists, pick first
    if (this.activeId && !this.events.find(e => e.id === this.activeId)) {
      this.activeId = this.events[0]?.id || null;
    }
  },

  /** Persist events to localStorage */
  save() {
    try {
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
    } catch (err) {
      console.warn('localStorage save failed:', err);
    }
  },

  /** Create and add a new event */
  addEvent({ name, targetDate, colorTheme }) {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `evt_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const event = {
      id,
      name:       name.trim().slice(0, 60),
      targetDate, // datetime-local string: local timezone
      colorTheme: colorTheme || 'aurora',
      createdAt:  Date.now(),
      notified:   false
    };

    this.events.push(event);
    this.save();
    return event;
  },

  /** Update an existing event by id */
  updateEvent(id, { name, targetDate, colorTheme }) {
    const ev = this.events.find(e => e.id === id);
    if (!ev) return null;
    ev.name        = name.trim().slice(0, 60);
    ev.targetDate  = targetDate;
    ev.colorTheme  = colorTheme || ev.colorTheme;
    ev.notified    = false; // allow re-notification after edit
    this.save();
    return ev;
  },

  /** Remove an event by id; returns the new active event (or null) */
  deleteEvent(id) {
    this.events = this.events.filter(e => e.id !== id);
    if (this.activeId === id) {
      this.activeId = this.events[0]?.id || null;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, this.activeId || '');
    }
    this.save();
    return this.getActive();
  },

  setActive(id) {
    this.activeId = id;
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, id || '');
  },

  getActive() {
    return this.events.find(e => e.id === this.activeId) || null;
  },

  /**
   * Calculate time remaining until event.targetDate.
   * targetDate is a datetime-local string (no timezone suffix) — parsed as local time.
   * Returns { days, hours, minutes, seconds, expired, totalSeconds }
   */
  getTimeRemaining(event) {
    // Ensure a full datetime string for correct local-time parsing
    const dateStr = event.targetDate.length === 16
      ? event.targetDate + ':00'
      : event.targetDate;
    const target = new Date(dateStr).getTime();
    const now    = Date.now();
    const diff   = target - now;

    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true, totalSeconds: 0 };
    }

    const total = Math.floor(diff / 1000);
    return {
      days:         Math.floor(total / 86400),
      hours:        Math.floor((total % 86400) / 3600),
      minutes:      Math.floor((total % 3600) / 60),
      seconds:      total % 60,
      expired:      false,
      totalSeconds: total
    };
  },

  /** Format a targetDate string for display */
  formatDate(targetDate) {
    const dateStr = targetDate.length === 16
      ? targetDate + ':00'
      : targetDate;
    try {
      return new Date(dateStr).toLocaleString(undefined, {
        weekday: 'short', year: 'numeric', month: 'short',
        day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return targetDate;
    }
  }
};

/* ── ⑤ NotificationManager ─────────────────────────────────────── */

const NotificationManager = {
  permissionGranted: false,
  /** Track which event IDs have been notified this session */
  firedIds: new Set(),

  /** Show notification permission toast if not yet asked */
  maybeShowToast() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      this.permissionGranted = true;
      return;
    }
    if (Notification.permission === 'denied') return;
    // 'default' state — check if we've shown the toast before
    const asked = localStorage.getItem(STORAGE_KEYS.NOTIF_ASKED);
    if (!asked) {
      // Delay slightly so app feels settled before prompting
      setTimeout(() => {
        document.getElementById('notif-toast').classList.remove('hidden');
      }, 2000);
    }
  },

  /** Must be called from a user gesture (button click) */
  async requestPermission() {
    if (!('Notification' in window)) return;
    localStorage.setItem(STORAGE_KEYS.NOTIF_ASKED, 'true');
    document.getElementById('notif-toast').classList.add('hidden');

    if (Notification.permission === 'granted') {
      this.permissionGranted = true;
      return;
    }
    try {
      const result = await Notification.requestPermission();
      this.permissionGranted = (result === 'granted');
    } catch (err) {
      console.warn('Notification permission error:', err);
    }
  },

  /** Fire a notification when a countdown completes */
  fireNotification(event) {
    // Guard: don't double-fire in current session or across sessions
    if (this.firedIds.has(event.id)) return;
    if (event.notified) return;

    this.firedIds.add(event.id);
    event.notified = true;
    EventManager.save();

    // In-app expired overlay (always shown)
    const overlay = document.getElementById('expired-overlay');
    const nameEl  = document.getElementById('expired-event-name');
    if (nameEl)  nameEl.textContent = `"${event.name}"`;
    if (overlay) overlay.classList.remove('hidden');

    // OS notification (only if permission granted)
    if (this.permissionGranted && Notification.permission === 'granted') {
      try {
        new Notification(`⏱ "${event.name}" is here!`, {
          body:   'Your countdown has finished.',
          icon:   'icons/icon.svg',
          badge:  'icons/icon.svg',
          tag:    `pct-${event.id}`,   // deduplicates if fired multiple times
          silent: false
        });
      } catch (err) {
        console.warn('Notification failed:', err);
      }
    }
  }
};

/* ── ⑥ ThemeManager ────────────────────────────────────────────── */

const ThemeManager = {
  currentTheme: 'aurora',

  /** Apply theme immediately by setting CSS custom properties */
  applyTheme(themeKey) {
    const theme = THEMES[themeKey] || THEMES.aurora;
    this.currentTheme = themeKey;
    const root = document.documentElement;

    Object.entries(theme).forEach(([prop, val]) => {
      if (prop.startsWith('--')) root.style.setProperty(prop, val);
    });

    // Update meta theme-color
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) metaTheme.setAttribute('content', theme['--grad-a']);
  },

  /** Cross-fade to a new theme by transitioning the gradient background */
  crossfadeTo(themeKey) {
    if (themeKey === this.currentTheme) return;
    // CSS transition on background handles the smooth fade
    this.applyTheme(themeKey);
  }
};

/* ── ⑦ UI Manager ──────────────────────────────────────────────── */

const UI = {
  /** State for editing */
  editingId: null,
  selectedTheme: 'aurora',

  /** Render the event list in the sidebar */
  renderEventList() {
    const list    = document.getElementById('event-list');
    const empty   = document.getElementById('sidebar-empty');
    const { events, activeId } = EventManager;

    list.innerHTML = '';

    if (events.length === 0) {
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    events.forEach(ev => {
      const timeLeft  = EventManager.getTimeRemaining(ev);
      const isActive  = ev.id === activeId;
      const theme     = THEMES[ev.colorTheme] || THEMES.aurora;

      const li = document.createElement('li');
      li.className = `event-item${isActive ? ' active' : ''}`;
      li.dataset.id = ev.id;
      li.setAttribute('role', 'button');
      li.setAttribute('tabindex', '0');
      li.setAttribute('aria-label', `${ev.name}, ${timeLeft.expired ? 'expired' : EventManager.formatDate(ev.targetDate)}`);

      li.innerHTML = `
        <div class="event-item-dot" style="background:${theme.dot}; color:${theme.dot}"></div>
        <div class="event-item-info">
          <div class="event-item-name">${this._escHtml(ev.name)}</div>
          <div class="${timeLeft.expired ? 'event-item-expired' : 'event-item-date'}">
            ${timeLeft.expired ? 'Expired' : EventManager.formatDate(ev.targetDate)}
          </div>
        </div>
        <button class="btn-event-delete" data-id="${ev.id}" aria-label="Delete ${this._escHtml(ev.name)}" tabindex="0">✕</button>
      `;

      // Click to select
      li.addEventListener('click', e => {
        if (e.target.closest('.btn-event-delete')) return;
        this.selectEvent(ev.id);
        // Close sidebar on mobile
        this.closeSidebar();
      });

      // Keyboard select
      li.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('.btn-event-delete')) {
          e.preventDefault();
          this.selectEvent(ev.id);
          this.closeSidebar();
        }
      });

      list.appendChild(li);
    });

    // Delete button handlers (delegated but per-item)
    list.querySelectorAll('.btn-event-delete').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const ev = EventManager.events.find(x => x.id === id);
        if (ev && confirm(`Delete "${ev.name}"?`)) {
          EventManager.deleteEvent(id);
          this.renderEventList();
          this.renderActiveDisplay();
          clock.reset();
        }
      });

      btn.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          btn.click();
        }
      });
    });
  },

  /** Update the main countdown display area */
  renderActiveDisplay() {
    const active         = EventManager.getActive();
    const welcomeState   = document.getElementById('welcome-state');
    const countdownDisp  = document.getElementById('countdown-display');
    const expiredOverlay = document.getElementById('expired-overlay');

    if (!active) {
      welcomeState.hidden  = false;
      countdownDisp.hidden = true;
      expiredOverlay.classList.add('hidden');
      return;
    }

    welcomeState.hidden  = true;
    countdownDisp.hidden = false;

    document.getElementById('event-name').textContent       = active.name;
    document.getElementById('event-date-label').textContent = EventManager.formatDate(active.targetDate);

    const timeLeft = EventManager.getTimeRemaining(active);

    // Show expired overlay if this event is already done
    if (timeLeft.expired && !NotificationManager.firedIds.has(active.id)) {
      NotificationManager.fireNotification(active);
    } else if (!timeLeft.expired) {
      expiredOverlay.classList.add('hidden');
    }
  },

  /** Switch the active event */
  selectEvent(id) {
    const ev = EventManager.events.find(e => e.id === id);
    if (!ev) return;

    EventManager.setActive(id);
    ThemeManager.crossfadeTo(ev.colorTheme);

    // Reset clock digits so they snap to new values cleanly
    clock.reset();
    // Reset notified firedIds for this event (new selection)
    // so expired overlay re-shows if needed
    if (ev.notified && EventManager.getTimeRemaining(ev).expired) {
      NotificationManager.firedIds.add(ev.id);
    }

    this.renderEventList();
    this.renderActiveDisplay();

    // Immediately update clock
    const timeLeft = EventManager.getTimeRemaining(ev);
    if (!timeLeft.expired) clock.update(timeLeft);
  },

  /** Open the add/edit modal */
  openModal(eventToEdit = null) {
    this.editingId     = eventToEdit?.id || null;
    this.selectedTheme = eventToEdit?.colorTheme || 'aurora';

    const overlay  = document.getElementById('modal-overlay');
    const title    = document.getElementById('modal-title');
    const nameIn   = document.getElementById('input-name');
    const dateIn   = document.getElementById('input-date');

    title.textContent = eventToEdit ? 'Edit Event' : 'New Event';
    nameIn.value      = eventToEdit?.name       || '';
    dateIn.value      = eventToEdit?.targetDate || '';

    // Minimum date: now (no past events)
    // Note: we allow past dates so user can archive/keep expired events
    // dateIn.min = new Date().toISOString().slice(0,16);

    // Clear errors
    document.getElementById('error-name').textContent = '';
    document.getElementById('error-date').textContent = '';

    this.renderSwatches();
    overlay.classList.remove('hidden');
    setTimeout(() => nameIn.focus(), 50);
  },

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    this.editingId = null;
  },

  /** Render color theme swatches in modal */
  renderSwatches() {
    const container = document.getElementById('color-swatches');
    container.innerHTML = '';

    Object.entries(THEMES).forEach(([key, theme]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className  = `color-swatch${key === this.selectedTheme ? ' selected' : ''}`;
      btn.title      = theme.name;
      btn.setAttribute('aria-label', theme.name);
      btn.setAttribute('aria-pressed', key === this.selectedTheme ? 'true' : 'false');
      btn.style.background = `linear-gradient(135deg, ${theme['--grad-a']}, ${theme['--grad-b']})`;
      btn.dataset.theme = key;

      btn.addEventListener('click', () => {
        this.selectedTheme = key;
        container.querySelectorAll('.color-swatch').forEach(s => {
          s.classList.toggle('selected', s.dataset.theme === key);
          s.setAttribute('aria-pressed', s.dataset.theme === key ? 'true' : 'false');
        });
      });

      container.appendChild(btn);
    });
  },

  /** Handle event form submission */
  handleFormSubmit(e) {
    e.preventDefault();

    const nameVal = document.getElementById('input-name').value.trim();
    const dateVal = document.getElementById('input-date').value;
    let valid = true;

    if (!nameVal) {
      document.getElementById('error-name').textContent = 'Please enter an event name.';
      valid = false;
    } else {
      document.getElementById('error-name').textContent = '';
    }

    if (!dateVal) {
      document.getElementById('error-date').textContent = 'Please select a date and time.';
      valid = false;
    } else {
      document.getElementById('error-date').textContent = '';
    }

    if (!valid) return;

    let newEvent;
    if (this.editingId) {
      newEvent = EventManager.updateEvent(this.editingId, {
        name:        nameVal,
        targetDate:  dateVal,
        colorTheme:  this.selectedTheme
      });
    } else {
      newEvent = EventManager.addEvent({
        name:        nameVal,
        targetDate:  dateVal,
        colorTheme:  this.selectedTheme
      });
    }

    if (newEvent) {
      EventManager.setActive(newEvent.id);
      ThemeManager.crossfadeTo(newEvent.colorTheme);
      clock.reset();
    }

    this.closeModal();
    this.renderEventList();
    this.renderActiveDisplay();

    // Immediately tick the clock
    const active = EventManager.getActive();
    if (active) {
      const timeLeft = EventManager.getTimeRemaining(active);
      if (!timeLeft.expired) clock.update(timeLeft);
    }
  },

  /** Open sidebar (mobile) */
  openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').classList.add('visible');
    document.getElementById('btn-sidebar-toggle').setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  },

  /** Close sidebar (mobile) */
  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('visible');
    document.getElementById('btn-sidebar-toggle').setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  },

  _escHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
};

/* ── ⑧ Clock & Tick Loop ───────────────────────────────────────── */

const clock = new FlipClock();
let tickInterval = null;
let announceMinute = -1;

function tick() {
  const active = EventManager.getActive();
  if (!active) return;

  const timeLeft = EventManager.getTimeRemaining(active);

  if (timeLeft.expired) {
    clock.update({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    NotificationManager.fireNotification(active);
    return;
  }

  clock.update(timeLeft);

  // Accessible announcement every minute
  if (timeLeft.minutes !== announceMinute) {
    announceMinute = timeLeft.minutes;
    const announcer = document.getElementById('clock-announce');
    if (announcer) {
      announcer.textContent =
        `${timeLeft.days} days, ${timeLeft.hours} hours, ${timeLeft.minutes} minutes remaining`;
    }
  }
}

function startTick() {
  tick(); // immediate first render
  tickInterval = setInterval(tick, 1000);
}

/* ── ⑨ Service Worker Registration ─────────────────────────────── */

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    reg.addEventListener('updatefound', () => {
      // Optionally notify user of updates
      console.log('SW: update found');
    });
  } catch (err) {
    console.warn('SW registration failed:', err);
  }
}

/* ── ⑩ Event Listeners Binding ─────────────────────────────────── */

function bindEventListeners() {
  // Add event button (sidebar)
  document.getElementById('btn-add-event')
    .addEventListener('click', () => UI.openModal());

  // Add event button (welcome state)
  document.getElementById('btn-welcome-add')
    .addEventListener('click', () => UI.openModal());

  // Modal close
  document.getElementById('btn-modal-close')
    .addEventListener('click', () => UI.closeModal());

  document.getElementById('btn-cancel')
    .addEventListener('click', () => UI.closeModal());

  // Close modal on overlay click
  document.getElementById('modal-overlay')
    .addEventListener('click', e => {
      if (e.target === document.getElementById('modal-overlay')) UI.closeModal();
    });

  // Close modal on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!document.getElementById('modal-overlay').classList.contains('hidden')) {
        UI.closeModal();
      }
    }
  });

  // Form submit
  document.getElementById('event-form')
    .addEventListener('submit', e => UI.handleFormSubmit(e));

  // Mobile sidebar toggle
  document.getElementById('btn-sidebar-toggle')
    .addEventListener('click', () => UI.openSidebar());

  document.getElementById('btn-close-sidebar')
    .addEventListener('click', () => UI.closeSidebar());

  document.getElementById('sidebar-overlay')
    .addEventListener('click', () => UI.closeSidebar());

  // Notification toast
  document.getElementById('btn-enable-notif')
    .addEventListener('click', () => NotificationManager.requestPermission());

  document.getElementById('btn-dismiss-toast')
    .addEventListener('click', () => {
      document.getElementById('notif-toast').classList.add('hidden');
      localStorage.setItem(STORAGE_KEYS.NOTIF_ASKED, 'true');
    });

  // Expired overlay dismiss
  document.getElementById('btn-expired-dismiss')
    .addEventListener('click', () => {
      document.getElementById('expired-overlay').classList.add('hidden');
    });

  // Handle URL shortcut: ?action=add opens modal on load
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('action') === 'add') {
    setTimeout(() => UI.openModal(), 300);
  }
}

/* ── ⑪ App Initialization ───────────────────────────────────────── */

(async function init() {
  // Register SW (non-blocking)
  registerServiceWorker();

  // Load persisted data
  EventManager.load();

  // Build flip clock DOM
  clock.init();

  // Apply theme for active event
  const active = EventManager.getActive();
  if (active) {
    ThemeManager.applyTheme(active.colorTheme);
  } else {
    ThemeManager.applyTheme('aurora');
  }

  // Render UI
  UI.renderEventList();
  UI.renderActiveDisplay();

  // Bind all interactions
  bindEventListeners();

  // Show notification toast if appropriate
  NotificationManager.maybeShowToast();

  // Start the countdown tick
  startTick();
})();
