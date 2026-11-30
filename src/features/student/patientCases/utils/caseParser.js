
const sectionRules = [
  {
    key: "scenario",
    pattern: /^SCENARIO\s*:?\s*$/i,
  },
  {
    key: "responsibilities",
    pattern: /^MAIN CAREGIVER ROLES AND RESPONSIBILITIES\s*:?$/i,
  },
  {
    key: "employerExpectations",
    pattern: /^EMPLOYER EXPECTATIONS\s*:?$/i,
  },
  {
    key: "medications",
    pattern: /^(?:MEDICATIONS(?:\s*\/\s*PHYSICIAN['’]S ORDERS|\s*\(AS PRESCRIBED BY .+\))?|PHYSICIAN['’]S ORDERS)\s*:?$/i,
  },
  {
    key: "caregiverProfile",
    pattern: /^CAREGIVER PROFILE\s*:?$/i,
  },
  {
    key: "interventions",
    pattern: /^APPROPRIATE INTERVENTIONS\b/i,
  },
];

function cleanText(text) {
  return String(text || "")
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\u202F]/g, " ")
    .split("\n")
    .map((line) =>
      line.replace(/[ \t]+/g, " ").trim()
    )
    .filter((line) => {
      // Remove repeated PDF page footers.
      return !/^TESDA Caregiving.*Case Reviewer\s+Page\s+\d+\s+of\s+\d+$/i.test(
        line
      );
    })
    .join("\n")
    .trim();
}

function cleanValue(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function capture(text, pattern) {
  return cleanValue(
    text.match(pattern)?.[1] || ""
  );
}

function extractProfile(profileText) {
  const lines = profileText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const profile = {
    name: "",
    age: "",
    gender: "",
    birthdate: "",
    allergies: "",
    healthConcern: "",
    physician: "",
    originalProfile: profileText,
  };

  // ==============================
  // CLIENT NAME, AGE AND GENDER
  // ==============================

  const nameRow = lines.find((line) =>
    /^(Name of Client|Client Name|Patient Name)\b/i.test(line)
  ) || "";

  profile.name = capture(
    nameRow,
    /^(?:Name of Client|Client Name|Patient Name)\s*:?\s*(.+?)(?=\s+Age\s*\/\s*Gender\b|$)/i
  );

  profile.age = capture(
    nameRow,
    /Age\s*\/\s*Gender\s*:?\s*(\d{1,3})\s*(?:years?|yrs?)/i
  );

  profile.gender = capture(
    nameRow,
    /(?:years?|yrs?)\s*(?:old)?\s*\/\s*(Female|Male)\b/i
  );

  // ==============================
  // BIRTHDATE AND ALLERGIES
  // ==============================

  const birthRow = lines.find((line) =>
    /^(Birthdate|Date of Birth)\b/i.test(line)
  ) || "";

  profile.birthdate = capture(
    birthRow,
    /^(?:Birthdate|Date of Birth)\s*:?\s*(.+?)(?=\s+Allergies\b|$)/i
  );

  profile.allergies = capture(
    birthRow,
    /\bAllergies\s*:?\s*(.+)$/i
  );

  // ==============================
  // HEALTH CONCERN AND PHYSICIAN
  // ==============================

  const healthIndex = lines.findIndex((line) =>
    /^Health Concern\b/i.test(line)
  );

  if (healthIndex !== -1) {
    const healthRow = lines[healthIndex];

    const body = healthRow.replace(
      /^Health Concern\s*:?\s*/i,
      ""
    );

    // Recognize both complete and split labels:
    // Physician Dr. Hector Lim
    // Attending Dr. Rolando Vergara

    const physicianMarker =
      /\s+(?:Attending(?:\s+Physician)?|Physician)\s*:?\s*(?=Dr\.?\s)/i;

    const marker = body.match(physicianMarker);

    if (marker) {
      profile.healthConcern = body
        .slice(0, marker.index)
        .trim();

      profile.physician = body
        .slice(marker.index + marker[0].length)
        .trim();

      // Reconstruct wrapped table values.
      const continuation = lines.slice(healthIndex + 1);

      for (const line of continuation) {
        if (
          /^(?:Field|Name of Client|Client Name|Patient Name|Birthdate|Date of Birth|Allergies|Health Concern|Age\s*\/\s*Gender)\b/i.test(
            line
          )
        ) {
          break;
        }

        // Example:
        // (UTI) Physician
        // post-stroke hemiplegia (right Physician
        // Physician Psychiatrist)

        const splitLabel = line.match(
          /^(.*?)\bPhysician\b\s*:?\s*(.*)$/i
        );

        if (splitLabel) {
          const left = cleanValue(splitLabel[1]);
          const right = cleanValue(splitLabel[2]);

          if (left) {
            profile.healthConcern += " " + left;
          }

          if (right) {
            profile.physician += " " + right;
          }

          continue;
        }

        // Unlabelled continuation lines are usually
        // health-concern text in this reviewer.

        if (line) {
          profile.healthConcern += " " + line;
        }
      }
    } else {
      // Preserve available information without
      // guessing the physician's identity.

      profile.healthConcern = body;
    }
  }

  // ==============================
  // FALLBACK RULES
  // ==============================

  if (!profile.age) {
    profile.age = capture(
      nameRow,
      /\b(\d{1,3})\s*years?\s*old\b/i
    );
  }

  if (!profile.gender) {
    profile.gender = capture(
      nameRow,
      /\b(Female|Male)\s*$/i
    );
  }

  // Do not invent or assume missing allergies.

  for (const key of Object.keys(profile)) {
    if (key !== "originalProfile") {
      profile[key] = cleanValue(profile[key]);
    }
  }

  return profile;
}

function extractSections(lines) {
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

    // Handle scenario text on the same line.
    const inlineScenario = line.match(
      /^SCENARIO\s*:\s*(.+)$/i
    );

    if (inlineScenario) {
      activeSection = "scenario";

      sections.scenario.push(
        inlineScenario[1]
      );

      continue;
    }

    const rule = sectionRules.find((rule) =>
      rule.pattern.test(line)
    );

    if (rule) {
      activeSection = rule.key;

      // Preserve the intervention heading.
      if (activeSection === "interventions") {
        sections.interventions.push(line);
      }

      continue;
    }

    sections[activeSection].push(line);
  }

  return sections;
}

