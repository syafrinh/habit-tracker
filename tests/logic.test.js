const test = require('node:test');
const assert = require('node:assert/strict');
const {
  dayKey,
  parseDayKey,
  isScheduled,
  currentStreak,
  bestStreak,
  lastNDays,
  completionRate,
  monthMatrix
} = require('../logic.js');

test('dayKey formats local date without UTC shift', () => {
  // 2026-12-04 00:30 local time must stay 2026-12-04
  const d = new Date(2026, 11, 4, 0, 30, 0);
  assert.equal(dayKey(d), '2026-12-04');
});

test('parseDayKey returns local Date at noon', () => {
  const d = parseDayKey('2026-12-04');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 4);
  assert.equal(d.getHours(), 12);
});

test('isScheduled checks getDay() against habit.days', () => {
  const habit = { days: [1, 3, 5] }; // Sen, Rab, Jum
  assert.equal(isScheduled(habit, parseDayKey('2026-12-04')), true); // Friday (5)
  assert.equal(isScheduled(habit, parseDayKey('2026-12-05')), false); // Saturday (6)
});

test('currentStreak skips unscheduled days and tolerates today not done yet', () => {
  // Habit scheduled Mon(1), Wed(3), Fri(5), created 2026-11-23 (Mon)
  const habit = {
    days: [1, 3, 5],
    created_at: new Date(2026, 10, 23, 8, 0, 0).toISOString()
  };
  const today = parseDayKey('2026-12-04'); // Friday
  // Done: Mon Nov 30, Wed Dec 2. Today (Fri Dec 4) not done yet.
  const doneSet = new Set(['2026-11-30', '2026-12-02']);
  assert.equal(currentStreak(habit, doneSet, today), 2);

  // If today IS done, streak becomes 3
  doneSet.add('2026-12-04');
  assert.equal(currentStreak(habit, doneSet, today), 3);
});

test('currentStreak breaks on missed scheduled day', () => {
  const habit = {
    days: [0, 1, 2, 3, 4, 5, 6],
    created_at: new Date(2026, 11, 1, 8, 0, 0).toISOString()
  };
  const today = parseDayKey('2026-12-04');
  // Dec 1 done, Dec 2 missed, Dec 3 done, Dec 4 done
  const doneSet = new Set(['2026-12-01', '2026-12-03', '2026-12-04']);
  assert.equal(currentStreak(habit, doneSet, today), 2);
});

test('bestStreak finds longest consecutive scheduled run from created_at', () => {
  const habit = {
    days: [1, 3, 5],
    created_at: new Date(2026, 10, 23, 8, 0, 0).toISOString()
  };
  const today = parseDayKey('2026-12-04');
  // Run 1: Nov 23 (Mon), Nov 25 (Wed), Nov 27 (Fri) = 3
  // Gap: Nov 30 (Mon) missed
  // Run 2: Dec 2 (Wed), Dec 4 (Fri) = 2
  const doneSet = new Set(['2026-11-23', '2026-11-25', '2026-11-27', '2026-12-02', '2026-12-04']);
  assert.equal(bestStreak(habit, doneSet, today), 3);
});

test('lastNDays returns n dates oldest first', () => {
  const today = parseDayKey('2026-12-04');
  const days = lastNDays(7, today);
  assert.equal(days.length, 7);
  assert.equal(dayKey(days[0]), '2026-11-28');
  assert.equal(dayKey(days[6]), '2026-12-04');
});

test('completionRate respects created_at and returns 0 when nothing scheduled', () => {
  const habit = {
    days: [1, 3, 5],
    created_at: new Date(2026, 10, 30, 8, 0, 0).toISOString() // Mon Nov 30
  };
  const today = parseDayKey('2026-12-04'); // Fri Dec 4 -> scheduled days: Nov 30, Dec 2, Dec 4 (3 days)
  const doneSet = new Set(['2026-11-30', '2026-12-04']);
  assert.equal(completionRate(habit, doneSet, today, 30), 2 / 3);

  const emptyHabit = { days: [], created_at: new Date(2026, 11, 1, 8, 0, 0).toISOString() };
  assert.equal(completionRate(emptyHabit, new Set(), today, 30), 0);
});

test('monthMatrix builds Monday-first weeks with null padding', () => {
  // Dec 2026: Dec 1 is Tuesday (offset 1 from Monday), 31 days
  const weeks = monthMatrix(2026, 11);
  assert.equal(weeks.length, 5);
  for (const w of weeks) {
    assert.equal(w.length, 7);
  }
  assert.equal(weeks[0][0], null);
  assert.equal(dayKey(weeks[0][1]), '2026-12-01');
  assert.equal(dayKey(weeks[4][3]), '2026-12-31');
  assert.equal(weeks[4][4], null);
});
