
const sectionRules = [
  {
    key: "scenario",
    pattern: /^SCENARIO\s*:?\s*$/i,
  },
  {
    key: "responsibilities",
    pattern: /^MAIN\s+CAREGIVER\s+ROLES\s+AND\s+RESPONSIBILITIES/i,
  },
  {
    key: "employerExpectations",
    pattern: /^EMPLOYER\s+EXPECTATIONS/i,
  },
  {
    key: "medications",
    pattern: /^(MEDICATIONS|PHYSICIAN['’]?S\s+ORDERS)/i,
  },
  {
    key: "caregiverProfile",
    pattern: /^CAREGIVER\s+PROFILE/i,
  },
  {
    key: "interventions",
    pattern: /^APPROPRIATE\s+INTERVENTIONS/i,
  },
];

function cleanText(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "")
    .replace(/[\u00A0\u202F]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(
      /^.*Case Reviewer\s+Page\s+\d+\s+of\s+\d+\s*$/gim,
      ""
    )
    .replace(/Age\s*\/\s*Gender/gi, "Age / Gender")
    .replace(/Name\s+of\s+Client/gi, "Name of Client")
    .replace(/Date\s+of\s+Birth/gi, "Date of Birth")
    .replace(
      /Attending\s+Physician/gi,
      "Attending Physician"
    )
    .replace(/Health\s+Concern/gi, "Health Concern")
    .replace(
      /MAIN\s+CAREGIVER\s+ROLES\s+AND\s+RESPONSIBILITIES/gi,
      "MAIN CAREGIVER ROLES AND RESPONSIBILITIES"
    )
    .replace(
      /EMPLOYER\s+EXPECTATIONS/gi,
      "EMPLOYER EXPECTATIONS"
    )
    .replace(
      /CAREGIVER\s+PROFILE/gi,
      "CAREGIVER PROFILE"
    )
    .replace(
      /APPROPRIATE\s+INTERVENTIONS/gi,
      "APPROPRIATE INTERVENTIONS"
    )
    .replace(
      /^[ \t]*S[ \t]*C[ \t]*E[ \t]*N[ \t]*A[ \t]*R[ \t]*I[ \t]*O[ \t]*:?[ \t]*$/gim,
      "SCENARIO"
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function capture(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);

    if (match?.[1]?.trim()) {
      return match[1].trim();
    }
  }

  return "";
}

function extractProfile(text, title) {
  const flat = text.replace(/\s+/g, " ").trim();

  // Recognize alternative field labels.
  const fieldPattern =
    /\b(Name of Client|Client Name|Patient Name|Age\s*\/\s*Gender|Age|Gender|Sex|Date of Birth|Birthdate|Allergies|Health Concern|Attending Physician|Physician)\s*:?\s*/gi;

  const matches = [...flat.matchAll(fieldPattern)];

  const values = {};

  matches.forEach((match, index) => {
    const key = match[1].toLowerCase();

    const start = match.index + match[0].length;

    const end =
      index + 1 < matches.length
        ? matches[index + 1].index
        : flat.length;

    const value = flat.slice(start, end).trim();

    if (value && !values[key]) {
      values[key] = value;
    }
  });

  const ageGender =
    values["age / gender"] || "";

  const name =
    values["name of client"] ||
    values["client name"] ||
    values["patient name"] ||
    "";

  const age = capture(
    `${ageGender} ${values.age || ""}`,
    [
      /\b(\d{1,3})\s*(?:years?\s*old|years?|yrs?)\b/i,
      /^\s*(\d{1,3})\b/,
    ]
  ) || capture(flat, [
    /\b(\d{1,3})\s*years?\s*old\b/i,
  ]);

  const gender = capture(
    `${ageGender} ${values.gender || ""} ${values.sex || ""}`,
    [
      /\b(Female|Male)\b/i,
    ]
  );

  const birthdate =
    values["date of birth"] ||
    values.birthdate ||
    "";

  // Do not assume missing allergies mean "None".
  const allergies =
    values.allergies || "";

  // Match physician names without requiring
  // a specific amount of whitespace.
  const physicianValue =
    values["attending physician"] ||
    values.physician ||
    "";

  const physician =
    physicianValue ||
    capture(flat, [
      /\b(Dr\.?\s+[\p{L}.'’-]+(?:\s+[\p{L}.'’-]+){1,3})(?=\s*(?:Health Concern|Allergies|$))/iu,
    ]);

  return {
    name,
    age,
    gender,
    birthdate,
    allergies,
    healthConcern: title,
    physician,
    originalProfile: text.trim(),
  };
}

function parseSingleCase(block, fileName) {
  const lines = block.trim().split("\n");

  const heading = lines.shift()?.trim() || "";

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

    // Support scenario headings followed by
    // scenario text on the same line.
    const inlineScenario = line.match(
      /^SCENARIO\s*:\s*(.+)$/i
    );

    if (inlineScenario) {
      activeSection = "scenario";

      sections.scenario.push(inlineScenario[1]);

      continue;
    }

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

  // Convert wrapped PDF paragraphs into
  // easier-to-read text while retaining
  // the original extracted document below.
  const scenario = sections.scenario
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  const warnings = [];

  const requiredFields = [
    ["name", "Client name"],
    ["age", "Age"],
    ["gender", "Gender"],
    ["birthdate", "Birthdate"],
    ["allergies", "Allergies"],
    ["physician", "Attending physician"],
  ];

  requiredFields.forEach(([key, label]) => {
    if (!profile[key]?.trim()) {
      warnings.push(`${label} requires review`);
    }
  });

  if (!scenario) {
    warnings.push(
      "Scenario could not be extracted. Review original text."
    );
  }

  if (!sections.medications.length) {
    warnings.push(
      "Physician's orders require review"
    );
  }

  if (!sections.interventions.length) {
    warnings.push(
      "Reference interventions require review"
    );
  }

  return {
    id: crypto.randomUUID(),

    caseNumber,
    title,
    sourceFile: fileName,

    ...profile,

    scenario,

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
      "No patient cases detected. Expected numbered case headings."
    );
  }

  // Log field availability, not patient information.
  console.table(
    cases.map((item) => ({
      case: item.caseNumber,
      name: Boolean(item.name),
      age: Boolean(item.age),
      gender: Boolean(item.gender),
      allergies: Boolean(item.allergies),
      physician: Boolean(item.physician),
      scenario: Boolean(item.scenario),
      warnings: item.warnings.length,
    }))
  );

  return cases;
}
