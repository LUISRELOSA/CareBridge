
import { useEffect, useState } from "react";

import { extractPDF } from "./utils/pdfExtractor";
import { parseCases } from "./utils/caseParser";

import {
  classifyCase,
  categories,
} from "./utils/caseClassifier";

import {
  saveCase,
  getCases,
  deleteCase,
  saveHistory,
  getHistory,
} from "./utils/caseStorage";

const fields = [
  ["title", "Case Title"],
  ["name", "Client Name"],
  ["age", "Age"],
  ["gender", "Gender"],
  ["birthdate", "Birthdate"],
  ["allergies", "Allergies"],
  ["healthConcern", "Health Concern"],
  ["physician", "Attending Physician"],
];

const textFields = [
  ["scenario", "Scenario"],
  ["responsibilities", "Caregiver Responsibilities"],
  ["employerExpectations", "Employer Expectations"],
  ["medications", "Physician's Orders"],
  ["caregiverProfile", "Caregiver Profile"],
  ["interventions", "Reference Interventions"],
];

const buttonStyle =
  "border rounded-lg px-4 py-2 disabled:opacity-40";

export default function PatientCases() {
  const [page, setPage] = useState("library");

  const [cases, setCases] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [history, setHistory] = useState([]);

  const [selectedCase, setSelectedCase] = useState(null);
  const [usedCases, setUsedCases] = useState([]);
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [avoidRepeats, setAvoidRepeats] = useState(true);
  const [search, setSearch] = useState("");

  const [assessment, setAssessment] = useState(false);
  const [answer, setAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    try {
      setCases(await getCases());
      setHistory(await getHistory());
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function navigate(destination) {
    setPage(destination);
    setMessage("");
  }

  // Import one or multiple PDFs.
  async function handleUpload(event) {
    const files = Array.from(event.target.files || []);

    event.target.value = "";

    if (!files.length) return;

    setBusy(true);
    setMessage("");

    const imported = [];
    const errors = [];

    for (const file of files) {
      try {
        const result = await extractPDF(file);

        const parsed = parseCases(
          result.text,
          file.name
        );

        imported.push(
          ...parsed.map(classifyCase)
        );
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    }

    setDrafts((previous) => [
      ...previous,
      ...imported,
    ]);

    setPage("review");

    setMessage(
      `${imported.length} cases detected. ` +
      errors.join(" ")
    );

    setBusy(false);
  }

  function updateDraft(id, field, value) {
    setDrafts((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  async function approveCase(item) {
    if (!item.title.trim() || !item.scenario.trim()) {
      setMessage("Case title and scenario are required.");
      return;
    }

    const duplicate = cases.some(
      (saved) =>
        saved.id !== item.id &&
        saved.title.trim().toLowerCase() ===
          item.title.trim().toLowerCase() &&
        saved.scenario.trim() === item.scenario.trim()
    );

    if (
      duplicate &&
      !window.confirm("Possible duplicate. Save anyway?")
    ) {
      return;
    }

    try {
      await saveCase({
        ...item,
        approved: true,
        updatedAt: new Date().toISOString(),
      });

      setDrafts((previous) =>
        previous.filter((draft) => draft.id !== item.id)
      );

      await loadData();
      setMessage("Patient case saved.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function removeCase(id) {
    if (!window.confirm("Delete this patient case?")) return;

    try {
      await deleteCase(id);
      await loadData();
      setMessage("Case deleted.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  function editCase(item) {
    setDrafts((previous) => [
      ...previous.filter((draft) => draft.id !== item.id),
      { ...item },
    ]);

    navigate("review");
  }

  function openCase(item, isAssessment = false) {
    setSelectedCase(item);
    setAssessment(isAssessment);
    setAnswer("");
    setSubmitted(false);
    navigate("view");
  }

 

function randomCase() {
  // Check if there are saved cases.
  if (cases.length === 0) {
    setMessage(
      "No saved patient cases. Import and approve cases first."
    );
    return;
  }

  // Normalize filter values.
  const normalize = (value) =>
    String(value ?? "").trim().toLowerCase();

  // Filter approved patient cases.
  const matchingCases = cases.filter((item) => {
    const categoryMatches =
      normalize(category) === "all" ||
      normalize(item.category) === normalize(category);

    const difficultyMatches =
      normalize(difficulty) === "all" ||
      normalize(item.difficulty) === normalize(difficulty);

    return (
      item.approved === true &&
      categoryMatches &&
      difficultyMatches
    );
  });

  if (matchingCases.length === 0) {
    setMessage("No approved cases match your selected filters.");
    return;
  }

  // Exclude previously selected cases.
  let available = avoidRepeats
    ? matchingCases.filter(
        (item) => !usedCases.includes(item.id)
      )
    : matchingCases;

  let nextHistory = usedCases;

  // Automatically reset matching cases when exhausted.
  if (available.length === 0) {
    const matchingIds = matchingCases.map(
      (item) => item.id
    );

    nextHistory = usedCases.filter(
      (id) => !matchingIds.includes(id)
    );

    available = matchingCases;
  }

  // Randomly select a patient case.
  const randomIndex = Math.floor(
    Math.random() * available.length
  );

  const selected = available[randomIndex];

  // Update draw history.
  setUsedCases([
    ...new Set([...nextHistory, selected.id]),
  ]);

  // Open the selected case in assessment mode.
  openCase(selected, true);
}


  async function submitAssessment() {
    if (!answer.trim() || !selectedCase) return;

    try {
      await saveHistory({
        id: crypto.randomUUID(),
        caseId: selectedCase.id,
        title: selectedCase.title,
        studentAnswer: answer,
        referenceInterventions:
          selectedCase.interventions,
        submittedAt: new Date().toISOString(),
      });

      setSubmitted(true);
      await loadData();
      setMessage("Assessment submitted.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  const filteredCases = cases.filter((item) =>
    `${item.title} ${item.name} ${item.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="p-5 space-y-5">

      <header>
        <h1 className="text-2xl font-bold">
          Patient Case Simulator
        </h1>

        <p className="text-sm text-slate-500">
          CareBridge — Student Caregiver
        </p>

        <p className="text-sm mt-2">
          Use fictional or de-identified training cases only.
        </p>
      </header>

      {/* Navigation */}
      <nav className="flex flex-wrap gap-2">
        {[
          ["library", "Case Library"],
          ["upload", "Upload PDF"],
          ["review", `Review (${drafts.length})`],
          ["random", "Random Case"],
          ["history", "Case History"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => navigate(id)}
            className={`${buttonStyle} ${
              page === id
                ? "bg-blue-600 text-white"
                : ""
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {message && (
        <div
          role="status"
          className="border rounded-lg p-3"
        >
          {message}
        </div>
      )}

      {/* PDF Upload */}
      {page === "upload" && (
        <section className="border rounded-lg p-5 space-y-4">
          <h2 className="text-xl font-semibold">
            Import Patient Cases
          </h2>

          <p>
            Upload PDFs containing numbered case headings,
            scenarios and caregiving information.
          </p>

          <input
            type="file"
            accept=".pdf,application/pdf"
            multiple
            disabled={busy}
            onChange={handleUpload}
          />

          {busy && <p>Reading PDF files...</p>}
        </section>
      )}

      {/* Import Review */}
      {page === "review" && (
        <section className="space-y-5">

          <h2 className="text-xl font-semibold">
            Review Extracted Cases
          </h2>

          {!drafts.length && (
            <p>No cases awaiting review.</p>
          )}

          {drafts.map((item) => (
            <details
              key={item.id}
              className="border rounded-lg p-4"
            >
              <summary className="font-bold cursor-pointer">
                Case {item.caseNumber}: {item.title}
              </summary>

              <div className="mt-4 space-y-4">

                <p className="text-sm">
                  Source: {item.sourceFile}
                </p>

                <p className="text-sm text-amber-700">
                  Review all extracted information against
                  the source before approving.
                </p>

                {item.warnings.map((warning, index) => (
                  <p
                    key={index}
                    className="text-sm text-amber-700"
                  >
                    {warning}
                  </p>
                ))}

                {fields.map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="font-medium">
                      {label}
                    </span>

                    <input
                      className="border rounded w-full p-2 mt-1"
                      value={item[key] || ""}
                      onChange={(event) =>
                        updateDraft(
                          item.id,
                          key,
                          event.target.value
                        )
                      }
                    />
                  </label>
                ))}

                <label className="block">
                  Category
                  <select
                    className="border rounded w-full p-2"
                    value={item.category}
                    onChange={(event) =>
                      updateDraft(
                        item.id,
                        "category",
                        event.target.value
                      )
                    }
                  >
                    {categories.map((value) => (
                      <option key={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  Difficulty
                  <select
                    className="border rounded w-full p-2"
                    value={item.difficulty}
                    onChange={(event) =>
                      updateDraft(
                        item.id,
                        "difficulty",
                        event.target.value
                      )
                    }
                  >
                    {[
                      "Unassigned",
                      "Beginner",
                      "Moderate",
                      "Advanced",
                    ].map((value) => (
                      <option key={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>

                {textFields.map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="font-medium">
                      {label}
                    </span>

                    <textarea
                      rows={5}
                      className="border rounded w-full p-2 mt-1"
                      value={item[key] || ""}
                      onChange={(event) =>
                        updateDraft(
                          item.id,
                          key,
                          event.target.value
                        )
                      }
                    />
                  </label>
                ))}

                <details className="border rounded p-3">
                  <summary>Original extracted text</summary>

                  <pre className="whitespace-pre-wrap text-sm mt-3">
                    {item.originalText}
                  </pre>
                </details>

                <div className="flex flex-wrap gap-2">
                  <button
                    className={`${buttonStyle} bg-green-600 text-white`}
                    onClick={() => approveCase(item)}
                  >
                    Approve and Save
                  </button>

                  <button
                    className={buttonStyle}
                    onClick={() =>
                      setDrafts((previous) =>
                        previous.filter(
                          (draft) => draft.id !== item.id
                        )
                      )
                    }
                  >
                    Discard Draft
                  </button>
                </div>
              </div>
            </details>
          ))}
        </section>
      )}

      {/* Case Library */}
      {page === "library" && (
        <section className="space-y-4">

          <h2 className="text-xl font-semibold">
            Case Library ({cases.length})
          </h2>

          <input
            placeholder="Search patient cases..."
            className="border rounded-lg w-full p-3"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          {!filteredCases.length && (
            <p>No matching saved cases.</p>
          )}

          {filteredCases.map((item) => (
            <article
              key={item.id}
              className="border rounded-lg p-4 space-y-3"
            >
              <h3 className="font-bold">
                Case {item.caseNumber}: {item.title}
              </h3>

              <p>{item.name}</p>

              <p className="text-sm">
                {item.age} years old | {item.gender}
              </p>

              <p className="text-sm text-slate-500">
                {item.category} | {item.difficulty}
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  className={buttonStyle}
                  onClick={() => openCase(item)}
                >
                  Study Case
                </button>

                <button
                  className={buttonStyle}
                  onClick={() => openCase(item, true)}
                >
                  Assessment
                </button>

                <button
                  className={buttonStyle}
                  onClick={() => editCase(item)}
                >
                  Edit
                </button>

                <button
                  className={`${buttonStyle} text-red-600`}
                  onClick={() => removeCase(item.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Random Case Generator */}
      {page === "random" && (
        <section className="border rounded-lg p-5 space-y-4">

          <h2 className="text-xl font-semibold">
            Random Patient Case
          </h2>

          <label className="block">
            Category
            <select
              className="border rounded w-full p-2"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value)
              }
            >
              {["All", ...categories].map((value) => (
                <option key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            Difficulty
            <select
              className="border rounded w-full p-2"
              value={difficulty}
              onChange={(event) =>
                setDifficulty(event.target.value)
              }
            >
              {[
                "All",
                "Unassigned",
                "Beginner",
                "Moderate",
                "Advanced",
              ].map((value) => (
                <option key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={avoidRepeats}
              onChange={(event) =>
                setAvoidRepeats(event.target.checked)
              }
            />
            Avoid repeating patient cases
          </label>

          <button
            onClick={randomCase}
            className={`${buttonStyle} bg-blue-600 text-white`}
          >
            Draw Random Case
          </button>

          <button
            className={buttonStyle}
            onClick={() => {
              setUsedCases([]);
              setMessage("Draw history reset.");
            }}
          >
            Reset Draw History
          </button>

        </section>
      )}

      {/* Case Study / Assessment */}
      {page === "view" && selectedCase && (
        <section className="space-y-5">

          <h2 className="text-xl font-bold">
            {selectedCase.title}
          </h2>

          <p>
            {assessment ? "Assessment Mode" : "Study Mode"}
          </p>

          <div className="border rounded-lg p-4 space-y-2">
            {fields
              .filter(([key]) => key !== "title")
              .map(([key, label]) => (
                <p key={key}>
                  <strong>{label}: </strong>
                  {selectedCase[key] || "Not specified"}
                </p>
              ))}
          </div>

          {textFields
            .filter(
              ([key]) =>
                key !== "interventions" ||
                !assessment ||
                submitted
            )
            .map(([key, label]) => (
              <article
                key={key}
                className="border rounded-lg p-4"
              >
                <h3 className="font-bold mb-2">
                  {label}
                </h3>

                <p className="whitespace-pre-wrap">
                  {selectedCase[key] || "Not specified"}
                </p>
              </article>
            ))}

          {assessment && (
            <div className="border rounded-lg p-4 space-y-3">

              <h3 className="font-bold">
                Your Proposed Care Plan
              </h3>

              <p className="text-sm">
                Identify the client's needs, appropriate
                caregiving interventions, safety precautions
                and reporting requirements.
              </p>

              <textarea
                className="border rounded-lg w-full p-3"
                rows={10}
                value={answer}
                disabled={submitted}
                onChange={(event) =>
                  setAnswer(event.target.value)
                }
                placeholder="Write your care plan here..."
              />

              {!submitted ? (
                <button
                  className={`${buttonStyle} bg-green-600 text-white`}
                  disabled={!answer.trim()}
                  onClick={submitAssessment}
                >
                  Submit Assessment
                </button>
              ) : (
                <p className="text-green-700">
                  Assessment saved. Compare your response
                  with the reference interventions above.
                  Instructor review is required.
                </p>
              )}
            </div>
          )}

          <button
            className={buttonStyle}
            onClick={() => navigate("library")}
          >
            Back to Library
          </button>

        </section>
      )}

      {/* Assessment History */}
      {page === "history" && (
        <section className="space-y-4">

          <h2 className="text-xl font-semibold">
            Assessment History
          </h2>

          {!history.length && (
            <p>No completed assessments yet.</p>
          )}

          {[...history]
            .sort((a, b) =>
              b.submittedAt.localeCompare(a.submittedAt)
            )
            .map((record) => (
              <details
                key={record.id}
                className="border rounded-lg p-4"
              >
                <summary className="font-bold">
                  {record.title}
                </summary>

                <p className="text-sm text-slate-500 mt-2">
                  {new Date(
                    record.submittedAt
                  ).toLocaleString()}
                </p>

                <h3 className="font-semibold mt-4">
                  Your Response
                </h3>

                <p className="whitespace-pre-wrap">
                  {record.studentAnswer}
                </p>

                <h3 className="font-semibold mt-4">
                  Reference Interventions
                </h3>

                <p className="whitespace-pre-wrap">
                  {record.referenceInterventions}
                </p>
              </details>
            ))}
        </section>
      )}
    </div>
  );
}
