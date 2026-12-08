import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import RankingBoard from "./RankingBoard";
import { getMyBestRecords, formatTime } from "./rankingService";
import { PHOTO_MODES } from "./photoApiService";
import "./indexPage.css";

function IndexPage({
  levels,
  initialLevel,
  onStartGame,
  user,
  onGoogleLogin,
  onLogout,
}) {
  const [step, setStep] = useState("mode"); // "mode" | "setup" | "ranking"
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [photoMode, setPhotoMode] = useState("default");
  const [myRecords, setMyRecords] = useState({});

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

  function handleStart() {
    onStartGame(selectedLevel, photoMode);
  }

  function handlePhotoChange(e) {
    setPhotoMode(e.target.value);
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
  const selectedLevelLabel = levels[selectedLevel].label;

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

  // 사진 select 옵션 만들기
  let selectedPhotoLabel = "기본 사진";
  const photoOptions = [];

  for (let i = 0; i < PHOTO_MODES.length; i++) {
    const mode = PHOTO_MODES[i];

    if (photoMode === mode.key) {
      selectedPhotoLabel = mode.label;
    }

    photoOptions.push(
      <option key={mode.key} value={mode.key}>
        {mode.label}
      </option>,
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
        <div className="App-header-controls">
          <button className="header-btn" onClick={() => setStep("mode")}>
            ← 뒤로가기
          </button>
        </div>
      </header>

      <div className="App-content">
        <div className="IndexPage-card">
          <h2 className="IndexPage-heading">게임 설정</h2>

          <div className="IndexPage-section">
            <p className="IndexPage-label">난이도 선택</p>
            <div className="IndexPage-level-list">{levelButtons}</div>
          </div>

          <div className="IndexPage-section">
            <label className="IndexPage-label" htmlFor="photo-mode-select">
              사진 선택
            </label>
            <select
              id="photo-mode-select"
              className="IndexPage-select"
              value={photoMode}
              onChange={handlePhotoChange}
            >
              {photoOptions}
            </select>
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