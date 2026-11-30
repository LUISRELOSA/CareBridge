
import { detectTemplate } from "./templateDetector";
import { validateCase } from "./caseValidator";

const SECTION_RULES = [
  {
    key: "scenario",
    pattern: /^SCENARIO(?:\s+OVERVIEW)?\s*:?$/i,
  },
  {
    key: "responsibilities",
    pattern: /^(?:MAIN\s+)?CAREGIVER ROLES AND RESPONSIBILITIES\s*:?$/i,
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
    pattern: /^CAREGIVER PROFILE(?:\s*(?:&|AND)\s*SCHEDULE)?\s*:?$/i,
  },
  {
    key: "interventions",
    pattern: /^APPROPRIATE INTERVENTIONS\b/i,
  },
];

const FIELD_PATTERN =
  /\b(Name of Client|Client Name|Patient Name|Age\s*\/\s*Gender|Date of Birth|Birthdate|Attending Physician|Attending(?=\s+Dr\.?)|Physician|Health Concern|Allergies|Age|Gender|Sex)\s*:?\s*/gi;

function normalize(value) {
  return String(value || "")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

function fieldKey(label) {
  const key = normalize(label).toLowerCase();

  if (
    [
      "name of client",
      "client name",
      "patient name",
    ].includes(key)
  ) {
    return "name";
  }

  if (/^age\s*\/\s*gender$/.test(key)) {
    return "ageGender";
  }

  if (key === "age") return "age";

  if (
    key === "gender" ||
    key === "sex"
  ) {
    return "gender";
  }

  if (
    key === "birthdate" ||
    key === "date of birth"
  ) {
    return "birthdate";
  }

  if (
    key === "physician" ||
    key === "attending physician" ||
    key === "attending"
  ) {
    return "physician";
  }

  if (key === "health concern") {
    return "healthConcern";
  }

  if (key === "allergies") {
    return "allergies";
  }

  return null;
}

function isFooter(text) {
  return (
    /^TESDA.*(?:Case Reviewer|Sample Cases)\s+Page\s+\d+\s+of\s+\d+$/i.test(
      text
    ) ||
    /^Page\s+\d+\s+of\s+\d+$/i.test(text)
  );
}

function isProfileHeader(text) {
  return (
    /^CLIENT PROFILE\s*&\s*MEDICAL SUMMARY$/i.test(
      text
    ) ||
    /^FIELD CLIENT DETAILS FIELD CLIENT DETAILS$/i.test(
      text
    )
  );
}

function createId() {
  return globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `case-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`;
}

// Create text and position mappings for each PDF row.
function buildPositionMap(row) {
  const items = [...(row.items || [])].sort(
    (a, b) => a.x - b.x
  );

  let text = "";
  const segments = [];

  for (const item of items) {
    if (text) text += " ";

    const start = text.length;

    text += item.text;

    segments.push({
      start,
      end: text.length,
      x: item.x,
      width: item.width || 0,
      text: item.text,
    });
  }

  return {
    text: text || row.text,
    segments,
  };
}

// Find the approximate X position of a label.
function positionAt(index, segments) {
  const segment = segments.find(
    (item) =>
      index >= item.start &&
      index < item.end
  );

  if (!segment) return null;

  const offset = index - segment.start;

  const characterWidth =
    segment.width /
    Math.max(segment.text.length, 1);

  return (
    segment.x +
    offset * characterWidth
  );
}

function extractProfile(rows) {
  const profile = {
    name: "",
    age: "",
    gender: "",
    birthdate: "",
    allergies: "",
    physician: "",
    healthConcern: "",
  };

  const values = {};

  let anchors = [];

  function append(key, value) {
    if (!key || !value) return;

    values[key] = normalize(
      `${values[key] || ""} ${value}`
    );
  }

  for (const row of rows) {
    const rowText = normalize(row.text);

    if (
      !rowText ||
      isProfileHeader(rowText) ||
      isFooter(rowText)
    ) {
      continue;
    }

    const mapped = buildPositionMap(row);

    const text = mapped.text;

    const labels = [
      ...text.matchAll(
        new RegExp(
          FIELD_PATTERN.source,
          "gi"
        )
      ),
    ];

    // A standalone Physician label in a
    // wrapped four-column cell is not a value.
    const meaningfulLabels = labels.filter(
      (label) => {
        const key = fieldKey(label[1]);

        if (
          key === "physician" &&
          !/Dr\.?\s/i.test(
            text.slice(
              label.index +
                label[0].length
            )
          ) &&
          anchors.some(
            (anchor) =>
              anchor.key === "physician"
          )
        ) {
          return false;
        }

        return true;
      }
    );

    if (meaningfulLabels.length > 0) {
      const nextAnchors = [];

      meaningfulLabels.forEach(
        (match, index) => {
          const key = fieldKey(match[1]);

          const start =
            match.index + match[0].length;

          const end =
            index + 1 <
            meaningfulLabels.length
              ? meaningfulLabels[index + 1]
                  .index
              : text.length;

          const value = text
            .slice(start, end)
            .trim();

          append(key, value);

          const x = positionAt(
            match.index,
            mapped.segments
          );

          if (x !== null) {
            nextAnchors.push({
              key,
              x,
            });
          }
        }
      );

      if (nextAnchors.length) {
        anchors = nextAnchors.sort(
          (a, b) => a.x - b.x
        );
      }

      continue;
    }

    // Multiline table continuation.
    // Associate text with the preceding
    // field column using its X coordinate.
    const items = [...(row.items || [])].sort(
      (a, b) => a.x - b.x
    );

    for (const item of items) {
      const value = normalize(item.text);

      if (
        !value ||
        /^(?:Attending|Physician)$/i.test(value)
      ) {
        continue;
      }

      const anchor = [...anchors]
        .reverse()
        .find(
          (entry) =>
            item.x >= entry.x - 4
        );

      if (anchor) {
        append(anchor.key, value);
      }
    }
  }

  profile.name = values.name || "";

  profile.birthdate =
    values.birthdate || "";

  profile.allergies =
    values.allergies || "";

  profile.physician =
    values.physician || "";

  profile.healthConcern =
    values.healthConcern || "";

  const ageText = normalize(
    `${values.age || ""} ${
      values.ageGender || ""
    }`
  );

  profile.age =
    ageText.match(
      /\b(\d{1,3})\s*(?:years?|yrs?)\b/i
    )?.[1] ||
    ageText.match(
      /^\s*(\d{1,3})\s*$/
    )?.[1] ||
    "";

  const genderText = normalize(
    `${values.gender || ""} ${
      values.ageGender || ""
    }`
  );

  const gender = genderText.match(
    /\b(Female|Male)\b/i
  )?.[1];

  profile.gender = gender
    ? gender.charAt(0).toUpperCase() +
      gender.slice(1).toLowerCase()
    : "";

  return profile;
}

function splitCases(rows) {
  const blocks = [];

  let current = null;

  for (const row of rows) {
    const text = normalize(row.text);

    if (!text || isFooter(text)) {
      continue;
    }

    const heading = text.match(
      /^CASE\s+(\d+)\s*:\s*(.+)$/i
    );

    if (heading) {
      if (current) {
        blocks.push(current);
      }

      current = {
        caseNumber: Number(heading[1]),
        heading: heading[2],
        rows: [],
      };

      continue;
    }

    if (current) {
      current.rows.push({
        ...row,
        text,
      });
    }
  }

  if (current) {
    blocks.push(current);
  }

  return blocks;
}

function extractSections(rows) {
  const sections = {
    profile: [],
    scenario: [],
    responsibilities: [],
    employerExpectations: [],
    medications: [],
    caregiverProfile: [],
    interventions: [],
  };

  let active = "profile";

  for (const row of rows) {
    const text = normalize(row.text);

    if (!text || isFooter(text)) {
      continue;
    }

    const inlineScenario = text.match(
      /^SCENARIO(?:\s+OVERVIEW)?\s*:\s*(.+)$/i
    );

    if (inlineScenario) {
      active = "scenario";

      sections.scenario.push({
        ...row,
        text: inlineScenario[1],
      });

      continue;
    }

    const rule = SECTION_RULES.find(
      (entry) =>
        entry.pattern.test(text)
    );

    if (rule) {
      active = rule.key;

      if (active === "interventions") {
        sections.interventions.push(row);
      }

      continue;
    }

    sections[active].push(row);
  }

  return sections;
}

function sectionText(rows) {
  return rows
    .map((row) => row.text)
    .join("\n")
    .trim();
}

export function parseCases(
  pdfData,
  fileName
) {
  if (!pdfData?.rows?.length) {
    throw new Error(
      "PDF coordinate data is missing. Update pdfExtractor.js and pass the complete extraction result to parseCases()."
    );
  }

  const blocks = splitCases(
    pdfData.rows
  );

  if (!blocks.length) {
    throw new Error(
      "No numbered patient cases were detected."
    );
  }

  const cases = blocks.map((block) => {
    const sections = extractSections(
      block.rows
    );

    const originalProfile = sectionText(
      sections.profile
    );

    const template = detectTemplate(
      originalProfile
    );

    const profile = extractProfile(
      sections.profile
    );

    // Template 2 uses a client name as
    // the case heading. Prefer the actual
    // extracted health concern for the title.
    const title =
      template.id === "three-column"
        ? profile.healthConcern ||
          block.heading
        : block.heading;

    const patientCase = {
      id: createId(),

      caseNumber: block.caseNumber,

      title,

      sourceHeading: block.heading,

      sourceFile:
        fileName || pdfData.fileName,

      templateId: template.id,
      templateName: template.name,

      ...profile,

      originalProfile,

      scenario: sectionText(
        sections.scenario
      ),

      responsibilities: sectionText(
        sections.responsibilities
      ),

      employerExpectations: sectionText(
        sections.employerExpectations
      ),

      medications: sectionText(
        sections.medications
      ),

      caregiverProfile: sectionText(
        sections.caregiverProfile
      ),

      interventions: sectionText(
        sections.interventions
      ),

      originalText:
        `CASE ${block.caseNumber}: ` +
        `${block.heading}\n` +
        sectionText(block.rows),

      category: "",
      difficulty: "Unassigned",
      approved: false,

      createdAt:
        new Date().toISOString(),
    };

    const validation = validateCase(
      patientCase
    );

    return {
      ...patientCase,

      warnings: validation.warnings,

      validation,
    };
  });

  console.table(
    cases.map((item) => ({
      case: item.caseNumber,
      template: item.templateId,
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
