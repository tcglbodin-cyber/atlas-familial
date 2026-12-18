const DB = 'atlas-familial-local';
async function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function readLocalFile(scope) {
  try { const db = await database(); return await new Promise((resolve, reject) => { const tx = db.transaction('files'); const request = tx.objectStore('files').get(scope); request.onsuccess = () => { resolve(request.result || null); db.close(); }; request.onerror = () => { reject(request.error); db.close(); }; }); } catch { return null; }
}
export async function storeLocalFile(value, scope) {
  const db = await database();
  return new Promise((resolve, reject) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(value, scope); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => { db.close(); reject(tx.error); }; });
}
export async function forgetLocalFile(scope) {
  const db = await database();
  return new Promise((resolve, reject) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').delete(scope); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => { db.close(); reject(tx.error); }; });
}
