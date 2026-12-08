import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import RankingBoard from "./RankingBoard";
import { getMyBestRecords, formatTime } from "./rankingService";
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
  const [photoMode, setPhotoMode] = useState("default"); // "default" | "dog"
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
    const isDogMode = photoMode === "dog";
    onStartGame(selectedLevel, isDogMode);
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
  const isDog = photoMode === "dog";
  const selectedPhotoLabel = isDog ? "강아지 사진" : "기본 사진";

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
            <div className="IndexPage-level-list">
              {Object.entries(levels).map(([key, { label }]) => {
                const levelNum = Number(key);
                const isSelected = selectedLevel === levelNum;
                const best = myRecords[key];
                return (
                  <button
                    key={key}
                    className={`IndexPage-option-btn ${isSelected ? "active" : ""}`}
                    onClick={() => setSelectedLevel(levelNum)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>{isSelected ? `✓ ${label}` : label}</span>
                    {best != null && (
                      <span style={{ fontSize: 12, opacity: 0.85 }}>
                        최고 {formatTime(best)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="IndexPage-section">
            <p className="IndexPage-label">사진 선택</p>
            <div className="IndexPage-photo-grid">
              <button
                className={`IndexPage-option-btn ${!isDog ? "active" : ""}`}
                onClick={() => setPhotoMode("default")}
              >
                {!isDog ? "✓ 기본 사진" : "기본 사진"}
              </button>
              <button
                className={`IndexPage-option-btn ${isDog ? "active" : ""}`}
                onClick={() => setPhotoMode("dog")}
              >
                {isDog ? "✓ 강아지 사진" : "강아지 사진"}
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
