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

  const api = {
    dayKey,
    parseDayKey,
    isScheduled,
    currentStreak,
    bestStreak,
    lastNDays,
    completionRate,
    monthMatrix
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (globalScope) {
    globalScope.HabitLogic = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
