import React from "react";
import Footer from "./Footer";
import { formatTime } from "./rankingService";
import { PHOTO_MODES } from "./photoApiService";

// 방 생성과 수정을 함께 처리하는 설정 화면
function RoomSetup({
  levels,
  initialLevel,
  user,
  myRecords,
  editingRoom,
  roomTitle,
  onRoomTitleChange,
  selectedLevel,
  onSelectLevel,
  photoTab,
  onSelectApiTab,
  onSelectCustomTab,
  photoMode,
  onApiPhotoChange,
  selectedCustomGame,
  onOpenCreateCustom,
  onOpenEditCustom,
  onDeleteCustom,
  roomError,
  roomSaving,
  onSaveRoom,
  onBack,
  onGoHome,
}) {
  const selectedLevelInfo = levels[selectedLevel] || levels[initialLevel];
  const selectedLevelLabel = selectedLevelInfo.label;
  const requiredPairs = Math.floor(
    (selectedLevelInfo.size * selectedLevelInfo.size) / 2,
  );

  // 난이도 버튼과 본인 최고 기록 표시 구성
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
        type="button"
        className={btnClass}
        onClick={() => onSelectLevel(levelNum)}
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

  // 기본 사진 및 외부 API 사진 드롭다운 옵션 생성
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

  const isApiTab = photoTab === "api";
  const isCustomTab = photoTab === "custom";

  let apiTabClass = "IndexPage-option-btn";
  let apiTabText = "기본 / API 사진";
  if (isApiTab) {
    apiTabClass = "IndexPage-option-btn active";
    apiTabText = "✓ 기본 / API 사진";
  }

  let customTabClass = "IndexPage-option-btn";
  let customTabText = "커스텀 게임";
  if (isCustomTab) {
    customTabClass = "IndexPage-option-btn active";
    customTabText = "✓ 커스텀 게임";
  }

  if (isCustomTab) {
    if (selectedCustomGame) {
      selectedPhotoLabel = `커스텀: ${selectedCustomGame.title}`;
    } else {
      selectedPhotoLabel = "커스텀 게임 (미등록)";
    }
  }

  // 선택한 커스텀 사진의 작성자 본인 여부 확인
  let isCustomOwner = false;
  if (user && selectedCustomGame && selectedCustomGame.ownerId === user.uid) {
    isCustomOwner = true;
  }

  // 커스텀 사진 등록 여부에 따라 만들기 버튼 또는 등록 정보 표시
  let customTabContent = (
    <button
      type="button"
      className="IndexPage-btn secondary"
      style={{ minHeight: 40, padding: "8px 14px", fontSize: 14 }}
      onClick={onOpenCreateCustom}
    >
      + 커스텀 게임 만들기
    </button>
  );

  if (selectedCustomGame) {
    let customImgCount = 0;
    if (selectedCustomGame.images) {
      customImgCount = selectedCustomGame.images.length;
    }

    customTabContent = (
      <>
        <div className="CustomSelected-info">
          <strong>{selectedCustomGame.title}</strong> ({customImgCount}장)
        </div>
        <div className="IndexPage-custom-actions" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="IndexPage-small-btn create"
            onClick={onOpenCreateCustom}
          >
            + 커스텀 게임 만들기
          </button>
          {isCustomOwner && (
            <>
              <button
                type="button"
                className="IndexPage-small-btn"
                onClick={onOpenEditCustom}
              >
                수정
              </button>
              <button
                type="button"
                className="IndexPage-small-btn danger"
                onClick={onDeleteCustom}
              >
                삭제
              </button>
            </>
          )}
        </div>
      </>
    );
  }

  // 선택한 난이도보다 커스텀 사진이 적으면 기본 사진이 섞인다고 미리 안내
  let shortageWarning = null;
  if (isCustomTab && selectedCustomGame) {
    let customCount = 0;
    if (selectedCustomGame.images) {
      customCount = selectedCustomGame.images.length;
    }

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

  // 방 생성 모드와 수정 모드에 따라 제목과 하단 버튼 구성을 분기
  let setupHeading = "방 설정";
  let actionButtons = null;

  if (editingRoom) {
    setupHeading = "방 수정";
    let saveOnlyText = "수정 저장";
    let saveAndStartText = "저장 후 시작";
    if (roomSaving) {
      saveOnlyText = "저장 중...";
      saveAndStartText = "저장 중...";
    }

    actionButtons = (
      <div className="RoomForm-btn-row">
        <button
          type="button"
          className="IndexPage-btn secondary"
          onClick={() => onSaveRoom(false)}
          disabled={roomSaving}
        >
          {saveOnlyText}
        </button>
        <button
          type="button"
          className="IndexPage-btn primary"
          onClick={() => onSaveRoom(true)}
          disabled={roomSaving}
        >
          {saveAndStartText}
        </button>
      </div>
    );
  } else {
    let createStartText = "게임 시작";
    if (roomSaving) {
      createStartText = "방 생성 중...";
    }

    actionButtons = (
      <button
        type="button"
        className="IndexPage-btn primary start-btn"
        onClick={() => onSaveRoom(true)}
        disabled={roomSaving}
      >
        {createStartText}
      </button>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <div
          className="App-header-title"
          onClick={onGoHome}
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
              type="button"
              className="IndexPage-option-btn"
              onClick={onBack}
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
              {setupHeading}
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
              onChange={(e) => onRoomTitleChange(e.target.value)}
              maxLength={30}
            />
          </div>

          <div className="IndexPage-section">
            <p className="IndexPage-label">난이도 선택</p>
            <div className="IndexPage-level-list">{levelButtons}</div>
          </div>

          <div className="IndexPage-section">
            <p className="IndexPage-label">사진 선택</p>

            <div className="IndexPage-photo-grid">
              <button
                type="button"
                className={apiTabClass}
                onClick={onSelectApiTab}
              >
                {apiTabText}
              </button>
              <button
                type="button"
                className={customTabClass}
                onClick={onSelectCustomTab}
              >
                {customTabText}
              </button>
            </div>

            {isApiTab && (
              <div style={{ marginTop: 10 }}>
                <select
                  id="api-photo-select"
                  className="IndexPage-select active-select"
                  value={photoMode}
                  onChange={onApiPhotoChange}
                >
                  {apiPhotoOptions}
                </select>
              </div>
            )}

            {isCustomTab && (
              <div className="CustomSelected-box">{customTabContent}</div>
            )}

            {shortageWarning}
          </div>

          <div className="IndexPage-summary">
            <span className="IndexPage-summary-title">현재 선택</span>
            <span className="IndexPage-summary-value">
              {selectedLevelLabel} · {selectedPhotoLabel}
            </span>
          </div>

          {roomError && <p className="CustomForm-error">{roomError}</p>}

          {actionButtons}
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default RoomSetup;
