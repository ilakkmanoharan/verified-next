import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from "./app";

/**
 * Upload an image for a framework lesson block.
 * Path: users/{userId}/framework-lessons/{lessonId}/{timestamp}_{filename}
 */
export function uploadFrameworkLessonImage(
  userId: string,
  lessonId: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `users/${userId}/framework-lessons/${lessonId}/${Date.now()}_${safeName}`;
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
      () => getDownloadURL(task.snapshot.ref).then(resolve, reject)
    );
  });
}
