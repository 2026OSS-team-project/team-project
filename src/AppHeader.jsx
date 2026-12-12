import React from "react";
import PropTypes from "prop-types";
import { formatTime } from "./rankingService";

import "./AppHeader.css";

const AppHeader = ({
  moves,
  elapsedMs,
  onNewGame,
  onGoHome,
  onGoRoomList,
}) => (
  <header className="App-header">
    <div
      className="App-header-title"
      onClick={onGoHome}
      style={{ cursor: "pointer" }}
    >
      Memory Puzzle
    </div>

    <div className="App-header-controls">
      <div className="header-nav-group">
        <button
          type="button"
          className="header-btn"
          onClick={onGoHome}
        >
          <span className="btn-icon">⌂</span>
          홈
        </button>
        <button
          type="button"
          className="header-btn"
          onClick={onGoRoomList}
        >
          <span className="btn-icon">☰</span>
          방 목록
        </button>
        <button
          type="button"
          className="header-btn primary"
          onClick={onNewGame}
        >
          <span className="btn-icon">↻</span>
          새 게임
        </button>
      </div>

      <span className="header-divider" aria-hidden="true" />

      <div className="header-stats">
        <div className="header-stat">
          <span className="stat-icon">⏱</span>
          <span className="stat-label">시간</span>
          <span className="stat-value">{formatTime(elapsedMs)}</span>
        </div>
        <div className="header-stat">
          <span className="stat-icon">🎯</span>
          <span className="stat-label">이동</span>
          <span className="stat-value">{moves}회</span>
        </div>
      </div>
    </div>
  </header>
);

AppHeader.propTypes = {
  moves: PropTypes.number,
  elapsedMs: PropTypes.number,
  onNewGame: PropTypes.func.isRequired,
  onGoHome: PropTypes.func.isRequired,
  onGoRoomList: PropTypes.func.isRequired,
};

AppHeader.defaultProps = {
  moves: 0,
  elapsedMs: 0,
};

export default AppHeader;
