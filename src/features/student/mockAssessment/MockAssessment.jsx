
import {
  useState,
  useEffect,
  useCallback,
} from "react";

import PracticeSession from "../simulator/PracticeSession";

import {
  getCases,
} from "../patientCases/utils/caseStorage";

import {
  suggestSkills,
  buildStationPlan,
  getAvailableSkills,
} from "./utils/skillMapper";

import {
  loadAssessmentStore,
  saveAssessmentStore,
} from "./utils/assessmentStorage";

const button =
  "border rounded-lg px-4 py-2 disabled:opacity-40";

function createId() {
  return globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

export default function MockAssessment() {
  const [store, setStore] = useState(
    loadAssessmentStore
  );

  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] =
    useState(null);

  const [selectedSkills, setSelectedSkills] =
    useState([]);

  const [confirmed, setConfirmed] =
    useState(false);

  const [usedCases, setUsedCases] =
    useState([]);

  const [message, setMessage] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [result, setResult] =
    useState(null);

  const session = store.session;

  const availableSkills =
    getAvailableSkills();

  async function refreshCases() {
    setLoading(true);

    try {
      const data = await getCases();

      setCases(
        data.filter(
          (item) => item.approved === true
        )
      );

      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshCases();
  }, []);

  useEffect(() => {
    try {
      saveAssessmentStore(store);
    } catch {
      setMessage(
        "Unable to save assessment locally."
      );
    }
  }, [store]);

  function chooseCase(patientCase) {
    setSelectedCase(patientCase);

    setSelectedSkills(
      suggestSkills(patientCase).map(
        (skill) => skill.id
      )
    );

    setConfirmed(false);
    setResult(null);
  }

  function randomCase() {
    if (!cases.length) {
      setMessage(
        "Import and approve patient cases first."
      );

      return;
    }

    let pool = cases.filter(
      (item) => !usedCases.includes(item.id)
    );

    let history = usedCases;

    if (!pool.length) {
      pool = cases;
      history = [];
    }

    const item =
      pool[
        Math.floor(
          Math.random() * pool.length
        )
      ];

    setUsedCases([
      ...history,
      item.id,
    ]);

    chooseCase(item);
  }

  function toggleSkill(id) {
    setConfirmed(false);

    setSelectedSkills((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : [...old, id]
    );
  }

  function startAssessment() {
    if (
      !selectedCase ||
      !selectedSkills.length ||
      !confirmed
    ) return;

    const plan = buildStationPlan(
      selectedSkills
    );

    if (!plan.length) return;

    // Save a snapshot of the case and
    // selected skills for this attempt.
    const snapshot = JSON.parse(
      JSON.stringify({
        patientCase: selectedCase,
        plan,
      })
    );

    setStore((old) => ({
      ...old,

      session: {
        id: createId(),

        patientCase:
          snapshot.patientCase,

        plan: snapshot.plan,

        stationIndex: 0,

        stage: "familiarization",

        startedAt: null,

        stationSession: null,

        stationResults: [],
      },
    }));
  }

  function startStation() {
    setStore((old) => {
      const current = old.session;

      if (!current) return old;

      if (
        !["familiarization", "transition"]
          .includes(current.stage)
      ) return old;

      const station =
        current.plan[
          current.stationIndex
        ];

      if (!station) return old;

      const now = Date.now();

      return {
        ...old,

        session: {
          ...current,

          startedAt:
            current.startedAt || now,

          stage: "station",

          stationSession: {
            id: createId(),

            stationId: station.id,

            skillIds:
              station.skills.map(
                (skill) => skill.id
              ),

            startedAt: now,

            deadline:
              now +
              station.minutes * 60000,

            answers: {},
          },
        },
      };
    });
  }

  function answerStep(id, value) {
    setStore((old) => {
      const current = old.session;

      const active =
        current?.stationSession;

      if (
        !active ||
        current.stage !== "station" ||
        Date.now() >= active.deadline
      ) return old;

      const answers = {
        ...active.answers,
      };

      if (value) {
        answers[id] = value;
      } else {
        delete answers[id];
      }

      return {
        ...old,

        session: {
          ...current,

          stationSession: {
            ...active,
            answers,
          },
        },
      };
    });
  }

  const activeStationId =
    session?.stationSession?.id;

  const finishStation = useCallback(() => {
    setStore((old) => {
      const current = old.session;

      const active =
        current?.stationSession;

      if (
        !active ||
        current.stage !== "station" ||
        active.id !== activeStationId
      ) return old;

      const station =
        current.plan[
          current.stationIndex
        ];

      const steps =
        station.skills.flatMap(
          (skill) =>
            skill.sections.flatMap(
              (section) => section.steps
            )
        );

      const done = steps.filter(
        (step) =>
          active.answers[step.id] ===
          "done"
      ).length;

      const na = steps.filter(
        (step) =>
          active.answers[step.id] ===
          "na"
      ).length;

      const stationResult = {
        ...active,

        title: station.title,

        finishedAt: Date.now(),

        done,
        na,

        missed:
          steps.length - done - na,

        total: steps.length,
      };

      const stationResults = [
        ...current.stationResults,
        stationResult,
      ];

      const isLast =
        current.stationIndex ===
        current.plan.length - 1;

      return {
        ...old,

        session: {
          ...current,

          stationResults,

          stationSession: null,

          stationIndex: isLast
            ? current.stationIndex
            : current.stationIndex + 1,

          stage: isLast
            ? "complete"
            : "transition",
        },
      };
    });
  }, [activeStationId]);

  function finishAssessment() {
    if (
      !session ||
      session.stage !== "complete"
    ) return;

    const completed = {
      ...session,
      finishedAt: Date.now(),
    };

    setStore((old) => {
      if (
        old.session?.id !== completed.id ||
        old.session.stage !== "complete"
      ) return old;

      return {
        session: null,

        history: [
          completed,
          ...old.history,
        ],
      };
    });

    setResult(completed);

    setSelectedCase(null);
    setSelectedSkills([]);
    setConfirmed(false);
  }

  function discardAssessment() {
    if (
      !window.confirm(
        "Discard this mock assessment?"
      )
    ) return;

    setStore((old) => ({
      ...old,
      session: null,
    }));

    setSelectedCase(null);
    setSelectedSkills([]);
    setConfirmed(false);
  }

  const totalMinutes =
    buildStationPlan(selectedSkills)
      .reduce(
        (sum, station) =>
          sum + station.minutes,
        0
      );

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-5">

      <header>
        <h1 className="text-2xl font-bold">
          Mock Practical Assessment
        </h1>

        <p className="text-sm text-slate-500">
          Standard Simulation
        </p>

        <p className="text-sm mt-2">
          Educational practice only.
          Instructor validation and supervised
          skills demonstration are required.
        </p>
      </header>

      {message && (
        <p role="status">
          {message}
        </p>
      )}

      {/* Saved results */}
      {!session && result && (
        <AssessmentSummary
          attempt={result}
          onBack={() => setResult(null)}
        />
      )}

      {/* Assessment setup */}
      {!session && !result && (
        <section className="space-y-4">

          <div className="border rounded-lg p-4 space-y-3">

            <h2 className="font-bold">
              Select Patient Case
            </h2>

            <button
              className={button}
              onClick={refreshCases}
              disabled={loading}
            >
              Refresh Case Library
            </button>

            <p>
              Available cases: {cases.length}
            </p>

            <select
              className="border rounded p-3 w-full"
              value={selectedCase?.id || ""}
              onChange={(event) => {
                const item = cases.find(
                  (c) =>
                    c.id === event.target.value
                );

                if (item) {
                  chooseCase(item);
                } else {
                  setSelectedCase(null);
                  setSelectedSkills([]);
                  setConfirmed(false);
                }
              }}
            >
              <option value="">
                Choose patient case
              </option>

              {cases.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.title}
                </option>
              ))}
            </select>

            <button
              className={`${button} bg-blue-600 text-white`}
              onClick={randomCase}
              disabled={!cases.length}
            >
              Draw Random Case
            </button>

          </div>

          {selectedCase && (
            <>
              <PatientReference
                patient={selectedCase}
              />

              <section className="border rounded-lg p-4 space-y-3">

                <h2 className="font-bold">
                  Confirm Skill Assignments
                </h2>

                <p className="text-sm">
                  Suggested skills are based
                  on keyword matching.
                  Review and correct these
                  assignments before starting.
                </p>

                {availableSkills.map(
                  (skill) => (
                    <label
                      key={skill.id}
                      className="flex gap-3 items-center border rounded p-3"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSkills.includes(
                          skill.id
                        )}
                        onChange={() =>
                          toggleSkill(skill.id)
                        }
                      />

                      <span>
                        {skill.title}
                        <small className="block text-slate-500">
                          Station {skill.stationId}
                        </small>
                      </span>
                    </label>
                  )
                )}

                <label className="flex gap-3">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) =>
                      setConfirmed(
                        event.target.checked
                      )
                    }
                  />

                  <span>
                    I have reviewed the
                    selected skills for this
                    training scenario.
                  </span>
                </label>

                <p>
                  Selected skills:{" "}
                  {selectedSkills.length}
                </p>

                <p>
                  Total station time:{" "}
                  {totalMinutes} minutes
                </p>

                <button
                  className={`${button} bg-green-600 text-white`}
                  onClick={startAssessment}
                  disabled={
                    !confirmed ||
                    !selectedSkills.length
                  }
                >
                  Begin Mock Assessment
                </button>

              </section>
            </>
          )}

          <section className="space-y-3">
            <h2 className="font-bold">
              Mock Assessment History
            </h2>

            {!store.history.length && (
              <p>No completed attempts yet.</p>
            )}

            {store.history.map((attempt) => (
              <button
                key={attempt.id}
                className="border rounded-lg p-3 text-left w-full"
                onClick={() =>
                  setResult(attempt)
                }
              >
                <strong>
                  {attempt.patientCase.title}
                </strong>

                <p className="text-sm">
                  {new Date(
                    attempt.finishedAt
                  ).toLocaleString()}
                </p>

                <p>
                  {attempt.stationResults.length}
                  {" "}stations completed
                </p>
              </button>
            ))}
          </section>

        </section>
      )}

      {/* Patient familiarization */}
      {session?.stage === "familiarization" && (
        <section className="space-y-4">

          <h2 className="text-xl font-bold">
            Case Familiarization
          </h2>

          <PatientReference
            patient={session.patientCase}
          />

          <h3 className="font-semibold">
            Assigned Stations
          </h3>

          {session.plan.map((station) => (
            <div
              key={station.id}
              className="border rounded p-3"
            >
              <strong>
                Station {station.id}:{" "}
                {station.title}
              </strong>

              <p>
                {station.minutes} minutes
              </p>

              {station.skills.map((skill) => (
                <p key={skill.id}>
                  {skill.title}
                </p>
              ))}
            </div>
          ))}

          <button
            className={`${button} bg-blue-600 text-white`}
            onClick={startStation}
          >
            Start First Station
          </button>

          <button
            className={button}
            onClick={discardAssessment}
          >
            Cancel
          </button>

        </section>
      )}

      {/* Active assessment station */}
      {session?.stage === "station" && (
        <section className="space-y-4">

          <p className="font-bold">
            Station Progress:{" "}
            {session.stationIndex + 1}
            {" / "}
            {session.plan.length}
          </p>

          <progress
            className="w-full"
            value={
              session.stationResults.length
            }
            max={session.plan.length}
          />

          <details className="border rounded-lg p-3">
            <summary>
              View Patient Information
            </summary>

            <PatientReference
              patient={session.patientCase}
            />
          </details>

          <PracticeSession
            key={
              session.stationSession.id
            }
            session={
              session.stationSession
            }
            station={
              session.plan[
                session.stationIndex
              ]
            }
            skills={
              session.plan[
                session.stationIndex
              ].skills
            }
            onAnswer={answerStep}
            onFinish={finishStation}
            onCancel={discardAssessment}
          />

        </section>
      )}

      {/* Transition between stations */}
      {session?.stage === "transition" && (
        <section className="border rounded-lg p-5 space-y-3">

          <h2 className="text-xl font-bold">
            Station Completed
          </h2>

          <p>
            Next station:
          </p>

          <strong>
            {
              session.plan[
                session.stationIndex
              ].title
            }
          </strong>

          <p>
            {
              session.plan[
                session.stationIndex
              ].minutes
            }{" "}minutes
          </p>

          <button
            className={`${button} bg-blue-600 text-white`}
            onClick={startStation}
          >
            Start Next Station
          </button>

          <button
            className={button}
            onClick={discardAssessment}
          >
            Discard Assessment
          </button>

        </section>
      )}

      {/* Finish assessment */}
      {session?.stage === "complete" && (
        <section className="border rounded-lg p-5 space-y-3">

          <h2 className="text-xl font-bold">
            All Assigned Stations Completed
          </h2>

          <p>
            Save your assessment to review
            the combined results.
          </p>

          <button
            className={`${button} bg-green-600 text-white`}
            onClick={finishAssessment}
          >
            Finish Assessment
          </button>

        </section>
      )}

    </div>
  );
}

