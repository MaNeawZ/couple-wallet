import { parseSlip, type SlipResult } from "./parser";
export interface OcrAdapter {
  read(
    file: File,
    onProgress: (n: number) => void,
    signal: AbortSignal,
  ): Promise<SlipResult>;
}
export async function sha256(data: Blob | string) {
  const bytes =
    typeof data === "string"
      ? new TextEncoder().encode(data)
      : await data.arrayBuffer();
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
export const browserOcr: OcrAdapter = {
  async read(file, onProgress, signal) {
    const [{ createWorker }, { default: jsQR }] = await Promise.all([
      import("tesseract.js"),
      import("jsqr"),
    ]);
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const qr = jsQR(pixels.data, pixels.width, pixels.height)?.data;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray =
        (pixels.data[i] * 0.299 +
          pixels.data[i + 1] * 0.587 +
          pixels.data[i + 2] * 0.114 -
          128) *
          1.3 +
        128;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
    }
    ctx.putImageData(pixels, 0, 0);
    const worker = await createWorker("tha+eng", 1, {
      logger: (m) => {
        if (m.status === "recognizing text") onProgress(m.progress);
      },
      cacheMethod: "write",
    });
    const cancel = () => {
      void worker.terminate();
    };
    signal.addEventListener("abort", cancel, { once: true });
    try {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const { data } = await worker.recognize(canvas);
      return parseSlip(data.text, data.confidence, qr);
    } finally {
      signal.removeEventListener("abort", cancel);
      await worker.terminate().catch(() => {});
      canvas.width = 0;
      canvas.height = 0;
    }
  },
};
