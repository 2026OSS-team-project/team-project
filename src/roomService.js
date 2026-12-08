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

// 방 목록 전체 조회 (Read)
export async function getGameRooms() {
  const colRef = collection(db, "gameRooms");
  const q = query(colRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  const list = [];
  for (let i = 0; i < snapshot.docs.length; i++) {
    const d = snapshot.docs[i];
    list.push({ id: d.id, ...d.data() });
  }
  return list;
}

// 방 생성 (Create)
export async function createGameRoom(user, roomData) {
  const colRef = collection(db, "gameRooms");
  const docRef = await addDoc(colRef, {
    title: roomData.title.trim(),
    level: roomData.level,
    photoMode: roomData.photoMode,
    customGameId: roomData.customGameId || "",
    photoLabel: roomData.photoLabel || "기본 사진",
    ownerId: user.uid,
    ownerName: user.displayName || "익명",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

// 방 수정 (Update)
export async function updateGameRoom(roomId, roomData) {
  const docRef = doc(db, "gameRooms", roomId);
  await updateDoc(docRef, {
    title: roomData.title.trim(),
    level: roomData.level,
    photoMode: roomData.photoMode,
    customGameId: roomData.customGameId || "",
    photoLabel: roomData.photoLabel || "기본 사진",
    updatedAt: serverTimestamp(),
  });
}

// 방 삭제 (Delete)
export async function deleteGameRoom(roomId) {
  const docRef = doc(db, "gameRooms", roomId);
  await deleteDoc(docRef);
}