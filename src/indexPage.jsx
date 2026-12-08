import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import RankingBoard from "./RankingBoard";
import CustomGameForm from "./CustomGameForm";
import { getMyBestRecords, formatTime } from "./rankingService";
import { PHOTO_MODES } from "./photoApiService";
import { getCustomGames, deleteCustomGame } from "./customGameService";
import {
  getGameRooms,
  createGameRoom,
  updateGameRoom,
  deleteGameRoom,
} from "./roomService";
import "./indexPage.css";

function IndexPage({
  levels,
  initialLevel,
  initialStep,
  onStartGame,
  user,
  onGoogleLogin,
  onLogout,
}) {
  const [step, setStep] = useState(initialStep || "mode"); // "mode" | "rooms" | "setup" | "ranking" | "customForm"
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [photoTab, setPhotoTab] = useState("api"); // "api" | "custom"
  const [photoMode, setPhotoMode] = useState("default");
  const [selectedCustomId, setSelectedCustomId] = useState("");
  const [customGames, setCustomGames] = useState([]);
  const [editingGame, setEditingGame] = useState(null);
  const [myRecords, setMyRecords] = useState({});

  // 방 목록 / 방 생성·수정 관련 상태
  const [rooms, setRooms] = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomTitle, setRoomTitle] = useState("");
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomSaving, setRoomSaving] = useState(false);

  // 커스텀 게임 목록 불러오기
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

  // 방 목록 불러오기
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

  useEffect(() => {
    if (step === "rooms") {
      loadRooms();
      loadCustomGames();
    } else if (step === "setup") {
      loadCustomGames();
    }
  }, [step]);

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

  // 현재 선택된 커스텀 게임 객체 찾기
  function getSelectedCustomGame() {
    if (!selectedCustomId) return null;
    for (let i = 0; i < customGames.length; i++) {
      if (customGames[i].id === selectedCustomId) {
        return customGames[i];
      }
    }
    return null;
  }

  // 사진 선택 탭: 기본 / API 사진 클릭
  function handleSelectApiTab() {
    setPhotoTab("api");
    if (!photoMode) {
      setPhotoMode("default");
    }
  }

  // 사진 선택 탭: 커스텀 게임 클릭 (탭만 전환)
  function handleSelectCustomTab() {
    setPhotoTab("custom");
  }

  function handleApiPhotoChange(e) {
    const value = e.target.value;
    if (!value) return;
    setPhotoMode(value);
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
    const target = getSelectedCustomGame();
    if (!target) return;
    setEditingGame(target);
    setStep("customForm");
  }

  async function handleDeleteCustomGame() {
    const target = getSelectedCustomGame();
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

  async function handleFormSaved(savedGameId) {
    await loadCustomGames();
    setEditingGame(null);
    setSelectedCustomId(savedGameId);
    setPhotoTab("custom");
    setStep("setup");
  }

  // 방 생성 화면 열기
  function handleOpenCreateRoom() {
    if (!user) {
      alert("구글 로그인 후 게임 방을 생성할 수 있습니다.");
      return;
    }
    setEditingRoom(null);
    setRoomTitle("");
    setSelectedLevel(initialLevel);
    setPhotoTab("api");
    setPhotoMode("default");
    setSelectedCustomId("");
    setStep("setup");
  }

  // 방 수정 화면 열기
  function handleOpenEditRoom(e, room) {
    e.stopPropagation();
    setEditingRoom(room);
    setRoomTitle(room.title || "");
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

  // 방 삭제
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

  // 방 목록에서 방 클릭 시 저장된 설정으로 즉시 게임 실행
  async function handlePlayRoom(room) {
    if (room.photoMode === "custom") {
      let targetCustom = null;
      for (let i = 0; i < customGames.length; i++) {
        if (customGames[i].id === room.customGameId) {
          targetCustom = customGames[i];
          break;
        }
      }

      if (!targetCustom) {
        const latestList = await loadCustomGames();
        for (let i = 0; i < latestList.length; i++) {
          if (latestList[i].id === room.customGameId) {
            targetCustom = latestList[i];
            break;
          }
        }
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

  // 방 저장 (생성 또는 수정) + 옵션에 따라 바로 게임 시작
  async function handleSaveRoom(startImmediately) {
    const trimmedTitle = roomTitle.trim();
    if (!trimmedTitle) {
      alert("방 제목을 입력해 주세요.");
      return;
    }

    if (!user) {
      alert("구글 로그인 후 방을 저장할 수 있습니다.");
      return;
    }

    const selectedCustom = getSelectedCustomGame();
    let finalPhotoMode = photoMode || "default";
    let finalCustomGameId = "";
    let finalPhotoLabel = "기본 사진";

    if (photoTab === "custom") {
      if (!selectedCustom) {
        alert("커스텀 게임을 먼저 만들어 주세요.");
        return;
      }
      finalPhotoMode = "custom";
      finalCustomGameId = selectedCustom.id;
      finalPhotoLabel = `커스텀: ${selectedCustom.title}`;
    } else {
      for (let i = 0; i < PHOTO_MODES.length; i++) {
        if (PHOTO_MODES[i].key === finalPhotoMode) {
          finalPhotoLabel = PHOTO_MODES[i].label;
          break;
        }
      }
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
      alert("방 저장에 실패했습니다. Firestore 규칙을 확인해 주세요.");
    } finally {
      setRoomSaving(false);
    }
  }

  // 공통 로그인/프로필 영역
  let authControl = (
    <button className="google-login-btn" onClick={onGoogleLogin}>
      <span className="google-badge">G</span>
      Google 로그인
    </button>
  );

  if (user) {
    let avatarElement = null;
    if (user.photoURL) {
      avatarElement = (
        <img
          className="user-avatar"
          src={user.photoURL}
          alt="프로필"
          referrerPolicy="no-referrer"
        />
      );
    }

    authControl = (
      <div className="user-profile-bar">
        {avatarElement}
        <span className="user-name">{user.displayName}님</span>
        <button className="google-login-btn" onClick={onLogout}>
          로그아웃
        </button>
      </div>
    );
  }

  // 랭킹 화면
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

  // 커스텀 게임 생성 / 수정 화면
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

  // 1단계: 첫 홈 화면
  if (step === "mode") {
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

        <div className="App-content">
          <div className="IndexPage-card">
            <h2 className="IndexPage-heading">Memory Puzzle</h2>
            <p className="IndexPage-subtext">
              게임을 시작하거나 랭킹을 확인해 보세요.
            </p>

            <div className="IndexPage-mode-group">
              <button
                className="IndexPage-btn primary"
                onClick={() => setStep("rooms")}
              >
                게임 시작
              </button>
              <button
                className="IndexPage-btn secondary"
                onClick={() => setStep("ranking")}
              >
                🏆 랭킹
              </button>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  // 2단계: 방 목록 화면
  if (step === "rooms") {
    const roomElements = [];
    for (let i = 0; i < rooms.length; i++) {
      const room = rooms[i];
      const levelInfo = levels[room.level];
      const levelLabel = levelInfo ? levelInfo.label : `Level ${room.level}`;
      const isRoomOwner = Boolean(user && room.ownerId === user.uid);

      roomElements.push(
        <div
          key={room.id}
          className="RoomList-item"
          onClick={() => handlePlayRoom(room)}
        >
          <div className="RoomList-info">
            <div className="RoomList-title">{room.title}</div>
            <div className="RoomList-meta">
              {levelLabel} · {room.photoLabel || "기본 사진"} ·{" "}
              {room.ownerName || "익명"}
            </div>
          </div>

          {isRoomOwner && (
            <div className="RoomList-actions">
              <button
                type="button"
                className="IndexPage-small-btn"
                onClick={(e) => handleOpenEditRoom(e, room)}
              >
                수정
              </button>
              <button
                type="button"
                className="IndexPage-small-btn danger"
                onClick={(e) => handleDeleteRoom(e, room)}
              >
                삭제
              </button>
            </div>
          )}
        </div>,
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

        <div className="App-content">
          <div className="IndexPage-card" style={{ maxWidth: 520 }}>
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <button
                className="IndexPage-option-btn"
                onClick={() => setStep("mode")}
                style={{
                  position: "absolute",
                  left: 0,
                  minHeight: 34,
                  padding: "4px 10px",
                  fontSize: 13,
                }}
              >
                ← 뒤로
              </button>
              <h2 className="IndexPage-heading" style={{ margin: 0 }}>
                방 목록
              </h2>
            </div>

            <button
              className="IndexPage-btn primary"
              onClick={handleOpenCreateRoom}
              style={{ marginBottom: 16 }}
            >
              + 게임 방 생성
            </button>

            {roomsLoading ? (
              <p className="RoomList-empty">방 목록을 불러오는 중...</p>
            ) : rooms.length === 0 ? (
              <div className="RoomList-empty">
                생성된 방이 없습니다.
                <br />
                위의 <strong>게임 방 생성</strong> 버튼을 눌러 방을 만들어
                보세요.
              </div>
            ) : (
              <div className="RoomList-items">{roomElements}</div>
            )}
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  // 3단계: 방 설정 화면 (생성 및 수정)
  const selectedLevelInfo = levels[selectedLevel];
  const selectedLevelLabel = selectedLevelInfo.label;
  const requiredPairs = Math.floor(
    (selectedLevelInfo.size * selectedLevelInfo.size) / 2,
  );

  const levelKeys = Object.keys(levels);
  const levelButtons = [];

  for (let i = 0; i < levelKeys.length; i++) {
    const key = levelKeys[i];
    const levelNum = Number(key);
    const label = levels[key].label;
    const best = myRecords[key];

    let btnClass = "IndexPage-option-btn";
    let btnText = label;

    if (selectedLevel === levelNum) {
      btnClass = "IndexPage-option-btn active";
      btnText = "✓ " + label;
    }

    let bestElement = null;
    if (best != null) {
      bestElement = (
        <span style={{ fontSize: 12, opacity: 0.85 }}>
          최고 {formatTime(best)}
        </span>
      );
    }

    levelButtons.push(
      <button
        key={key}
        className={btnClass}
        onClick={() => setSelectedLevel(levelNum)}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span>{btnText}</span>
        {bestElement}
      </button>,
    );
  }

  // 기본 / API 사진 select 옵션
  const apiPhotoOptions = [];
  let selectedPhotoLabel = "기본 사진";

  for (let i = 0; i < PHOTO_MODES.length; i++) {
    const mode = PHOTO_MODES[i];
    if (photoTab === "api" && photoMode === mode.key) {
      selectedPhotoLabel = mode.label;
    }
    apiPhotoOptions.push(
      <option key={mode.key} value={mode.key}>
        {mode.label}
      </option>,
    );
  }

  const selectedCustomGame = getSelectedCustomGame();
  const isApiTab = photoTab === "api";
  const isCustomTab = photoTab === "custom";

  if (isCustomTab) {
    selectedPhotoLabel = selectedCustomGame
      ? `커스텀: ${selectedCustomGame.title}`
      : "커스텀 게임 (미등록)";
  }

  let isOwner = false;
  if (user && selectedCustomGame && selectedCustomGame.ownerId === user.uid) {
    isOwner = true;
  }

  let shortageWarning = null;
  if (isCustomTab && selectedCustomGame) {
    const customCount = selectedCustomGame.images
      ? selectedCustomGame.images.length
      : 0;

    if (customCount < requiredPairs) {
      const missingCount = requiredPairs - customCount;
      shortageWarning = (
        <div className="IndexPage-warning">
          ⚠️ {selectedLevelLabel}에는 사진 {requiredPairs}장이 필요합니다. 현재
          커스텀 게임에 {customCount}장만 등록되어 있어 부족한 {missingCount}
          장은 <strong>기본 사진이 섞여서</strong> 출제됩니다.
        </div>
      );
    }
  }

  return (
    <div className="App">
      <header className="App-header">
        <div
          className="App-header-title"
          onClick={() => {
            setEditingRoom(null);
            setStep("mode");
          }}
          style={{ cursor: "pointer" }}
        >
          Memory Puzzle
        </div>
      </header>

      <div className="App-content">
        <div className="IndexPage-card" style={{ maxWidth: 460 }}>
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 8,
            }}
          >
            <button
              className="IndexPage-option-btn"
              onClick={() => {
                setEditingRoom(null);
                setStep("rooms");
              }}
              style={{
                position: "absolute",
                left: 0,
                minHeight: 34,
                padding: "4px 10px",
                fontSize: 13,
              }}
            >
              ← 뒤로
            </button>
            <h2 className="IndexPage-heading" style={{ margin: 0 }}>
              {editingRoom ? "방 수정" : "방 설정"}
            </h2>
          </div>

          <div className="IndexPage-section">
            <label className="IndexPage-label" htmlFor="room-title-input">
              방 제목
            </label>
            <input
              id="room-title-input"
              type="text"
              className="CustomForm-input"
              placeholder="예: 4x4 강아지 스피드전"
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
              maxLength={30}
            />
          </div>

          <div className="IndexPage-section">
            <p className="IndexPage-label">난이도 선택</p>
            <div className="IndexPage-level-list">{levelButtons}</div>
          </div>

          <div className="IndexPage-section">
            <p className="IndexPage-label">사진 선택</p>

            {/* 기본/API vs 커스텀 게임 선택 버튼 */}
            <div className="IndexPage-photo-grid">
              <button
                type="button"
                className={`IndexPage-option-btn ${isApiTab ? "active" : ""}`}
                onClick={handleSelectApiTab}
              >
                {isApiTab ? "✓ 기본 / API 사진" : "기본 / API 사진"}
              </button>
              <button
                type="button"
                className={`IndexPage-option-btn ${isCustomTab ? "active" : ""}`}
                onClick={handleSelectCustomTab}
              >
                {isCustomTab ? "✓ 커스텀 게임" : "커스텀 게임"}
              </button>
            </div>

            {/* 기본 / API 사진 선택 시 select 표시 */}
            {isApiTab && (
              <div style={{ marginTop: 10 }}>
                <select
                  id="api-photo-select"
                  className="IndexPage-select active-select"
                  value={photoMode}
                  onChange={handleApiPhotoChange}
                >
                  {apiPhotoOptions}
                </select>
              </div>
            )}

            {/* 커스텀 게임 선택 시 만들기 버튼 또는 등록 완료 정보 표시 */}
            {isCustomTab && (
              <div className="CustomSelected-box">
                {selectedCustomGame ? (
                  <>
                    <div className="CustomSelected-info">
                      <strong>{selectedCustomGame.title}</strong> (
                      {selectedCustomGame.images
                        ? selectedCustomGame.images.length
                        : 0}
                      장)
                    </div>
                    <div
                      className="IndexPage-custom-actions"
                      style={{ marginTop: 8 }}
                    >
                      <button
                        type="button"
                        className="IndexPage-small-btn create"
                        onClick={handleOpenCreateForm}
                      >
                        + 커스텀 게임 만들기
                      </button>
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            className="IndexPage-small-btn"
                            onClick={handleOpenEditForm}
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            className="IndexPage-small-btn danger"
                            onClick={handleDeleteCustomGame}
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className="IndexPage-btn secondary"
                    style={{ minHeight: 40, padding: "8px 14px", fontSize: 14 }}
                    onClick={handleOpenCreateForm}
                  >
                    + 커스텀 게임 만들기
                  </button>
                )}
              </div>
            )}

            {shortageWarning}
          </div>

          <div className="IndexPage-summary">
            <span className="IndexPage-summary-title">현재 선택</span>
            <span className="IndexPage-summary-value">
              {selectedLevelLabel} · {selectedPhotoLabel}
            </span>
          </div>

          {editingRoom ? (
            <div className="RoomForm-btn-row">
              <button
                className="IndexPage-btn secondary"
                onClick={() => handleSaveRoom(false)}
                disabled={roomSaving}
              >
                {roomSaving ? "저장 중..." : "수정 저장"}
              </button>
              <button
                className="IndexPage-btn primary"
                onClick={() => handleSaveRoom(true)}
                disabled={roomSaving}
              >
                {roomSaving ? "저장 중..." : "저장 후 시작"}
              </button>
            </div>
          ) : (
            <button
              className="IndexPage-btn primary start-btn"
              onClick={() => handleSaveRoom(true)}
              disabled={roomSaving}
            >
              {roomSaving ? "방 생성 중..." : "게임 시작"}
            </button>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default IndexPage;