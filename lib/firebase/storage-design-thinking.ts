import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from "./app";

/**
 * Upload a design-thinking canvas image to Cloud Storage.
 *
 * Path: users/{userId}/design-thinking/{taskId}/{timestamp}_{sanitizedFilename}
 *
 * The timestamp prefix guarantees unique paths when the same filename is
 * uploaded more than once. Non-alphanumeric characters (except . _ -) are
 * replaced with underscores to keep the path URL-safe.
 *
 * @param userId     Firebase Auth UID of the owner
 * @param taskId     Design Thinking task document ID
 * @param file       Image file chosen by the user
 * @param onProgress Called with upload percentage 0–100 during the transfer
 * @returns          Resolved Firebase Storage download URL on success
 */
export function uploadDesignThinkingImage(
  userId: string,
  taskId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `users/${userId}/design-thinking/${taskId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      "state_changed",
      (snap) => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
        onProgress?.(pct);
      },
      reject,
      () => {
        getDownloadURL(task.snapshot.ref).then(resolve, reject);
      },
    );
  });
}
