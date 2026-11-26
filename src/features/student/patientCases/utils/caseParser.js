
const sectionRules = [
  {
    key: "scenario",
    pattern: /^SCENARIO\s*$/i,
  },
  {
    key: "responsibilities",
    pattern: /^MAIN CAREGIVER ROLES AND RESPONSIBILITIES/i,
  },
  {
    key: "employerExpectations",
    pattern: /^EMPLOYER EXPECTATIONS/i,
  },
  {
    key: "medications",
    pattern: /^(MEDICATIONS|PHYSICIAN[’']?S ORDERS)/i,
  },
  {
    key: "caregiverProfile",
    pattern: /^CAREGIVER PROFILE/i,
  },
  {
    key: "interventions",
    pattern: /^APPROPRIATE INTERVENTIONS/i,
  },
];

function cleanText(text) {
  return text
    .replace(
      /^.*Case Reviewer\s+Page\s+\d+\s+of\s+\d+\s*$/gim,
      ""
    )
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function capture(text, pattern) {
  return text.match(pattern)?.[1]?.trim() || "";
}

function extractProfile(text, title) {
  const flat = text.replace(/\s+/g, " ");

  return {
    name: capture(
      flat,
      /Name of Client\s+(.+?)(?=\s+Age\s*\/\s*Gender|$)/i
    ),

    age: capture(
      flat,
      /Age\s*\/\s*Gender\s+(\d+)\s+years/i
    ),

    gender: capture(
      flat,
      /years\s+old\s*\/\s*(Male|Female)/i
    ),

    birthdate: capture(
      flat,
      /(?:Birthdate|Date of Birth)\s+(.+?)(?=\s+Allergies|$)/i
    ),

    allergies: capture(
      flat,
      /Allergies\s+(.+?)(?=\s+Health Concern|$)/i
    ),

    // Use the case heading as an initial health concern.
    // The reviewer can edit this before saving.
    healthConcern: title,

    physician: capture(
      flat,
      /(?:Attending\s+)?Physician\s+(Dr\.\s+.+?)(?=$|\s{2,})/i
    ),

    originalProfile: text.trim(),
  };
}

function parseSingleCase(block, fileName) {
  const lines = block.trim().split("\n");

  const heading = lines.shift().trim();

  const match = heading.match(
    /^CASE\s+(\d+)\s*:\s*(.*)$/i
  );

  if (!match) return null;

  const caseNumber = Number(match[1]);
  const title = match[2].trim();

  const sections = {
    profile: [],
    scenario: [],
    responsibilities: [],
    employerExpectations: [],
    medications: [],
    caregiverProfile: [],
    interventions: [],
  };

  let activeSection = "profile";

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;

    const matchedSection = sectionRules.find(
      (rule) => rule.pattern.test(line)
    );

    if (matchedSection) {
      activeSection = matchedSection.key;

      if (activeSection === "interventions") {
        sections.interventions.push(line);
      }

      continue;
    }

    sections[activeSection].push(line);
  }

  const profile = extractProfile(
    sections.profile.join("\n"),
    title
  );

  const warnings = [];

  if (!profile.name) warnings.push("Missing client name");
  if (!profile.age) warnings.push("Missing client age");
  if (!profile.gender) warnings.push("Missing gender");
  if (!profile.allergies) warnings.push("Review allergies");
  if (!profile.physician) warnings.push("Review physician");
  if (!sections.scenario.length) warnings.push("Missing scenario");

  return {
    id: crypto.randomUUID(),

    caseNumber,
    title,
    sourceFile: fileName,

    ...profile,

    scenario: sections.scenario.join("\n"),

    responsibilities:
      sections.responsibilities.join("\n"),

    employerExpectations:
      sections.employerExpectations.join("\n"),

    medications:
      sections.medications.join("\n"),

    caregiverProfile:
      sections.caregiverProfile.join("\n"),

    interventions:
      sections.interventions.join("\n"),

    originalText: block,
    category: "",
    difficulty: "Unassigned",
    approved: false,

    warnings,

    createdAt: new Date().toISOString(),
  };
}

export function parseCases(text, fileName) {
  const cleaned = cleanText(text);

  const blocks = cleaned.split(
    /(?=^\s*CASE\s+\d+\s*:)/gim
  );

  const cases = blocks
    .filter((block) =>
      /^\s*CASE\s+\d+\s*:/i.test(block)
    )
    .map((block) =>
      parseSingleCase(block, fileName)
    )
    .filter(Boolean);

  if (!cases.length) {
    throw new Error(
      'No case headings detected. Expected "CASE 1:", "CASE 2:", etc.'
    );
  }

  return cases;
}
