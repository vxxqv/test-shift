(function makeJournal(scope) {
  const prefix = "test-shift:v1:";

  function validDay(day) {
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const date = new Date(day + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
  }

  function offsetDay(day, offset) {
    const date = new Date(day + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function validScore(score, max) {
    return score && Number.isInteger(score.caught) && score.caught >= 0 && score.caught <= max
      && Number.isInteger(score.tests) && score.tests >= 1 && score.tests <= 3;
  }

  function read(getStorage, key, max) {
    try {
      const saved = JSON.parse(getStorage().getItem(prefix + key));
      if (validScore(saved, max)) {
        const first = validScore(saved.first, max)
          ? { caught: saved.first.caught, tests: saved.first.tests } : null;
        return {
          caught: saved.caught, tests: saved.tests, first,
          solvedOnDate: saved.solvedOnDate === true && saved.caught === max,
        };
      }
    } catch {
      // The game remains playable without storage.
    }
    return null;
  }

  function save(getStorage, key, score, max, onDate) {
    const previous = read(getStorage, key, max);
    const best = !previous || score.caught > previous.caught
      || (score.caught === previous.caught && score.tests < previous.tests) ? score : previous;
    const result = {
      caught: best.caught,
      tests: best.tests,
      first: previous?.first ?? (onDate ? score : null),
      solvedOnDate: previous?.solvedOnDate === true || (onDate && score.caught === max),
    };
    try {
      getStorage().setItem(prefix + key, JSON.stringify(result));
    } catch {
      // The caller can still show the current result.
    }
    return result;
  }

  function streak(today, getDaily) {
    let day = getDaily(today)?.solvedOnDate ? today : offsetDay(today, -1);
    let count = 0;
    while (getDaily(day)?.solvedOnDate) {
      count++;
      day = offsetDay(day, -1);
    }
    return count;
  }

  const api = { validDay, offsetDay, read, save, streak };
  if (typeof module === "object" && module.exports) module.exports = api;
  else scope.TestShiftJournal = api;
})(typeof window === "object" ? window : undefined);
