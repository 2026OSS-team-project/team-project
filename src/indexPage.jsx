import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import RankingBoard from "./RankingBoard";
import CustomGameForm from "./CustomGameForm";
import { getMyBestRecords, formatTime } from "./rankingService";
import { PHOTO_MODES } from "./photoApiService";
import { getCustomGames, deleteCustomGame } from "./customGameService";
import "./indexPage.css";

function IndexPage({
  levels,
  initialLevel,
  onStartGame,
  user,
  onGoogleLogin,
  onLogout,
}) {
  const [step, setStep] = useState("mode"); // "mode" | "setup" | "ranking" | "customForm"
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [photoMode, setPhotoMode] = useState("default");
  const [selectedCustomId, setSelectedCustomId] = useState("");
  const [customGames, setCustomGames] = useState([]);
  const [editingGame, setEditingGame] = useState(null);
  const [myRecords, setMyRecords] = useState({});

  // 커스텀 게임 목록 불러오기
  async function loadCustomGames() {
    try {
      const list = await getCustomGames();
      setCustomGames(list);
    } catch (err) {
      console.error("커스텀 게임 목록 불러오기 실패:", err);
    }
  }

  useEffect(() => {
    if (step === "setup") {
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

  function handleApiPhotoChange(e) {
    const value = e.target.value;
    if (!value) return;
    setPhotoMode(value);
    setSelectedCustomId("");
  }

  function handleCustomGameChange(e) {
    const value = e.target.value;
    if (!value) {
      setSelectedCustomId("");
      setPhotoMode("default");
      return;
    }
    setSelectedCustomId(value);
    setPhotoMode("");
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

    const ok = window.confirm(`"${target.title}" 게임을 정말 삭제할까요?`);
    if (!ok) return;

    try {
      await deleteCustomGame(target.id);
      setSelectedCustomId("");
      setPhotoMode("default");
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
    setPhotoMode("");
    setStep("setup");
  }

  function handleStart() {
    const selectedCustom = getSelectedCustomGame();
    if (selectedCustom) {
      onStartGame(selectedLevel, "custom", selectedCustom);
      return;
    }
    onStartGame(selectedLevel, photoMode || "default", null);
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

  

  // 1단계: 플레이 모드 선택 화면
  if (step === "mode") {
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
            <h2 className="IndexPage-heading">플레이 모드 선택</h2>
            <p className="IndexPage-subtext">
              원하는 모드를 선택해 시작하세요.
            </p>

            <div className="IndexPage-mode-group">
              <button
                className="IndexPage-btn primary"
                onClick={() => setStep("setup")}
              >
                싱글 플레이
              </button>
              <button
                className="IndexPage-btn secondary"
                onClick={() => alert("준비중")}
              >
                멀티 플레이
              </button>
              <button
                className="IndexPage-btn secondary"
                onClick={() => setStep("ranking")}
              >
                🏆 랭킹 보기
              </button>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  // 2단계: 난이도 및 사진 설정 화면
  const selectedLevelInfo = levels[selectedLevel];
  const selectedLevelLabel = selectedLevelInfo.label;
  const requiredPairs = Math.floor(
    (selectedLevelInfo.size * selectedLevelInfo.size) / 2,
  );

  // 난이도 버튼 만들기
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

  // 왼쪽 API/기본 사진 옵션
  let selectedPhotoLabel = "기본 사진";
  const apiPhotoOptions = [
    <option key="none" value="" disabled>
      -- 기본 / API 선택 --
    </option>,
  ];

  for (let i = 0; i < PHOTO_MODES.length; i++) {
    const mode = PHOTO_MODES[i];
    if (!selectedCustomId && photoMode === mode.key) {
      selectedPhotoLabel = mode.label;
    }
    apiPhotoOptions.push(
      <option key={mode.key} value={mode.key}>
        {mode.label}
      </option>,
    );
  }

  // 오른쪽 커스텀 게임 옵션
  const selectedCustomGame = getSelectedCustomGame();
  const customOptions = [];

  if (customGames.length === 0) {
    customOptions.push(
      <option key="empty" value="">
        게임 만들기 버튼을 눌러 만들어 주세요
      </option>,
    );
  } else {
    customOptions.push(
      <option key="none" value="">
        -- 커스텀 게임 선택 --
      </option>,
    );
    for (let i = 0; i < customGames.length; i++) {
      const game = customGames[i];
      const imgCount = game.images ? game.images.length : 0;
      customOptions.push(
        <option key={game.id} value={game.id}>
          {game.title} ({imgCount}장)
        </option>,
      );
    }
  }

  if (selectedCustomGame) {
    selectedPhotoLabel = `커스텀: ${selectedCustomGame.title}`;
  }

  // 커스텀 게임 본인 소유 여부 확인
  let isOwner = false;
  if (user && selectedCustomGame && selectedCustomGame.ownerId === user.uid) {
    isOwner = true;
  }

  // 커스텀 게임 사진 부족 경고 계산
  let shortageWarning = null;
  if (selectedCustomGame) {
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

  let apiSelectClass = "IndexPage-select";
  let customSelectClass = "IndexPage-select";
  if (selectedCustomGame) {
    customSelectClass = "IndexPage-select active-select";
  } else {
    apiSelectClass = "IndexPage-select active-select";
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
        <div className="App-header-controls">
          <button className="header-btn" onClick={() => setStep("mode")}>
            ← 뒤로가기
          </button>
        </div>
      </header>

      <div className="App-content">
        <div className="IndexPage-card" style={{ maxWidth: 460 }}>
          <h2 className="IndexPage-heading">게임 설정</h2>

          <div className="IndexPage-section">
            <p className="IndexPage-label">난이도 선택</p>
            <div className="IndexPage-level-list">{levelButtons}</div>
          </div>

          <div className="IndexPage-section">
            <p className="IndexPage-label">사진 선택</p>

            {/* 한 줄 반반 select 배치 */}
            <div className="IndexPage-photo-select-row">
              <div className="IndexPage-select-col">
                <label className="IndexPage-sub-label" htmlFor="api-photo-select">
                  기본 / API 사진
                </label>
                <select
                  id="api-photo-select"
                  className={apiSelectClass}
                  value={photoMode}
                  onChange={handleApiPhotoChange}
                >
                  {apiPhotoOptions}
                </select>
              </div>

              <div className="IndexPage-select-col">
                <label
                  className="IndexPage-sub-label"
                  htmlFor="custom-game-select"
                >
                  커스텀 게임
                </label>
                <select
                  id="custom-game-select"
                  className={customSelectClass}
                  value={selectedCustomId}
                  onChange={handleCustomGameChange}
                  disabled={customGames.length === 0}
                >
                  {customOptions}
                </select>
              </div>
            </div>

            {/* 게임 만들기 / 수정 / 삭제 버튼 영역 */}
            <div className="IndexPage-custom-actions">
              <button
                type="button"
                className="IndexPage-small-btn create"
                onClick={handleOpenCreateForm}
              >
                + 게임 만들기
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

            {shortageWarning}
          </div>

          <div className="IndexPage-summary">
            <span className="IndexPage-summary-title">현재 선택</span>
            <span className="IndexPage-summary-value">
              {selectedLevelLabel} · {selectedPhotoLabel}
            </span>
          </div>

          <button
            className="IndexPage-btn primary start-btn"
            onClick={handleStart}
          >
            게임 시작
          </button>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default IndexPage;