
import {
  skills,
  stations,
} from "../../simulator/data/skillsData";

const rules = [
  {
    keywords: /feeding|spoon-feeding|assist.*meals/i,
    skill: /oral feeding/i,
  },
  {
    keywords: /vital signs|blood pressure/i,
    skill: /vital signs/i,
  },
  {
    keywords: /ambulation|walking assistance|assist.*walking/i,
    skill: /ambulation/i,
  },
  {
    keywords: /bed linens|bed preparation|bed making/i,
    skill: /bed\s*making/i,
  },
  {
    keywords: /dangle|dangling/i,
    skill: /dangle/i,
  },
  {
    keywords: /bed bath/i,
    skill: /complete bed bath/i,
  },
  {
    keywords: /shower|tub bath/i,
    skill: /tub bath|shower/i,
  },
  {
    keywords: /commode/i,
    skill: /commode/i,
  },
  {
    keywords: /medications|prescribed medication/i,
    skill: /prescribed medications/i,
  },
  {
    keywords: /wound dressing|dress the.*wound/i,
    skill: /dry nonsterile dressing/i,
  },
];

export function suggestSkills(patientCase) {
  const text = [
    patientCase.healthConcern,
    patientCase.scenario,
    patientCase.employerExpectations,
    patientCase.interventions,
  ]
    .filter(Boolean)
    .join(" ");

  const suggested = new Set();

  for (const rule of rules) {
    if (rule.keywords.test(text)) {
      skills
        .filter((skill) =>
          rule.skill.test(skill.title)
        )
        .forEach((skill) =>
          suggested.add(skill.id)
        );
    }
  }

  // Perineal care suggestions based on
  // the source case profile.
  if (/perineal|genital care/i.test(text)) {
    const gender = String(
      patientCase.gender || ""
    ).trim().toLowerCase();

    const pattern =
      gender === "female"
        ? /^female perineal care/i
        : gender === "male"
        ? /^male perineal care/i
        : null;

    if (pattern) {
      skills
        .filter((skill) =>
          pattern.test(skill.title)
        )
        .forEach((skill) =>
          suggested.add(skill.id)
        );
    }
  }

  return skills.filter((skill) =>
    suggested.has(skill.id)
  );
}

export function buildStationPlan(skillIds) {
  return stations
    .filter((station) => station.id <= 5)
    .map((station) => ({
      ...station,

      skills: skills.filter(
        (skill) =>
          skill.stationId === station.id &&
          skillIds.includes(skill.id)
      ),
    }))
    .filter((station) =>
      station.skills.length > 0
    );
}

export function getAvailableSkills() {
  return skills.filter(
    (skill) => skill.stationId <= 5
  );
}
