
const STORAGE_KEY =
  "carebridge-competencies-v1";

function emptyStore() {
  return {
    answers: {},
    activeUnit: 0,
    history: [],
  };
}

export function loadCompetencyStore() {
  try {
    const raw = localStorage.getItem(
      STORAGE_KEY
    );

    if (!raw) return emptyStore();

    const data = JSON.parse(raw);

    return {
      answers:
        data.answers &&
        typeof data.answers === "object"
          ? data.answers
          : {},

      activeUnit:
        Number.isInteger(data.activeUnit)
          ? Math.max(
              0,
              Math.min(4, data.activeUnit)
            )
          : 0,

      history:
        Array.isArray(data.history)
          ? data.history
          : [],
    };
  } catch {
    return emptyStore();
  }
}

export function saveCompetencyStore(data) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );
}

export function createAttempt(
  answers,
  progress
) {
  return {
    id: globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`,

    createdAt: new Date().toISOString(),

    frameworkVersion:
      "HHCCGE220-122020 ver. 1.00",

    answers: { ...answers },

    progress: { ...progress },
  };
}
