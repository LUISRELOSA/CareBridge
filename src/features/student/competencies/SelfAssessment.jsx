
import { useEffect, useState } from "react";

import {
  competencyUnits,
  allCriteria,
  calculateProgress,
  getOverallProgress,
  getUnitProgress,
} from "./utils/competencyProgress";

import {
  loadCompetencyStore,
  saveCompetencyStore,
  createAttempt,
} from "./utils/competencyStorage";

import {
  getRecommendations,
} from "./data/competencySkillMap";

const buttonStyle =
  "border rounded-lg px-4 py-2 disabled:opacity-40";

export default function SelfAssessment({
  onNavigate,
}) {
  const [store, setStore] = useState(
    loadCompetencyStore
  );

  const [page, setPage] = useState(
    "assessment"
  );

  const [message, setMessage] = useState("");

  const [historyItem, setHistoryItem] =
    useState(null);

  const [onlyUnanswered, setOnlyUnanswered] =
    useState(false);

  const unit =
    competencyUnits[store.activeUnit];

  const overall = getOverallProgress(
    store.answers
  );

  const unitProgress = getUnitProgress(
    store.answers
  );

  const currentProgress = calculateProgress(
    unit.criteria,
    store.answers
  );

  useEffect(() => {
    try {
      saveCompetencyStore(store);

      window.dispatchEvent(
        new Event("carebridge:competency-update")
      );
    } catch {
      setMessage(
        "Unable to save progress locally."
      );
    }
  }, [store]);

  function selectUnit(index) {
    setStore((old) => ({
      ...old,
      activeUnit: index,
    }));

    setPage("assessment");
    setOnlyUnanswered(false);
  }

  function answerCriterion(id, value) {
    setStore((old) => {
      const answers = {
        ...old.answers,
      };

      if (value === "") {
        delete answers[id];
      } else {
        answers[id] = value;
      }

      return {
        ...old,
        answers,
      };
    });

    setMessage("");
  }

  function submitAssessment() {
    if (overall.unanswered > 0) {
      setMessage(
        `Please answer the remaining ${overall.unanswered} criteria.`
      );

      return;
    }

    const attempt = createAttempt(
      store.answers,
      overall
    );

    setStore((old) => ({
      ...old,

      history: [
        attempt,
        ...old.history,
      ],
    }));

    setHistoryItem(attempt);

    setPage("results");

    setMessage(
      "Self-assessment saved successfully."
    );
  }

  function startNewAssessment() {
    if (
      !window.confirm(
        "Start a new self-assessment? Current answers will be cleared, but saved history will remain."
      )
    ) return;

    setStore((old) => ({
      ...old,
      answers: {},
      activeUnit: 0,
    }));

    setHistoryItem(null);
    setMessage("");
    setOnlyUnanswered(false);
    setPage("assessment");
  }

  const displayedCriteria =
    onlyUnanswered
      ? unit.criteria.filter(
          (item) => !store.answers[item.id]
        )
      : unit.criteria;

  const displayedAnswers =
    historyItem?.answers || store.answers;

  const displayedProgress =
    getOverallProgress(displayedAnswers);

  const recommendations =
    getRecommendations(displayedAnswers);

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-5">

      <header>
        <h1 className="text-2xl font-bold">
          TESDA Self-Assessment
        </h1>

        <p className="text-slate-500 text-sm">
          Caregiving (Elderly) NC II
        </p>

        <p className="text-sm mt-2">
          Based on TESDA Self-Assessment Guide
          — HHCCGE220-122020 ver. 1.00
        </p>
      </header>

      {/* Module navigation */}

      <nav className="flex flex-wrap gap-2">
        {[
          ["assessment", "Self-Assessment"],
          ["progress", "Competency Progress"],
          ["recommendations", "Recommendations"],
          ["history", "History"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={`${buttonStyle} ${
              page === id
                ? "bg-blue-600 text-white"
                : ""
            }`}
            onClick={() => {
              setPage(id);
              setHistoryItem(null);
              setMessage("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {message && (
        <p
          role="status"
          className="border rounded-lg p-3"
        >
          {message}
        </p>
      )}

      {/* Self-assessment */}

      {page === "assessment" && (
        <section className="space-y-5">

          <ProgressSummary progress={overall} />

          <div className="border rounded-lg p-4">
            <h2 className="font-bold mb-3">
              Units of Competency
            </h2>

            <div className="space-y-2">

              {unitProgress.map((item, index) => (
                <button
                  key={item.id}
                  onClick={() => selectUnit(index)}
                  className={`w-full border rounded-lg p-3 text-left ${
                    index === store.activeUnit
                      ? "border-blue-600 bg-blue-50"
                      : ""
                  }`}
                >
                  <strong>
                    Unit {index + 1}: {item.title}
                  </strong>

                  <p className="text-sm mt-2">
                    {item.answered} / {item.total}
                    {" "}answered
                  </p>

                  <progress
                    className="w-full"
                    value={item.answered}
                    max={item.total}
                  />
                </button>
              ))}

            </div>
          </div>

          <section className="space-y-3">

            <div>
              <h2 className="font-bold text-xl">
                Unit {store.activeUnit + 1}
              </h2>

              <h3 className="font-semibold">
                {unit.title}
              </h3>

              <p className="text-sm mt-2">
                {currentProgress.answered} of{" "}
                {currentProgress.total}
                {" "}criteria answered
              </p>
            </div>

            <p>
              Can I perform or explain the
              following competencies?
            </p>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyUnanswered}
                onChange={(event) =>
                  setOnlyUnanswered(
                    event.target.checked
                  )
                }
              />

              Show unanswered criteria only
            </label>

            {!displayedCriteria.length && (
              <p>
                All criteria in this unit
                have been answered.
              </p>
            )}

            {displayedCriteria.map((criterion) => {
              const answer =
                store.answers[criterion.id];

              return (
                <article
                  key={criterion.id}
                  className="border rounded-lg p-4 space-y-3"
                >

                  <p className="font-medium">
                    {criterion.text}
                  </p>

                  <p className="text-xs text-slate-500">
                    Source: TESDA SAG, page{" "}
                    {criterion.page}
                  </p>

                  <div className="flex flex-wrap gap-2">

                    <button
                      aria-pressed={answer === "yes"}
                      onClick={() =>
                        answerCriterion(
                          criterion.id,
                          "yes"
                        )
                      }
                      className={`${buttonStyle} ${
                        answer === "yes"
                          ? "bg-green-600 text-white"
                          : ""
                      }`}
                    >
                      Yes, I can
                    </button>

                    <button
                      aria-pressed={answer === "no"}
                      onClick={() =>
                        answerCriterion(
                          criterion.id,
                          "no"
                        )
                      }
                      className={`${buttonStyle} ${
                        answer === "no"
                          ? "bg-amber-500 text-white"
                          : ""
                      }`}
                    >
                      No, not yet
                    </button>

                    {answer && (
                      <button
                        className={buttonStyle}
                        onClick={() =>
                          answerCriterion(
                            criterion.id,
                            ""
                          )
                        }
                      >
                        Clear
                      </button>
                    )}

                  </div>
                </article>
              );
            })}

          </section>

          <div className="flex flex-wrap gap-2">

            <button
              className={buttonStyle}
              disabled={store.activeUnit === 0}
              onClick={() =>
                selectUnit(store.activeUnit - 1)
              }
            >
              Previous Unit
            </button>

            {store.activeUnit <
              competencyUnits.length - 1 && (
              <button
                className={`${buttonStyle} bg-blue-600 text-white`}
                onClick={() =>
                  selectUnit(store.activeUnit + 1)
                }
              >
                Next Unit
              </button>
            )}

            <button
              className={`${buttonStyle} bg-green-600 text-white`}
              onClick={submitAssessment}
              disabled={overall.unanswered > 0}
            >
              Submit Self-Assessment
            </button>

          </div>

          {overall.unanswered > 0 && (
            <p className="text-sm text-slate-500">
              Answer all {allCriteria.length} criteria
              before submitting.
            </p>
          )}

          <button
            className={buttonStyle}
            onClick={startNewAssessment}
          >
            Reset / Start New Assessment
          </button>

        </section>
      )}

      {/* Competency progress */}

      {page === "progress" && (
        <section className="space-y-4">

          <h2 className="text-xl font-bold">
            Competency Progress
          </h2>

          <ProgressSummary progress={overall} />

          <UnitSummary answers={store.answers} />

          <button
            className={buttonStyle}
            onClick={() =>
              setPage("recommendations")
            }
          >
            View Recommended Learning Activities
          </button>

        </section>
      )}

      {/* Assessment results */}

      {page === "results" && (
        <section className="space-y-4">

          <h2 className="text-xl font-bold">
            Self-Assessment Results
          </h2>

          <ProgressSummary
            progress={displayedProgress}
          />

          <UnitSummary
            answers={displayedAnswers}
          />

          <Recommendations
            recommendations={recommendations}
            onNavigate={onNavigate}
          />

          <button
            className={buttonStyle}
            onClick={() => {
              setHistoryItem(null);
              setPage("history");
            }}
          >
            View History
          </button>

          <button
            className={buttonStyle}
            onClick={startNewAssessment}
          >
            Start New Assessment
          </button>

        </section>
      )}

      {/* Recommendations */}

      {page === "recommendations" && (
        <Recommendations
          recommendations={recommendations}
          onNavigate={onNavigate}
        />
      )}

      {/* History */}

      {page === "history" && (
        <section className="space-y-4">

          <h2 className="text-xl font-bold">
            Self-Assessment History
          </h2>

          {!store.history.length && (
            <p>No saved assessments yet.</p>
          )}

          {store.history.map((attempt) => (
            <article
              key={attempt.id}
              className="border rounded-lg p-4 space-y-3"
            >

              <h3 className="font-semibold">
                {new Date(
                  attempt.createdAt
                ).toLocaleString()}
              </h3>

              <p>
                Answered YES:{" "}
                {attempt.progress.yes}
                {" / "}
                {attempt.progress.total}
              </p>

              <p>
                Needs review:{" "}
                {attempt.progress.no}
              </p>

              <p>
                Self-reported readiness:{" "}
                {attempt.progress.readiness}%
              </p>

              <button
                className={buttonStyle}
                onClick={() => {
                  setHistoryItem(attempt);
                  setPage("results");
                }}
              >
                View Results
              </button>

            </article>
          ))}

        </section>
      )}

      <footer className="border-t pt-4 text-sm text-slate-500">

        <p>
          This is an educational self-assessment
          tool based on the supplied TESDA guide.
          It is not an official competency
          assessment or certification.
        </p>

        <p className="mt-2">
          Asterisks are retained from the
          original source. No special scoring
          weight is assigned to them.
        </p>

      </footer>

    </div>
  );
}

export function ProgressSummary({ progress }) {
  const values = [
    ["Total Criteria", progress.total],
    ["Answered YES", progress.yes],
    ["Answered NO", progress.no],
    ["Unanswered", progress.unanswered],
  ];

  return (
    <section className="border rounded-lg p-4 space-y-4">

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {values.map(([label, value]) => (
          <div
            key={label}
            className="border rounded-lg p-3"
          >
            <p className="text-sm text-slate-500">
              {label}
            </p>

            <p className="text-2xl font-bold">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div>
        <p>
          Assessment Completion:{" "}
          {progress.completion}%
        </p>

        <progress
          className="w-full"
          value={progress.completion}
          max={100}
        />
      </div>

      <div>
        <p>
          Self-Reported Readiness:{" "}
          {progress.readiness}%
        </p>

        <progress
          className="w-full"
          value={progress.readiness}
          max={100}
        />

        <p className="text-xs text-slate-500">
          Percentage of all criteria answered YES.
        </p>
      </div>

    </section>
  );
}

export function UnitSummary({ answers }) {
  const units = getUnitProgress(answers);

  return (
    <div className="space-y-3">

      {units.map((unit) => (
        <article
          key={unit.id}
          className="border rounded-lg p-4 space-y-2"
        >

          <h3 className="font-bold">
            {unit.title}
          </h3>

          <p>
            YES: {unit.yes} | NO: {unit.no}
            {" | "}
            Unanswered: {unit.unanswered}
          </p>

          <progress
            className="w-full"
            value={unit.yes}
            max={unit.total}
          />

          <p className="text-sm">
            Self-reported readiness:{" "}
            {unit.readiness}%
          </p>

        </article>
      ))}

    </div>
  );
}

function Recommendations({
  recommendations,
  onNavigate,
}) {
  return (
    <section className="space-y-4">

      <h2 className="text-xl font-bold">
        Recommended Learning Activities
      </h2>

      {!recommendations.length && (
        <p>
          No criteria are currently marked NO.
          Complete your self-assessment to
          identify learning needs.
        </p>
      )}

      {recommendations.map((item) => (
        <article
          key={item.title}
          className="border rounded-lg p-4 space-y-3"
        >

          <h3 className="font-bold">
            {item.title}
          </h3>

          <p className="text-sm">
            {item.type === "skill"
              ? "Related practice content available"
              : "Additional learning content needed"}
          </p>

          <details>
            <summary className="cursor-pointer">
              Related competencies
              {" "}({item.criteria.length})
            </summary>

            <ul className="list-disc pl-5 mt-3 space-y-2">

              {item.criteria.map((criterion) => (
                <li
                  key={criterion.id}
                  className="text-sm"
                >
                  {criterion.text}
                </li>
              ))}

            </ul>
          </details>

          {item.type === "skill" && onNavigate && (
            <button
              className={`${buttonStyle} bg-blue-600 text-white`}
              onClick={() =>
                onNavigate("Practice")
              }
            >
              Open Skills Practice
            </button>
          )}

          <p className="text-xs text-slate-500">
            Related activities may only cover
            part of the competency.
          </p>

        </article>
      ))}

    </section>
  );
}
