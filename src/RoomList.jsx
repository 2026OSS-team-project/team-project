import React from "react";
import Footer from "./Footer";
import "./RoomList.css";

// 저장된 게임 방 목록을 보여주고 플레이, 수정, 삭제를 연결하는 화면
function RoomList({
  levels,
  rooms,
  roomsLoading,
  user,
  authControl,
  onGoHome,
  onCreateRoom,
  onPlayRoom,
  onEditRoom,
  onDeleteRoom,
}) {
  const roomElements = [];
  for (let i = 0; i < rooms.length; i++) {
    const room = rooms[i];
    const levelInfo = levels[room.level];
    let levelLabel = `Level ${room.level}`;
    if (levelInfo) {
      levelLabel = levelInfo.label;
    }

    // 본인이 만든 방에만 수정과 삭제 버튼을 노출
    const isRoomOwner = Boolean(user && room.ownerId === user.uid);

    roomElements.push(
      <div
        key={room.id}
        className="RoomList-card"
        onClick={() => onPlayRoom(room)}
      >
        <div className="RoomList-info">
          <div className="RoomList-title text-truncate">{room.title}</div>
          <div className="RoomList-meta">
            <span className="RoomList-badge level">{levelLabel}</span>
            <span className="RoomList-badge photo">
              {room.photoLabel || "기본 사진"}
            </span>
            <span className="RoomList-owner">{room.ownerName || "익명"}</span>
          </div>
        </div>

        <div className="RoomList-right">
          {isRoomOwner ? (
            <div className="RoomList-actions">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm RoomList-action-btn"
                onClick={(e) => onEditRoom(e, room)}
              >
                수정
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm RoomList-action-btn"
                onClick={(e) => onDeleteRoom(e, room)}
              >
                삭제
              </button>
            </div>
          ) : (
            <span className="RoomList-play-chip">입장 →</span>
          )}
        </div>
      </div>,
    );
  }

  let roomListContent = null;
  if (roomsLoading) {
    roomListContent = (
      <div className="RoomList-state-box">
        <div className="spinner-border text-primary mb-2" role="status" />
        <div className="small text-secondary">방 목록을 불러오는 중...</div>
      </div>
    );
  } else if (rooms.length === 0) {
    roomListContent = (
      <div className="RoomList-state-box">
        <div className="RoomList-empty-icon">🃏</div>
        <div className="fw-semibold text-dark mb-1">생성된 방이 없습니다.</div>
        <div className="small text-secondary">
          위의 <strong>게임 방 생성</strong> 버튼을 눌러 첫 번째 방을 만들어
          보세요.
        </div>
      </div>
    );
  } else {
    roomListContent = <div className="RoomList-list">{roomElements}</div>;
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
        <div className="App-header-controls">{authControl}</div>
      </header>

      <div className="App-content py-4 px-3">
        <div className="RoomList-shell card border-0 shadow-sm w-100">
          {/* 상단 청록 그라데이션 헤더 */}
          <div className="RoomList-hero">
            <button
              type="button"
              className="btn btn-sm RoomList-back-btn"
              onClick={onGoHome}
            >
              ← 뒤로
            </button>

            <div className="RoomList-hero-center">
              <h2 className="RoomList-heading">방 목록</h2>
              <p className="RoomList-subtext mb-0">
                원하는 방을 눌러 바로 게임을 시작해 보세요.
              </p>
            </div>
          </div>

          <div className="card-body p-3 p-sm-4">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
              <span className="RoomList-count">
                전체 방 <strong>{rooms.length}</strong>개
              </span>
              <button
                type="button"
                className="btn btn-primary RoomList-create-btn"
                onClick={onCreateRoom}
              >
                + 게임 방 생성
              </button>
            </div>

            {roomListContent}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default RoomList;