function validateCase(patientCase) {
  const warnings = [];

  const requiredFields = [
    ["name", "Client name"],
    ["age", "Age"],
    ["gender", "Gender"],
    ["birthdate", "Birthdate"],
    ["allergies", "Allergies"],
    ["healthConcern", "Health concern"],
    ["physician", "Attending physician"],
    ["scenario", "Scenario"],
    ["responsibilities", "Caregiver responsibilities"],
    ["employerExpectations", "Employer expectations"],
    ["medications", "Physician's orders"],
    ["caregiverProfile", "Caregiver profile"],
    ["interventions", "Reference interventions"],
  ];

  requiredFields.forEach(([key, label]) => {
    if (!String(patientCase[key] || "").trim()) {
      warnings.push(`${label} requires review`);
    }
  });

  if (
    patientCase.allergies &&
    /\bDr\.?\s/i.test(patientCase.allergies)
  ) {
    warnings.push(
      "Allergies may contain unrelated physician information."
    );
  }

  if (
    patientCase.physician &&
    !/^Dr\.?\s+\S+\s+\S+/i.test(patientCase.physician)
  ) {
    warnings.push(
      "Physician name may be incomplete."
    );
  }

  if (
    patientCase.healthConcern &&
    patientCase.name &&
    patientCase.healthConcern.includes(
      patientCase.name
    )
  ) {
    warnings.push(
      "Health concern may contain the client's name."
    );
  }

  if (patientCase.age) {
    const age = Number(patientCase.age);

    if (
      !Number.isInteger(age) ||
      age < 0 ||
      age > 130
    ) {
      warnings.push("Invalid age. Review source.");
    }
  }

  return warnings;
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `case-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

function parseSingleCase(block, fileName) {
  const lines = block
    .trim()
    .split("\n");

  const heading = lines.shift()?.trim() || "";

  const match = heading.match(
    /^CASE\s+(\d+)\s*:\s*(.+)$/i
  );

  if (!match) return null;

  const caseNumber = Number(match[1]);

  const title = cleanValue(match[2]);

  const sections = extractSections(lines);

  const profile = extractProfile(
    sections.profile.join("\n")
  );

  const patientCase = {
    id: createId(),

    caseNumber,
    title,

    sourceFile: fileName,

    ...profile,

    scenario: cleanValue(
      sections.scenario.join(" ")
    ),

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

    createdAt: new Date().toISOString(),
  };

  patientCase.warnings =
    validateCase(patientCase);

  return patientCase;
}

export function parseCases(text, fileName) {
  const cleaned = cleanText(text);

  // Separate numbered cases while preserving
  // content that continues across PDF pages.

  const blocks = cleaned.split(
    /(?=^CASE\s+\d+\s*:)/gim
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
      'No patient cases found. Expected headings such as "CASE 1:".'
    );
  }

  // Report extraction status without logging
  // the patient's actual personal information.

  console.table(
    cases.map((item) => ({
      case: item.caseNumber,
      name: Boolean(item.name),
      age: Boolean(item.age),
      gender: Boolean(item.gender),
      birthdate: Boolean(item.birthdate),
      allergies: Boolean(item.allergies),
      physician: Boolean(item.physician),
      healthConcern: Boolean(item.healthConcern),
      scenario: Boolean(item.scenario),
      warnings: item.warnings.length,
    }))
  );

  return cases;
}
