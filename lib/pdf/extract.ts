import { extractText } from "unpdf";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function extractTextFromPdfBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<string> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (bytes.byteLength === 0) {
    throw new Error("Uploaded PDF file is empty.");
  }

  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new Error("PDF exceeds the 10 MB upload limit.");
  }

  // Basic PDF magic header verification (%PDF-)
  const header = new TextDecoder("ascii").decode(bytes.slice(0, 5));
  if (!header.startsWith("%PDF")) {
    throw new Error("Invalid PDF file format. Please upload a valid .pdf document.");
  }

  try {
    const result = await extractText(bytes, { mergePages: true });
    const rawText = Array.isArray(result.text)
      ? result.text.join("\n\n")
      : String(result.text ?? "");

    const cleaned = rawText
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (cleaned.length < 20) {
      throw new Error(
        "Could not extract readable text from this PDF (it may be a scanned image). Please paste the SOW text directly."
      );
    }

    return cleaned;
  } catch (err) {
    if (err instanceof Error && err.message.includes("Could not extract")) {
      throw err;
    }
    throw new Error(
      `Failed to parse PDF document: ${err instanceof Error ? err.message : "Unknown error"}`
    );
  }
}
