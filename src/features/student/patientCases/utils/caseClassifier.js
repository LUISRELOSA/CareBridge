
const classificationRules = [
  {
    category: "Injury and Mobility Care",
    pattern: /wound|sprain|fracture|bruise|injury/i,
  },
  {
    category: "Elimination and Hygiene",
    pattern: /urinary|uti|incontinence|toileting/i,
  },
  {
    category: "Dementia and Behavioral Care",
    pattern: /alzheimer|dementia|wandering|aggression|behavior/i,
  },
  {
    category: "Stroke and Dependent Care",
    pattern: /stroke|hemiplegia|paralysis|dependence/i,
  },
  {
    category: "Mental Health and Emotional Care",
    pattern: /depression|anxiety|emotional|mental health/i,
  },
  {
    category: "Postoperative Care",
    pattern: /surgery|postoperative/i,
  },
];

export function classifyCase(patientCase) {
  const text = `
    ${patientCase.title}
    ${patientCase.healthConcern}
  `;

  const match = classificationRules.find(
    (rule) => rule.pattern.test(text)
  );

  return {
    ...patientCase,
    category: match?.category || "General Elderly Care",
  };
}

export const categories = [
  ...classificationRules.map((rule) => rule.category),
  "General Elderly Care",
];
