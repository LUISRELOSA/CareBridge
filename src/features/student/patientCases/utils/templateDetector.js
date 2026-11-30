
export const TEMPLATES = {
  FOUR_COLUMN: "four-column",
  THREE_COLUMN: "three-column",
  GENERIC: "generic",
};

export function detectTemplate(text) {
  const normalized = String(text || "")
    .replace(/\s+/g, " ")
    .toLowerCase();

  if (
    /client profile\s*&\s*medical summary/.test(
      normalized
    ) ||
    (
      /\bage\s*:/.test(normalized) &&
      /\bgender\s*:/.test(normalized)
    )
  ) {
    return {
      id: TEMPLATES.THREE_COLUMN,
      name: "Client Profile and Medical Summary",
    };
  }

  if (
    /age\s*\/\s*gender/.test(normalized) ||
    /field client details field client details/.test(
      normalized
    )
  ) {
    return {
      id: TEMPLATES.FOUR_COLUMN,
      name: "Complete Case Reviewer",
    };
  }

  return {
    id: TEMPLATES.GENERIC,
    name: "Unrecognized Layout",
  };
}
