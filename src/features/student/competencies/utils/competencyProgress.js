
import framework from "../data/competencies.json";

export const competencyUnits = framework.units.map(
  (unit) => {
    let index = 0;

    return {
      id: unit.id,
      title: unit.title,

      criteria: unit.groups.flatMap(
        (group) =>
          group.criteria.map((text) => ({
            id: `${unit.id}-${++index}`,

            text,

            page: group.page,

            marked: /\*\s*$/.test(text),
          }))
      ),
    };
  }
);

export const allCriteria = competencyUnits.flatMap(
  (unit) => unit.criteria
);

export function calculateProgress(
  criteria,
  answers = {}
) {
  const total = criteria.length;

  const yes = criteria.filter(
    (item) => answers[item.id] === "yes"
  ).length;

  const no = criteria.filter(
    (item) => answers[item.id] === "no"
  ).length;

  const answered = yes + no;

  return {
    total,
    yes,
    no,
    answered,

    unanswered: total - answered,

    completion: total
      ? Math.round((answered / total) * 100)
      : 0,

    readiness: total
      ? Math.round((yes / total) * 100)
      : 0,
  };
}

export function getOverallProgress(answers) {
  return calculateProgress(
    allCriteria,
    answers
  );
}

export function getUnitProgress(answers) {
  return competencyUnits.map((unit) => ({
    id: unit.id,
    title: unit.title,

    ...calculateProgress(
      unit.criteria,
      answers
    ),
  }));
}

export function getNeedsReview(answers) {
  return allCriteria.filter(
    (item) => answers[item.id] === "no"
  );
}
