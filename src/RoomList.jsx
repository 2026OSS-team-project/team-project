import React from "react";
import Footer from "./Footer";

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
        className="RoomList-item"
        onClick={() => onPlayRoom(room)}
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
              onClick={(e) => onEditRoom(e, room)}
            >
              수정
            </button>
            <button
              type="button"
              className="IndexPage-small-btn danger"
              onClick={(e) => onDeleteRoom(e, room)}
            >
              삭제
            </button>
          </div>
        )}
      </div>,
    );
  }

  let roomListContent = null;
  if (roomsLoading) {
    roomListContent = (
      <p className="RoomList-empty">방 목록을 불러오는 중...</p>
    );
  } else if (rooms.length === 0) {
    roomListContent = (
      <div className="RoomList-empty">
        생성된 방이 없습니다.
        <br />
        위의 <strong>게임 방 생성</strong> 버튼을 눌러 방을 만들어 보세요.
      </div>
    );
  } else {
    roomListContent = <div className="RoomList-items">{roomElements}</div>;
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
              type="button"
              className="IndexPage-option-btn"
              onClick={onGoHome}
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
            type="button"
            className="IndexPage-btn primary"
            onClick={onCreateRoom}
            style={{ marginBottom: 16 }}
          >
            + 게임 방 생성
          </button>

          {roomListContent}
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default RoomList;