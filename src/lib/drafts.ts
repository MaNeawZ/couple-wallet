import Dexie, { type Table } from "dexie";
import { clearSharedImages } from "./share-inbox";
export type Draft = {
  id: string;
  userId: string;
  payload: Record<string, unknown>;
  createdAt: number;
};
class DraftDatabase extends Dexie {
  drafts!: Table<Draft, string>;
  constructor() {
    super("couple-wallet-private-drafts");
    this.version(1).stores({ drafts: "id,userId,createdAt" });
  }
}
export const drafts = new DraftDatabase();
export async function clearLocalData() {
  await drafts.drafts.clear();
  await clearSharedImages();
  sessionStorage.clear();
  localStorage.removeItem("couple-wallet-user");
}
