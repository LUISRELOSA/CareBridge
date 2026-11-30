
export function validateCase(patientCase) {
  const warnings = [];

  const requiredFields = [
    ["name", "Client name"],
    ["age", "Age"],
    ["gender", "Gender"],
    ["birthdate", "Birthdate"],
    ["allergies", "Allergies"],
    ["physician", "Attending physician"],
    ["healthConcern", "Health concern"],
    ["scenario", "Scenario"],
    ["responsibilities", "Caregiver responsibilities"],
    ["employerExpectations", "Employer expectations"],
    ["medications", "Physician's orders"],
    ["caregiverProfile", "Caregiver profile"],
    ["interventions", "Reference interventions"],
  ];

  const missingFields = [];

  for (const [key, label] of requiredFields) {
    if (!String(patientCase[key] || "").trim()) {
      missingFields.push(key);
      warnings.push(`${label} requires review.`);
    }
  }

  if (patientCase.age) {
    const age = Number(patientCase.age);

    if (
      !Number.isInteger(age) ||
      age < 0 ||
      age > 130
    ) {
      warnings.push("Age may be invalid.");
    }
  }

  if (
    patientCase.gender &&
    !/^(male|female)$/i.test(patientCase.gender)
  ) {
    warnings.push("Review extracted gender.");
  }

  if (
    /\b(?:Dr\.?|Physician|Health Concern)\s/i.test(
      patientCase.allergies || ""
    )
  ) {
    warnings.push(
      "Allergies may contain unrelated information."
    );
  }

  if (
    patientCase.physician &&
    /^Dr\.?\s+\S+$/i.test(
      patientCase.physician.trim()
    )
  ) {
    warnings.push(
      "Attending physician's name may be incomplete."
    );
  }

  if (
    patientCase.name &&
    patientCase.healthConcern &&
    patientCase.healthConcern
      .toLowerCase()
      .includes(patientCase.name.toLowerCase())
  ) {
    warnings.push(
      "Health concern may contain the client's name."
    );
  }

  if (
    patientCase.scenario &&
    patientCase.scenario.length < 50
  ) {
    warnings.push(
      "Scenario may be incomplete."
    );
  }

  if (patientCase.templateId === "generic") {
    warnings.push(
      "Unrecognized PDF layout. Carefully review all fields."
    );
  }

  return {
    warnings,
    missingFields,
    totalFields: requiredFields.length,
    extractedFields:
      requiredFields.length - missingFields.length,
    status:
      warnings.length === 0
        ? "ready-for-review"
        : "needs-correction",
  };
}
