export type SharedImage = {
  id: string;
  userId: string;
  file: File;
  createdAt: number;
};
function openInbox(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("couple-wallet-share-inbox", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("images", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function readSharedImages(userId: string): Promise<SharedImage[]> {
  const db = await openInbox();
  try {
    return await new Promise((resolve, reject) => {
      const r = db.transaction("images").objectStore("images").getAll();
      r.onsuccess = () =>
        resolve(r.result.filter((i: SharedImage) => i.userId === userId));
      r.onerror = () => reject(r.error);
    });
  } finally {
    db.close();
  }
}
export async function clearSharedImages() {
  const db = await openInbox();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("images", "readwrite");
      tx.objectStore("images").clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