function PatientReference({ patient }) {
  const sections = [
    ["Scenario", patient.scenario],
    [
      "Caregiver Responsibilities",
      patient.responsibilities,
    ],
    [
      "Employer Expectations",
      patient.employerExpectations,
    ],
    [
      "Physician's Orders",
      patient.medications,
    ],
    [
      "Caregiver Profile",
      patient.caregiverProfile,
    ],
  ];

  return (
    <div className="border rounded-lg p-4 space-y-4">

      <h2 className="text-lg font-bold">
        {patient.title}
      </h2>

      {[
        ["Client", patient.name],
        ["Age", patient.age],
        ["Gender", patient.gender],
        ["Birthdate", patient.birthdate],
        ["Allergies", patient.allergies],
        ["Health Concern", patient.healthConcern],
        ["Physician", patient.physician],
      ].map(([label, value]) => (
        <p key={label}>
          <strong>{label}: </strong>
          {value || "Not specified"}
        </p>
      ))}

      {sections.map(([label, value]) => (
        <div key={label}>
          <h3 className="font-bold">
            {label}
          </h3>

          <p className="whitespace-pre-wrap">
            {value || "Not specified"}
          </p>
        </div>
      ))}

    </div>
  );
}

function AssessmentSummary({
  attempt,
  onBack,
}) {
  const totals =
    attempt.stationResults.reduce(
      (sum, station) => ({
        done: sum.done + station.done,
        missed:
          sum.missed + station.missed,
        na: sum.na + station.na,
      }),
      { done: 0, missed: 0, na: 0 }
    );

  const applicable =
    totals.done + totals.missed;

  const completion = applicable
    ? Math.round(
        totals.done / applicable * 100
      )
    : null;

  return (
    <section className="space-y-4">

      <h2 className="text-xl font-bold">
        Mock Assessment Results
      </h2>

      <p>
        {attempt.patientCase.title}
      </p>

      <div className="grid grid-cols-2 gap-3">

        {[
          ["Completed", totals.done],
          ["Missed", totals.missed],
          ["Not Applicable", totals.na],
          [
            "Checklist Completion",
            completion === null
              ? "N/A"
              : `${completion}%`,
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="border rounded p-4"
          >
            <p>{label}</p>
            <strong className="text-2xl">
              {value}
            </strong>
          </div>
        ))}

      </div>

      {attempt.stationResults.map(
        (station) => (
          <div
            key={station.id}
            className="border rounded p-3"
          >
            <h3 className="font-bold">
              Station {station.stationId}
            </h3>

            <p>{station.title}</p>
            <p>Completed: {station.done}</p>
            <p>Missed: {station.missed}</p>
            <p>N/A: {station.na}</p>
          </div>
        )
      )}

      <details className="border rounded p-3">
        <summary>
          Patient Case Reference Interventions
        </summary>

        <p className="whitespace-pre-wrap mt-3">
          {
            attempt.patientCase.interventions
            || "Not specified"
          }
        </p>
      </details>

      <p className="text-sm text-slate-500">
        Checklist completion is not an official
        TESDA assessment grade or proof of
        clinical competency.
      </p>

      <button
        className={button}
        onClick={onBack}
      >
        Return to Setup
      </button>

    </section>
  );
}
