(function (globalScope) {
  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function dayKey(date) {
    const d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDayKey(key) {
    const parts = String(key).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }

  function addDays(date, delta) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta, 12, 0, 0, 0);
    return d;
  }

  function isScheduled(habit, date) {
    if (!habit || !Array.isArray(habit.days)) return false;
    return habit.days.includes(date.getDay());
  }

  function createdBoundary(habit, fallbackDate) {
    if (habit && habit.created_at) {
      return parseDayKey(dayKey(new Date(habit.created_at)));
    }
    return parseDayKey(dayKey(fallbackDate));
  }

  function currentStreak(habit, doneSet, today) {
    if (!habit || !Array.isArray(habit.days) || habit.days.length === 0) return 0;
    const set = doneSet || new Set();
    let cursor = parseDayKey(dayKey(today || new Date()));
    const start = createdBoundary(habit, cursor);
    if (cursor < start) return 0;

    if (isScheduled(habit, cursor) && !set.has(dayKey(cursor))) {
      cursor = addDays(cursor, -1);
    }

    let streak = 0;
    while (cursor >= start) {
      if (isScheduled(habit, cursor)) {
        if (set.has(dayKey(cursor))) {
          streak++;
        } else {
          break;
        }
      }
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function bestStreak(habit, doneSet, today) {
    if (!habit || !Array.isArray(habit.days) || habit.days.length === 0) return 0;
    const set = doneSet || new Set();
    const end = parseDayKey(dayKey(today || new Date()));
    const start = createdBoundary(habit, end);
    if (end < start) return 0;

    let run = 0;
    let best = 0;
    for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) {
      if (isScheduled(habit, cursor)) {
        if (set.has(dayKey(cursor))) {
          run++;
          if (run > best) best = run;
        } else {
          run = 0;
        }
      }
    }
    return best;
  }

  function lastNDays(n, today) {
    const end = parseDayKey(dayKey(today || new Date()));
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      out.push(addDays(end, -i));
    }
    return out;
  }

  function completionRate(habit, doneSet, today, n = 30) {
    if (!habit || !Array.isArray(habit.days) || habit.days.length === 0) return 0;
    const set = doneSet || new Set();
    const end = parseDayKey(dayKey(today || new Date()));
    const windowStart = addDays(end, -(n - 1));
    const created = createdBoundary(habit, end);
    const start = created > windowStart ? created : windowStart;
    if (end < start) return 0;

    let scheduled = 0;
    let done = 0;
    for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) {
      if (isScheduled(habit, cursor)) {
        scheduled++;
        if (set.has(dayKey(cursor))) done++;
      }
    }
    return scheduled === 0 ? 0 : done / scheduled;
  }

  function monthMatrix(year, month) {
    const first = new Date(year, month, 1, 12, 0, 0, 0);
    const totalDays = new Date(year, month + 1, 0, 12, 0, 0, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const weeks = [];
    let week = new Array(startOffset).fill(null);

    for (let day = 1; day <= totalDays; day++) {
      week.push(new Date(year, month, day, 12, 0, 0, 0));
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    }
    if (week.length > 0) {
      while (week.length < 7) week.push(null);
      weeks.push(week);
    }
    return weeks;
  }

  function contrastTextColor(hexColor) {
    if (typeof hexColor !== 'string') return '#ffffff';
    let hex = hexColor.trim();
    if (!hex.startsWith('#')) return '#ffffff';
    hex = hex.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return '#ffffff';
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const lin = (s) => (s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4));
    const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    return L > 0.4 ? '#0f172a' : '#ffffff';
  }

  function serializeSnapshot(habits, doneMap) {
    const checkins = {};
    if (doneMap && typeof doneMap.forEach === 'function') {
      doneMap.forEach((set, habitId) => {
        if (set && typeof set[Symbol.iterator] === 'function') {
          checkins[habitId] = Array.from(set).sort();
        }
      });
    }
    return JSON.stringify({
      v: 1,
      habits: Array.isArray(habits) ? habits : [],
      checkins
    });
  }

  function deserializeSnapshot(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    try {
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object' || obj.v !== 1 || !Array.isArray(obj.habits)) {
        return null;
      }
      const doneMap = new Map();
      if (obj.checkins && typeof obj.checkins === 'object') {
        for (const key of Object.keys(obj.checkins)) {
          const val = obj.checkins[key];
          if (Array.isArray(val)) {
            doneMap.set(key, new Set(val));
          }
        }
      }
      return { habits: obj.habits, doneMap };
    } catch (_err) {
      return null;
    }
  }

  function buildBackupPayload(habits, doneMap, exportedAt) {
    const checkins = [];
    if (doneMap && typeof doneMap.forEach === 'function') {
      doneMap.forEach((set, habitId) => {
        if (set && typeof set[Symbol.iterator] === 'function') {
          for (const day of set) {
            checkins.push({ habit_id: habitId, day });
          }
        }
      });
    }
    checkins.sort((a, b) => {
      if (a.habit_id < b.habit_id) return -1;
      if (a.habit_id > b.habit_id) return 1;
      if (a.day < b.day) return -1;
      if (a.day > b.day) return 1;
      return 0;
    });
    return {
      version: 1,
      exported_at: exportedAt || new Date().toISOString(),
      habits: Array.isArray(habits) ? habits : [],
      checkins
    };
  }

  const api = {
    dayKey,
    parseDayKey,
    isScheduled,
    currentStreak,
    bestStreak,
    lastNDays,
    completionRate,
    monthMatrix,
    contrastTextColor,
    serializeSnapshot,
    deserializeSnapshot,
    buildBackupPayload
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (globalScope) {
    globalScope.HabitLogic = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
