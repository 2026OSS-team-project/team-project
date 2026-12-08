import React, { useState } from "react";
import Footer from "./Footer";
import {
  MAX_CUSTOM_IMAGES,
  MAX_FILE_SIZE_BYTES,
  MAX_TOTAL_BASE64_BYTES,
  resizeImageToBase64,
  getTotalByteSize,
} from "./imageUtils";
import { createCustomGame, updateCustomGame } from "./customGameService";

function CustomGameForm({
  user,
  existingGames,
  editingGame,
  onSaved,
  onCancel,
}) {
  const isEditMode = Boolean(editingGame);

  // 수정 모드일 때 기존 이미지와 파일 이름 복원
  const initialPhotos = [];
  if (editingGame && editingGame.images) {
    for (let i = 0; i < editingGame.images.length; i++) {
      let savedName = "photo_" + (i + 1);
      if (editingGame.imageNames && editingGame.imageNames[i]) {
        savedName = editingGame.imageNames[i];
      }
      initialPhotos.push({
        name: savedName,
        data: editingGame.images[i],
      });
    }
  }

  const [title, setTitle] = useState(editingGame ? editingGame.title : "");
  const [photoItems, setPhotoItems] = useState(initialPhotos);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleFileChange(e) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError("");
    setNotice("");

    const nextItems = photoItems.slice();
    const skippedMessages = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (nextItems.length >= MAX_CUSTOM_IMAGES) {
        skippedMessages.push(`최대 ${MAX_CUSTOM_IMAGES}장까지만 등록할 수 있습니다.`);
        break;
      }

      if (!file.type.startsWith("image/")) {
        skippedMessages.push(`"${file.name}"은(는) 이미지 파일이 아닙니다.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        skippedMessages.push(`"${file.name}"은(는) 5MB를 초과해 제외되었습니다.`);
        continue;
      }

      // 파일 이름으로만 중복 검사
      let isDuplicateName = false;
      for (let j = 0; j < nextItems.length; j++) {
        if (nextItems[j].name === file.name) {
          isDuplicateName = true;
          break;
        }
      }

      if (isDuplicateName) {
        skippedMessages.push(`"${file.name}"은(는) 같은 이름의 파일이 이미 있습니다.`);
        continue;
      }

      try {
        const resizedData = await resizeImageToBase64(file);
        nextItems.push({
          name: file.name,
          data: resizedData,
        });
      } catch (err) {
        skippedMessages.push(`"${file.name}" 처리 중 오류가 발생했습니다.`);
      }
    }

    setPhotoItems(nextItems);
    if (skippedMessages.length > 0) {
      setNotice(skippedMessages.join(" / "));
    }

    // 같은 파일을 다시 선택할 수 있도록 input 초기화
    e.target.value = "";
  }

  function handleRemovePhoto(indexToRemove) {
    const nextItems = [];
    for (let i = 0; i < photoItems.length; i++) {
      if (i !== indexToRemove) {
        nextItems.push(photoItems[i]);
      }
    }
    setPhotoItems(nextItems);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("게임 이름을 입력해 주세요.");
      return;
    }

    // 게임 이름으로 중복 검사 (수정 시 자기 자신은 제외)
    for (let i = 0; i < existingGames.length; i++) {
      const game = existingGames[i];
      if (isEditMode && game.id === editingGame.id) {
        continue;
      }
      if (game.title.trim().toLowerCase() === trimmedTitle.toLowerCase()) {
        setError("이미 같은 이름의 커스텀 게임이 있습니다.");
        return;
      }
    }

    if (photoItems.length === 0) {
      setError("사진을 최소 1장 이상 등록해 주세요.");
      return;
    }

    const images = [];
    const imageNames = [];
    for (let i = 0; i < photoItems.length; i++) {
      images.push(photoItems[i].data);
      imageNames.push(photoItems[i].name);
    }

    if (getTotalByteSize(images) > MAX_TOTAL_BASE64_BYTES) {
      setError("전체 사진 용량이 제한(약 900KB)을 초과했습니다. 사진 수를 줄여 주세요.");
      return;
    }

    setSaving(true);
    try {
      let savedGameId = "";
      if (isEditMode) {
        await updateCustomGame(editingGame.id, trimmedTitle, images, imageNames);
        savedGameId = editingGame.id;
      } else {
        savedGameId = await createCustomGame(user, trimmedTitle, images, imageNames);
      }
      onSaved(savedGameId);
    } catch (err) {
      console.error("커스텀 게임 저장 실패:", err);
      setError("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  const previewElements = [];
  for (let i = 0; i < photoItems.length; i++) {
    const item = photoItems[i];
    previewElements.push(
      <div key={item.name + "_" + i} className="CustomForm-thumb">
        <img src={item.data} alt={item.name} />
        <button
          type="button"
          className="CustomForm-thumb-remove"
          onClick={() => handleRemovePhoto(i)}
          title="사진 삭제"
        >
          ×
        </button>
      </div>,
    );
  }

  let headingText = "커스텀 게임 만들기";
  let submitText = "게임 생성";
  if (isEditMode) {
    headingText = "커스텀 게임 수정";
    submitText = "수정 저장";
  }
  if (saving) {
    submitText = "저장 중...";
  }

  return (
    <div className="App">
      <header className="App-header">
        <div className="App-header-title" onClick={onCancel} style={{ cursor: "pointer" }}>
          Memory Puzzle
        </div>
        <div className="App-header-controls">
          <button className="header-btn" onClick={onCancel}>
            ← 뒤로가기
          </button>
        </div>
      </header>

      <div className="App-content">
        <div className="IndexPage-card" style={{ maxWidth: 480 }}>
          <h2 className="IndexPage-heading">{headingText}</h2>

          <div className="CustomForm-guide">
            <p className="CustomForm-guide-title">등록 안내</p>
            <ul>
              <li>
                <strong>사진 크기:</strong> 업로드 시 카드에 맞춰 200×200px 정사각형으로 자동 축소됩니다. (원본 5MB 이하, 최대 {MAX_CUSTOM_IMAGES}장)
              </li>
              <li>
                <strong>사진 개수:</strong> 난이도 필요 개수(3×3: 4장 ~ 7×7: 24장)보다 <strong>많으면 랜덤 선택</strong>, <strong>적으면 기본 사진이 섞여</strong> 출제됩니다.
              </li>
              <li>
                <strong>중복 검사:</strong> 동일한 사진파일 중복 등록을 막습니다.
              </li>
              <li>
                 <strong>기록 안내:</strong> 커스텀 게임 기록도 난이도별 전체 랭킹에 함께 저장됩니다.
              </li>
            </ul>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="IndexPage-section">
              <label className="IndexPage-label" htmlFor="custom-game-title">
                게임 이름
              </label>
              <input
                id="custom-game-title"
                type="text"
                className="CustomForm-input"
                placeholder="예: 우리 강아지 모음"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={30}
              />
            </div>

            <div className="IndexPage-section">
              <label className="IndexPage-label" htmlFor="custom-game-files">
                사진 파일 추가 ({photoItems.length} / {MAX_CUSTOM_IMAGES}장)
              </label>
              <input
                id="custom-game-files"
                type="file"
                accept="image/*"
                multiple
                className="CustomForm-file-input"
                onChange={handleFileChange}
              />
            </div>

            {previewElements.length > 0 && (
              <div className="CustomForm-thumb-grid">{previewElements}</div>
            )}

            {notice && <p className="CustomForm-notice">{notice}</p>}
            {error && <p className="CustomForm-error">{error}</p>}

            <div className="CustomForm-btn-row">
              <button
                type="button"
                className="IndexPage-btn secondary"
                onClick={onCancel}
                disabled={saving}
              >
                취소
              </button>
              <button
                type="submit"
                className="IndexPage-btn primary"
                disabled={saving}
              >
                {submitText}
              </button>
            </div>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default CustomGameForm;