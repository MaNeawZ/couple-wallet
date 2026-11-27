import { put, get, del } from "@vercel/blob";
export interface StorageAdapter {
  upload(path: string, data: Buffer, contentType: string): Promise<string>;
  read(path: string): Promise<ReadableStream<Uint8Array> | null>;
  remove(path: string): Promise<void>;
}
export const storage: StorageAdapter = {
  async upload(path, data, contentType) {
    const blob = await put(path, data, {
      access: "private",
      contentType,
      addRandomSuffix: true,
    });
    return blob.pathname;
  },
  async read(path) {
    const result = await get(path, { access: "private" });
    return result?.stream || null;
  },
  async remove(path) {
    await del(path);
  },
};
