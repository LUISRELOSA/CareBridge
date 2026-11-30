
import * as pdfjs from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function extractPDF(file) {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please upload a PDF file.");
  }

  const buffer = await file.arrayBuffer();

  // Keep the loading task for proper cleanup.
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
  });

  const pages = [];

  try {
    const pdf = await loadingTask.promise;

    const totalPages = pdf.numPages;

    for (let number = 1; number <= totalPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();

      const rows = [];

      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;

        const x = item.transform[4];
        const y = item.transform[5];

        let row = rows.find(
          (row) => Math.abs(row.y - y) < 3
        );

        if (!row) {
          row = {
            y,
            items: [],
          };

          rows.push(row);
        }

        row.items.push({
          x,
          text: item.str,
        });
      }

      const text = rows
        .sort((a, b) => b.y - a.y)
        .map((row) =>
          row.items
            .sort((a, b) => a.x - b.x)
            .map((item) => item.text)
            .join(" ")
        )
        .join("\n");

      pages.push({
        number,
        text,
      });

      if (typeof page.cleanup === "function") {
        page.cleanup();
      }
    }

    const fullText = pages
      .map((page) => page.text)
      .join("\n");

    if (!fullText.trim()) {
      throw new Error(
        "No readable text found. Scanned PDFs require OCR."
      );
    }

    console.log("PDF filename:", file.name);
    console.log("Total pages:", totalPages);
    console.log("Extracted PDF text:", fullText);

    console.log("PDF EXTRACTION DEBUG:");
    console.log(fullText);

    return {
      fileName: file.name,
      totalPages,
      pages,
      text: fullText,
    };
  } finally {
    // Cleanup must not discard successfully extracted text.
    try {
      await loadingTask.destroy();
    } catch (error) {
      console.warn("PDF cleanup warning:", error);
    }
  }
}
