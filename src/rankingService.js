import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export function formatTime(ms) {
  if (ms == null) return "-";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

export async function saveBestRecord(user, level, timeMs, moves) {
  const docRef = doc(db, "rankings", `level_${level}`, "records", user.uid);
  const snap = await getDoc(docRef);

  if (!snap.exists() || timeMs < snap.data().timeMs) {
    await setDoc(docRef, {
      uid: user.uid,
      displayName: user.displayName || "익명",
      photoURL: user.photoURL || "",
      timeMs,
      moves,
      updatedAt: serverTimestamp(),
    });
    return { isNewRecord: true, bestTimeMs: timeMs };
  }

  return { isNewRecord: false, bestTimeMs: snap.data().timeMs };
}

export async function getLevelRanking(level, topN = 10) {
  const colRef = collection(db, "rankings", `level_${level}`, "records");
  const q = query(colRef, orderBy("timeMs", "asc"), limit(topN));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getMyBestRecords(uid, levelKeys) {
  const results = {};
  await Promise.all(
    levelKeys.map(async (level) => {
      const docRef = doc(db, "rankings", `level_${level}`, "records", uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        results[level] = snap.data().timeMs;
      }
    }),
  );
  return results;
}