import React, { useState } from "react";
import Footer from "./Footer";
import "./indexPage.css";

function IndexPage({
  levels,
  initialLevel,
  onStartGame,
  user,
  onGoogleLogin,
  onLogout,
}) {
  const [step, setStep] = useState("mode"); // "mode" | "setup"
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [photoMode, setPhotoMode] = useState("default"); // "default" | "dog"

  function handleStart() {
    const isDogMode = photoMode === "dog";
    onStartGame(selectedLevel, isDogMode);
  }

  // 1단계: 플레이 모드 선택 화면
  if (step === "mode") {
    return (
      <div className="App">
        <header className="App-header">
          <div className="App-header-title">Memory Puzzle</div>
          <div className="App-header-controls">
            {user ? (
              <div className="user-profile-bar">
                {user.photoURL && (
                  <img
                    className="user-avatar"
                    src={user.photoURL}
                    alt="프로필"
                    referrerPolicy="no-referrer"
                  />
                )}
                <span className="user-name">{user.displayName}님</span>
                <button className="google-login-btn" onClick={onLogout}>
                  로그아웃
                </button>
              </div>
            ) : (
              <button className="google-login-btn" onClick={onGoogleLogin}>
                <span className="google-badge">G</span>
                Google 로그인
              </button>
            )}
          </div>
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
            </div>
          </div>
        </div>

        <Footer />
      </div>
    );
  }

  // 2단계: 난이도 및 사진 설정 화면
  const selectedLevelLabel = levels[selectedLevel].label;

  let selectedPhotoLabel = "기본 사진";
  let defaultPhotoClass = "IndexPage-option-btn active";
  let defaultPhotoText = "✓ 기본 사진";
  let dogPhotoClass = "IndexPage-option-btn";
  let dogPhotoText = "강아지 사진";

  if (photoMode === "dog") {
    selectedPhotoLabel = "강아지 사진";
    defaultPhotoClass = "IndexPage-option-btn";
    defaultPhotoText = "기본 사진";
    dogPhotoClass = "IndexPage-option-btn active";
    dogPhotoText = "✓ 강아지 사진";
  }

  const levelKeys = Object.keys(levels);
  const levelButtons = [];

  for (let i = 0; i < levelKeys.length; i++) {
    const key = levelKeys[i];
    const levelNum = Number(key);
    const label = levels[key].label;

    let btnClass = "IndexPage-option-btn";
    let btnText = label;

    if (selectedLevel === levelNum) {
      btnClass = "IndexPage-option-btn active";
      btnText = "✓ " + label;
    }

    levelButtons.push(
      <button
        key={key}
        className={btnClass}
        onClick={() => setSelectedLevel(levelNum)}
      >
        {btnText}
      </button>,
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <div className="App-header-title">Memory Puzzle</div>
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
            <p className="IndexPage-label">사진 선택</p>
            <div className="IndexPage-photo-grid">
              <button
                className={defaultPhotoClass}
                onClick={() => setPhotoMode("default")}
              >
                {defaultPhotoText}
              </button>
              <button
                className={dogPhotoClass}
                onClick={() => setPhotoMode("dog")}
              >
                {dogPhotoText}
              </button>
            </div>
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
