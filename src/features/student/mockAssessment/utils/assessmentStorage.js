
const STORAGE_KEY =
  "carebridge-mock-assessment-v1";

export function loadAssessmentStore() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    if (
      saved &&
      Array.isArray(saved.history)
    ) {
      return saved;
    }
  } catch {
    // Return a fresh store when unavailable.
  }

  return {
    session: null,
    history: [],
  };
}

export function saveAssessmentStore(store) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(store)
  );
}
