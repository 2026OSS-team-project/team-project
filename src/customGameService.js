import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

// 커스텀 게임 전체 목록 조회 (Read)
export async function getCustomGames() {
  const colRef = collection(db, "customGames");
  const q = query(colRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  const list = [];
  for (let i = 0; i < snapshot.docs.length; i++) {
    const d = snapshot.docs[i];
    list.push({ id: d.id, ...d.data() });
  }
  return list;
}

// 커스텀 게임 생성 (Create)
export async function createCustomGame(user, title, images, imageNames) {
  const colRef = collection(db, "customGames");
  const docRef = await addDoc(colRef, {
    title: title.trim(),
    ownerId: user.uid,
    ownerName: user.displayName || "익명",
    images: images,
    imageNames: imageNames,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

// 커스텀 게임 수정 (Update)
export async function updateCustomGame(gameId, title, images, imageNames) {
  const docRef = doc(db, "customGames", gameId);
  await updateDoc(docRef, {
    title: title.trim(),
    images: images,
    imageNames: imageNames,
    updatedAt: serverTimestamp(),
  });
}

// 커스텀 게임 삭제 (Delete)
export async function deleteCustomGame(gameId) {
  const docRef = doc(db, "customGames", gameId);
  await deleteDoc(docRef);
}