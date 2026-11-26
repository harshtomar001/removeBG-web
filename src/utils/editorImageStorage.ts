const DB_NAME = "bgremove-editor-session";
const STORE_NAME = "images";

function openImageDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Unable to open image storage"));
    });
}

export async function saveEditorImage(key: "selected" | "processed", image: Blob | null): Promise<void> {
    try {
        const db = await openImageDb();
        await new Promise<void>((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readwrite");
            const store = transaction.objectStore(STORE_NAME);
            if (image) store.put(image, key); else store.delete(key);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error ?? new Error("Unable to save image"));
            transaction.onabort = () => reject(transaction.error ?? new Error("Image save was cancelled"));
        });
        db.close();
    } catch (error) {
        console.warn("Editor image could not be saved for this session:", error);
    }
}

export async function loadEditorImages(): Promise<{ selected: File | null; processed: Blob | null }> {
    const db = await openImageDb();
    const read = <T,>(key: string) => new Promise<T | null>((resolve, reject) => {
        const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(key);
        request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
        request.onerror = () => reject(request.error ?? new Error("Unable to read editor image"));
    });
    try {
        const [selected, processed] = await Promise.all([read<File>("selected"), read<Blob>("processed")]);
        return { selected, processed };
    } finally {
        db.close();
    }
}
