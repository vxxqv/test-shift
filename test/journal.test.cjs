const assert = require("node:assert/strict");
const test = require("node:test");
const { validDay, offsetDay, read, save, streak } = require("../site/journal.js");

function memoryStorage() {
  const items = new Map();
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, item) => items.set(key, item),
  };
}

test("the archive validates a real date and stays consistent across years", () => {
  assert.equal(validDay("2024-02-29"), true);
  for (const day of [null, "2023-02-29", "2026-11-31", "2026-2-09", "2026-12-01T00:00:00Z"]) {
    assert.equal(validDay(day), false);
  }
  assert.equal(offsetDay("2027-01-01", -1), "2026-12-31");
});

test("old records remain readable while daily records distinguish first and best", () => {
  const storage = memoryStorage();
  const key = "2026-11-29:invoice";
  storage.setItem("test-shift:v1:" + key, JSON.stringify({ caught: 3, tests: 3 }));
  const from = () => storage;
  assert.deepEqual(read(from, key, 5), { caught: 3, tests: 3, first: null, solvedOnDate: false });
  save(from, key, { caught: 2, tests: 2 }, 5, true);
  save(from, key, { caught: 5, tests: 3 }, 5, true);
  save(from, key, { caught: 5, tests: 2 }, 5, true);
  save(from, key, { caught: 4, tests: 1 }, 5, true);
  assert.deepEqual(read(from, key, 5), {
    caught: 5, tests: 2, first: { caught: 2, tests: 2 }, solvedOnDate: true,
  });
});

test("replaying a missed date saves progress without filling an old streak gap", () => {
  const storage = memoryStorage();
  const from = () => storage;
  const score = { caught: 5, tests: 3 };
  save(from, "2026-11-27", score, 5, true);
  save(from, "2026-11-28", score, 5, false);
  save(from, "2026-11-29", score, 5, true);
  const getDaily = day => read(from, day, 5);
  assert.equal(getDaily("2026-11-28").caught, 5);
  assert.equal(getDaily("2026-11-28").first, null);
  assert.equal(streak("2026-11-29", getDaily), 1);
  assert.equal(streak("2026-11-30", getDaily), 1);
  assert.equal(streak("2026-12-01", getDaily), 0);
});

test("malformed and disabled storage cannot prevent playing", () => {
  const storage = memoryStorage();
  storage.setItem("test-shift:v1:practice:invoice", "not JSON");
  assert.equal(read(() => storage, "practice:invoice", 5), null);
  const blocked = () => { throw new Error("Storage blocked"); };
  assert.equal(read(blocked, "practice:invoice", 5), null);
  assert.deepEqual(save(blocked, "practice:invoice", { caught: 3, tests: 2 }, 5, false), {
    caught: 3, tests: 2, first: null, solvedOnDate: false,
  });
});
