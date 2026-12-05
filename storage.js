
/*
 * AI STUDIO - SHARED STORAGE
 * Penyimpanan bersama AI Image Studio dan AI Video Studio.
 * Tanpa API Key dan tanpa server.
 */

const AIStudioStorage = (() => {
  const PREFIX = "ai_studio_";
  const DB_NAME = "AIStudioDatabase";
  const DB_VERSION = 1;
  const STORE_NAME = "character_references";

  // Penyimpanan pengaturan dan profil.
  function save(key, value) {
    try {
      localStorage.setItem(
        PREFIX + key,
        JSON.stringify(value)
      );
      return true;
    } catch (error) {
      console.error("Gagal menyimpan data:", error);
      return false;
    }
  }

  function load(key, fallback = null) {
    try {
      const value = localStorage.getItem(PREFIX + key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error("Gagal membaca data:", error);
      return fallback;
    }
  }

  function remove(key) {
    localStorage.removeItem(PREFIX + key);
  }

  // Membuka database foto.
  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("Browser tidak mendukung IndexedDB."));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, {
            keyPath: "id"
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Menyimpan foto referensi karakter.
  async function saveReference(file) {
    if (!(file instanceof Blob)) {
      throw new Error("File foto tidak valid.");
    }

    if (!file.type.startsWith("image/")) {
      throw new Error("File harus berupa gambar.");
    }

    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(
        STORE_NAME,
        "readwrite"
      );

      const store = transaction.objectStore(STORE_NAME);

      const reference = {
        id: "character-reference-" + Date.now(),
        name: file.name || "Referensi Karakter",
        type: file.type,
        size: file.size,
        createdAt: new Date().toISOString(),
        image: file
      };

      store.put(reference);

      transaction.oncomplete = () => {
        db.close();
        resolve(reference.id);
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };
    });
  }

  // Mengambil semua foto referensi.
  async function getReferences() {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(
        STORE_NAME,
        "readonly"
      );

      const request = transaction
        .objectStore(STORE_NAME)
        .getAll();

      request.onsuccess = () => {
        db.close();
        resolve(request.result);
      };

      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  }

  // Menghapus foto referensi berdasarkan ID.
  async function deleteReference(id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(
        STORE_NAME,
        "readwrite"
      );

      transaction.objectStore(STORE_NAME).delete(id);

      transaction.oncomplete = () => {
        db.close();
        resolve(true);
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };
    });
  }

  return {
    save,
    load,
    remove,
    saveReference,
    getReferences,
    deleteReference
  };
})();

// Akses bersama dari kedua aplikasi.
if (typeof window !== "undefined") {
  window.AIStudioStorage = AIStudioStorage;
}
