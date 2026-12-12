import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import RankingBoard from "./RankingBoard";
import CustomGameForm from "./CustomGameForm";
import RoomList from "./RoomList";
import RoomSetup from "./RoomSetup";
import { getMyBestRecords } from "./rankingService";
import { PHOTO_MODES } from "./photoApiService";
import { getCustomGames, deleteCustomGame } from "./customGameService";
import {
  getGameRooms,
  createGameRoom,
  updateGameRoom,
  deleteGameRoom,
} from "./roomService";
import "./indexPage.css";

// 저장된 커스텀 게임 목록에서 id가 일치하는 항목을 찾음
function findCustomGameById(list, targetId) {
  if (!targetId) return null;
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === targetId) {
      return list[i];
    }
  }
  return null;
}

// 선택한 사진 모드 키에 해당하는 화면 표시용 이름 반환
function getApiPhotoLabel(modeKey) {
  for (let i = 0; i < PHOTO_MODES.length; i++) {
    if (PHOTO_MODES[i].key === modeKey) {
      return PHOTO_MODES[i].label;
    }
  }
  return "기본 사진";
}

function IndexPage({
  levels,
  initialLevel,
  initialStep,
  onStartGame,
  user,
  onGoogleLogin,
  onLogout,
}) {
  // 현재 보여줄 화면 상태 관리
  const [step, setStep] = useState(initialStep || "mode");
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [photoTab, setPhotoTab] = useState("api");
  const [photoMode, setPhotoMode] = useState("default");
  const [selectedCustomId, setSelectedCustomId] = useState("");
  const [customGames, setCustomGames] = useState([]);
  const [editingGame, setEditingGame] = useState(null);
  const [myRecords, setMyRecords] = useState({});

  // 방 목록과 방 생성 및 수정에 필요한 상태
  const [rooms, setRooms] = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomTitle, setRoomTitle] = useState("");
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomSaving, setRoomSaving] = useState(false);
  const [roomError, setRoomError] = useState("");

  // Firestore에서 커스텀 게임 목록 조회
  async function loadCustomGames() {
    try {
      const list = await getCustomGames();
      setCustomGames(list);
      return list;
    } catch (err) {
      console.error("커스텀 게임 목록 불러오기 실패:", err);
      return [];
    }
  }

  // Firestore에서 방 목록 조회
  async function loadRooms() {
    setRoomsLoading(true);
    try {
      const list = await getGameRooms();
      setRooms(list);
    } catch (err) {
      console.error("방 목록 불러오기 실패:", err);
    } finally {
      setRoomsLoading(false);
    }
  }

  // 방 목록이나 방 설정 화면에 들어올 때 최신 데이터를 다시 불러옴
  useEffect(() => {
    if (step === "rooms") {
      loadRooms();
      loadCustomGames();
    } else if (step === "setup") {
      loadCustomGames();
    }
  }, [step]);

  // 로그인한 사용자의 난이도별 최고 기록 조회
  useEffect(() => {
    if (!user) {
      setMyRecords({});
      return;
    }

    const levelKeys = Object.keys(levels);
    getMyBestRecords(user.uid, levelKeys)
      .then(setMyRecords)
      .catch((err) => console.error("내 기록 불러오기 실패:", err));
  }, [user, levels, step]);

  function handleRoomTitleChange(value) {
    setRoomTitle(value);
    if (roomError) {
      setRoomError("");
    }
  }

  function handleSelectApiTab() {
    setPhotoTab("api");
    setRoomError("");
    if (!photoMode) {
      setPhotoMode("default");
    }
  }

  function handleSelectCustomTab() {
    setPhotoTab("custom");
    setRoomError("");
  }

  function handleApiPhotoChange(e) {
    const value = e.target.value;
    if (!value) return;
    setPhotoMode(value);
    setRoomError("");
  }

  function handleOpenCreateForm() {
    if (!user) {
      alert("구글 로그인 후 커스텀 게임을 만들 수 있습니다.");
      return;
    }
    setEditingGame(null);
    setStep("customForm");
  }

  function handleOpenEditForm() {
    const target = findCustomGameById(customGames, selectedCustomId);
    if (!target) return;
    setEditingGame(target);
    setStep("customForm");
  }

  async function handleDeleteCustomGame() {
    const target = findCustomGameById(customGames, selectedCustomId);
    if (!target) return;

    const ok = window.confirm(
      `"${target.title}" 커스텀 사진을 정말 삭제할까요?`,
    );
    if (!ok) return;

    try {
      await deleteCustomGame(target.id);
      setSelectedCustomId("");
      await loadCustomGames();
    } catch (err) {
      console.error("커스텀 게임 삭제 실패:", err);
      alert("삭제에 실패했습니다.");
    }
  }

  // 커스텀 사진 저장이 끝나면 방 설정 화면으로 돌아가 방금 만든 항목을 선택
  async function handleFormSaved(savedGameId) {
    await loadCustomGames();
    setEditingGame(null);
    setSelectedCustomId(savedGameId);
    setPhotoTab("custom");
    setRoomError("");
    setStep("setup");
  }

  // 새 방 만들기 화면을 열면서 입력값 초기화
  function handleOpenCreateRoom() {
    if (!user) {
      alert("구글 로그인 후 게임 방을 생성할 수 있습니다.");
      return;
    }
    setEditingRoom(null);
    setRoomTitle("");
    setRoomError("");
    setSelectedLevel(initialLevel);
    setPhotoTab("api");
    setPhotoMode("default");
    setSelectedCustomId("");
    setStep("setup");
  }

  // 방 수정 버튼을 눌렀을 때 기존 방 설정을 그대로 채워서 열기
  function handleOpenEditRoom(e, room) {
    // 카드 전체 클릭 이벤트가 같이 실행되지 않게 막음
    e.stopPropagation();
    setEditingRoom(room);
    setRoomTitle(room.title || "");
    setRoomError("");
    setSelectedLevel(room.level || initialLevel);

    if (room.photoMode === "custom" && room.customGameId) {
      setPhotoTab("custom");
      setSelectedCustomId(room.customGameId);
      setPhotoMode("default");
    } else {
      setPhotoTab("api");
      setSelectedCustomId("");
      setPhotoMode(room.photoMode || "default");
    }
    setStep("setup");
  }

  async function handleDeleteRoom(e, room) {
    e.stopPropagation();
    const ok = window.confirm(`"${room.title}" 방을 정말 삭제할까요?`);
    if (!ok) return;

    try {
      await deleteGameRoom(room.id);
      await loadRooms();
    } catch (err) {
      console.error("방 삭제 실패:", err);
      alert("방 삭제에 실패했습니다.");
    }
  }

  // 목록에서 방을 선택하면 저장된 난이도와 사진 설정으로 바로 게임 시작
  async function handlePlayRoom(room) {
    if (room.photoMode === "custom") {
      let targetCustom = findCustomGameById(customGames, room.customGameId);

      // 현재 목록에 없으면 최신 커스텀 목록을 한 번 더 조회
      if (!targetCustom) {
        const latestList = await loadCustomGames();
        targetCustom = findCustomGameById(latestList, room.customGameId);
      }

      if (!targetCustom) {
        alert("연결된 커스텀 사진이 삭제되었습니다. 방 설정을 수정해 주세요.");
        return;
      }

      onStartGame(room.level, "custom", targetCustom);
      return;
    }

    onStartGame(room.level, room.photoMode || "default", null);
  }

  // 방 정보를 검증한 뒤 Firestore에 저장하고 필요하면 바로 시작
  async function handleSaveRoom(startImmediately) {
    setRoomError("");

    const trimmedTitle = roomTitle.trim();
    if (!trimmedTitle) {
      setRoomError("방 제목을 입력해 주세요.");
      return;
    }

    if (!user) {
      setRoomError("구글 로그인 후 방을 저장할 수 있습니다.");
      return;
    }

    const selectedCustom = findCustomGameById(customGames, selectedCustomId);
    let finalPhotoMode = photoMode || "default";
    let finalCustomGameId = "";
    let finalPhotoLabel = getApiPhotoLabel(finalPhotoMode);

    if (photoTab === "custom") {
      if (!selectedCustom) {
        setRoomError("커스텀 게임을 먼저 만들어 주세요.");
        return;
      }
      finalPhotoMode = "custom";
      finalCustomGameId = selectedCustom.id;
      finalPhotoLabel = `커스텀: ${selectedCustom.title}`;
    }

    const roomData = {
      title: trimmedTitle,
      level: selectedLevel,
      photoMode: finalPhotoMode,
      customGameId: finalCustomGameId,
      photoLabel: finalPhotoLabel,
    };

    setRoomSaving(true);
    try {
      if (editingRoom) {
        await updateGameRoom(editingRoom.id, roomData);
      } else {
        await createGameRoom(user, roomData);
      }

      setEditingRoom(null);

      if (startImmediately) {
        if (photoTab === "custom" && selectedCustom) {
          onStartGame(selectedLevel, "custom", selectedCustom);
        } else {
          onStartGame(selectedLevel, finalPhotoMode, null);
        }
      } else {
        setStep("rooms");
      }
    } catch (err) {
      console.error("방 저장 실패:", err);
      setRoomError("방 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setRoomSaving(false);
    }
  }

  function handleExitSetup(targetStep) {
    setEditingRoom(null);
    setRoomError("");
    setStep(targetStep);
  }

  // 로그인 여부에 따라 헤더 우측 로그인 버튼 또는 프로필 표시
  let authControl = (
    <button
      type="button"
      className="btn btn-light btn-sm rounded-pill border shadow-sm d-inline-flex align-items-center gap-2 px-3 Home-auth-login-btn"
      onClick={onGoogleLogin}
    >
      <span className="Home-google-badge">G</span>
      <span>Google 로그인</span>
    </button>
  );

  if (user) {
    let avatarElement = null;
    if (user.photoURL) {
      avatarElement = (
        <img
          className="Home-auth-avatar"
          src={user.photoURL}
          alt="프로필"
          referrerPolicy="no-referrer"
        />
      );
    }

    authControl = (
      <div className="Home-auth-pill d-inline-flex align-items-center gap-2">
        {avatarElement}
        <span className="Home-auth-name">{user.displayName}님</span>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm rounded-pill Home-logout-btn"
          onClick={onLogout}
        >
          로그아웃
        </button>
      </div>
    );
  }

  if (step === "ranking") {
    return (
      <RankingBoard
        levels={levels}
        initialLevel={selectedLevel}
        user={user}
        onBack={() => setStep("mode")}
      />
    );
  }

  if (step === "customForm") {
    return (
      <CustomGameForm
        user={user}
        existingGames={customGames}
        editingGame={editingGame}
        onSaved={handleFormSaved}
        onCancel={() => {
          setEditingGame(null);
          setStep("setup");
        }}
      />
    );
  }

  if (step === "rooms") {
    return (
      <RoomList
        levels={levels}
        rooms={rooms}
        roomsLoading={roomsLoading}
        user={user}
        authControl={authControl}
        onGoHome={() => setStep("mode")}
        onCreateRoom={handleOpenCreateRoom}
        onPlayRoom={handlePlayRoom}
        onEditRoom={handleOpenEditRoom}
        onDeleteRoom={handleDeleteRoom}
      />
    );
  }

  if (step === "setup") {
    const selectedCustomGame = findCustomGameById(
      customGames,
      selectedCustomId,
    );

    return (
      <RoomSetup
        levels={levels}
        initialLevel={initialLevel}
        user={user}
        myRecords={myRecords}
        editingRoom={editingRoom}
        roomTitle={roomTitle}
        onRoomTitleChange={handleRoomTitleChange}
        selectedLevel={selectedLevel}
        onSelectLevel={setSelectedLevel}
        photoTab={photoTab}
        onSelectApiTab={handleSelectApiTab}
        onSelectCustomTab={handleSelectCustomTab}
        photoMode={photoMode}
        onApiPhotoChange={handleApiPhotoChange}
        selectedCustomGame={selectedCustomGame}
        onOpenCreateCustom={handleOpenCreateForm}
        onOpenEditCustom={handleOpenEditForm}
        onDeleteCustom={handleDeleteCustomGame}
        roomError={roomError}
        roomSaving={roomSaving}
        onSaveRoom={handleSaveRoom}
        onBack={() => handleExitSetup("rooms")}
        onGoHome={() => handleExitSetup("mode")}
      />
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <div
          className="App-header-title"
          onClick={() => setStep("mode")}
          style={{ cursor: "pointer" }}
        >
          Memory Puzzle
        </div>
        <div className="App-header-controls">{authControl}</div>
      </header>

      <div className="App-content py-4 px-3">
        <div className="Home-shell card border-0 shadow-sm w-100">
          {/* 상단 히어로 */}
          <div className="Home-hero text-center">
            <div className="Home-emblem mx-auto mb-3" aria-hidden="true">
              <span className="Home-tile t1" />
              <span className="Home-tile t2" />
              <span className="Home-tile t3" />
              <span className="Home-tile t4" />
            </div>

            <span className="Home-eyebrow">CARD MATCHING GAME</span>
            <h2 className="Home-title">Memory Puzzle</h2>
            <p className="Home-subtitle mb-0">
              게임을 시작하거나 랭킹을 확인해 보세요.
            </p>
          </div>

          <div className="card-body p-4">
            {/* 로그인 상태 요약 배너 */}
            {user ? (
              <div className="Home-status-banner d-flex align-items-center gap-2 mb-4">
                {user.photoURL && (
                  <img
                    src={user.photoURL}
                    alt="프로필"
                    referrerPolicy="no-referrer"
                    className="Home-status-avatar"
                  />
                )}
                <div className="text-start min-w-0">
                  <div className="Home-status-label">플레이어</div>
                  <div className="Home-status-name text-truncate">
                    {user.displayName}님
                  </div>
                </div>
              </div>
            ) : (
              <div className="Home-guest-banner d-flex align-items-center justify-content-between gap-2 mb-4">
                <span className="small text-secondary text-start">
                  로그인하면 방 생성과 랭킹 등록을 이용할 수 있어요.
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary rounded-pill flex-shrink-0 fw-semibold"
                  onClick={onGoogleLogin}
                >
                  로그인
                </button>
              </div>
            )}

            {/* 메인 액션 버튼 */}
            <div className="d-grid gap-3">
              <button
                type="button"
                className="btn btn-primary btn-lg Home-action-btn primary"
                onClick={() => setStep("rooms")}
              >
                <span className="d-flex align-items-center gap-2">
                  <span className="Home-btn-icon">▶</span>
                  <span>게임 시작</span>
                </span>
                <span className="Home-btn-arrow">→</span>
              </button>

              <button
                type="button"
                className="btn btn-outline-primary btn-lg Home-action-btn secondary"
                onClick={() => setStep("ranking")}
              >
                <span className="d-flex align-items-center gap-2">
                  <span className="Home-btn-icon">🏆</span>
                  <span>랭킹</span>
                </span>
                <span className="Home-btn-sub">TOP 10</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default IndexPage;
