
import * as pdfjs from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

function normalizeText(text) {
  return String(text || "")
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\u202F]/g, " ")
    .trim();
}

function buildRows(items, pageNumber) {
  const rows = [];

  const sorted = [...items].sort(
    (a, b) => b.y - a.y || a.x - b.x
  );

  for (const item of sorted) {
    let row = rows.find(
      (entry) => Math.abs(entry.y - item.y) <= 3
    );

    if (!row) {
      row = {
        page: pageNumber,
        y: item.y,
        items: [],
      };

      rows.push(row);
    }

    row.items.push(item);
  }

  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => {
      row.items.sort((a, b) => a.x - b.x);

      row.text = row.items
        .map((item) => item.text)
        .join(" ")
        .replace(/[ \t]+/g, " ")
        .trim();

      return row;
    });
}

export async function extractPDF(file) {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please upload a PDF file.");
  }

  const buffer = await file.arrayBuffer();

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
  });

  try {
    const pdf = await loadingTask.promise;

    const pages = [];
    const allRows = [];

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      const content = await page.getTextContent();

      const items = content.items
        .filter(
          (item) =>
            typeof item.str === "string" &&
            item.str.trim()
        )
        .map((item) => ({
          text: normalizeText(item.str),
          x: item.transform[4],
          y: item.transform[5],
          width: item.width || 0,
          height: item.height || 0,
          page: pageNumber,
        }));

      const rows = buildRows(items, pageNumber);

      pages.push({
        number: pageNumber,
        items,
        rows,
        text: rows
          .map((row) => row.text)
          .join("\n"),
      });

      allRows.push(...rows);

      if (typeof page.cleanup === "function") {
        page.cleanup();
      }
    }

    const fullText = allRows
      .map((row) => row.text)
      .join("\n");

    if (!fullText.trim()) {
      throw new Error(
        "No readable text found. Scanned PDFs require OCR."
      );
    }

    return {
      fileName: file.name,
      totalPages: pdf.numPages,
      pages,
      rows: allRows,
      text: fullText,
    };
  } finally {
    try {
      await loadingTask.destroy();
    } catch (error) {
      console.warn("PDF cleanup warning:", error);
    }
  }
}
