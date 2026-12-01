
import {
  getNeedsReview,
} from "../utils/competencyProgress";

const rules = [
  {
    pattern: /taking of vital signs|tools used in taking vital signs/i,
    title: "Taking Vital Signs",
    type: "skill",
  },
  {
    pattern: /feeding|aspiration|regurgitation/i,
    title: "Oral Feeding",
    type: "skill",
  },
  {
    pattern: /commode|toileting|assistive devices during toileting/i,
    title: "Assisting a Client to the Commode",
    type: "skill",
  },
  {
    pattern: /perineal|genital care/i,
    title: "Male and Female Perineal Care",
    type: "skill",
  },
  {
    pattern: /bathing|bathing technique/i,
    title: "Complete Bed Bath / Tub Bath or Shower",
    type: "skill",
  },
  {
    pattern: /bed making|making bed|occupied bed|bed linens|bed linen/i,
    title: "Occupied and Unoccupied Bed Making",
    type: "skill",
  },
  {
    pattern: /ambulation|mobility\/transfer/i,
    title: "Assist in Ambulation",
    type: "skill",
  },
  {
    pattern: /wound care|dressing wound|wound healing/i,
    title: "Applying a Dry Nonsterile Dressing",
    type: "skill",
  },
  {
    pattern: /medication|dispensing aids/i,
    unit: "unit-5",
    title: "Assisting with Prescribed Medications",
    type: "skill",
  },
  {
    pattern: /hand washing|infection control|personal protective equipment/i,
    title: "Infection Control and Hand Hygiene",
    type: "planned",
  },
  {
    pattern: /aging process/i,
    title: "Understanding the Aging Process",
    type: "planned",
  },
  {
    pattern: /legal standards|ethics|confidentiality|client’s rights/i,
    title: "Caregiving Ethics and Client Rights",
    type: "planned",
  },
  {
    pattern: /oral care|oral hygiene|dentures|mouth injuries/i,
    title: "Oral Hygiene and Denture Care",
    type: "planned",
  },
  {
    pattern: /skin care|skin conditions/i,
    title: "Skin Care",
    type: "planned",
  },
  {
    pattern: /range of motion/i,
    title: "Range of Motion Exercises",
    type: "planned",
  },
  {
    pattern: /hot and cold therapy/i,
    title: "Hot and Cold Therapy",
    type: "planned",
  },
  {
    pattern: /palliative|addressing pain/i,
    title: "Palliative Care",
    type: "planned",
  },
  {
    pattern: /endorsement/i,
    title: "Client Endorsement",
    type: "planned",
  },
  {
    pattern: /care plan/i,
    unit: "unit-2",
    title: "Interactive Care Plan",
    type: "planned",
  },
];

export function getRecommendations(answers) {
  const needsReview = getNeedsReview(answers);

  const recommendations = new Map();

  for (const criterion of needsReview) {
    const matchedRules = rules.filter(
      (rule) =>
        rule.pattern.test(criterion.text) &&
        (
          !rule.unit ||
          criterion.id.startsWith(
            `${rule.unit}-`
          )
        )
    );

    if (!matchedRules.length) {
      matchedRules.push({
        title: "Additional Competency Review",
        type: "planned",
      });
    }

    for (const rule of matchedRules) {
      if (!recommendations.has(rule.title)) {
        recommendations.set(rule.title, {
          title: rule.title,
          type: rule.type,
          criteria: [],
        });
      }

      recommendations
        .get(rule.title)
        .criteria.push(criterion);
    }
  }

  return [...recommendations.values()];
}
