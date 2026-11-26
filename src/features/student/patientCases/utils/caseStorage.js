
const DB_NAME = "CareBridgePatientCases";
const DB_VERSION = 1;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DB_NAME,
      DB_VERSION
    );

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("cases")) {
        db.createObjectStore("cases", {
          keyPath: "id",
        });
      }

      if (!db.objectStoreNames.contains("history")) {
        db.createObjectStore("history", {
          keyPath: "id",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () => reject(request.error);
  });
}

async function execute(storeName, mode, action) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);

    let result;

    transaction.oncomplete = () => {
      db.close();
      resolve(result);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(
        transaction.error || new Error("Transaction aborted")
      );
    };

    try {
      const request = action(store);

      request.onsuccess = () => {
        result = request.result;
      };
    } catch (error) {
      transaction.abort();
      reject(error);
    }
  });
}

export function saveCase(patientCase) {
  return execute("cases", "readwrite", (store) =>
    store.put(patientCase)
  );
}

export function getCases() {
  return execute("cases", "readonly", (store) =>
    store.getAll()
  );
}

export function deleteCase(id) {
  return execute("cases", "readwrite", (store) =>
    store.delete(id)
  );
}

export function saveHistory(record) {
  return execute("history", "readwrite", (store) =>
    store.put(record)
  );
}

export function getHistory() {
  return execute("history", "readonly", (store) =>
    store.getAll()
  );
}
