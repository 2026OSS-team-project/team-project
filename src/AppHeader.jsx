import React from 'react';
import PropTypes from 'prop-types';
import { formatTime } from './rankingService';

import './AppHeader.css';

const AppHeader = ({
  moves,
  elapsedMs,
  onNewGame,
  onRestart,
  onGoHome,
  onGoRoomList,
}) => (
  <header className="App-header">
    <div
      className="App-header-title"
      onClick={onGoHome}
      style={{ cursor: 'pointer' }}
    >
      React Puzzle Games - Memory Puzzle
    </div>
    <div className="App-header-controls">
      <button className="header-btn" onClick={onGoHome}>
        <span className="btn-icon">⌂</span>
        HOME
      </button>
      <button className="header-btn" onClick={onGoRoomList}>
        <span className="btn-icon">☰</span>
        방 목록
      </button>
      <button className="header-btn" onClick={onNewGame}>
        <span className="btn-icon">⏻</span>
        NEW GAME
      </button>
      <button className="header-btn" onClick={onRestart}>
        <span className="btn-icon">↻</span>
        RESET GAME
      </button>
      <div className="header-stat">
        <span className="stat-icon">⏱</span>
        Time:<span className="stat-value">{formatTime(elapsedMs)}</span>
      </div>
      <div className="header-stat">
        <span className="stat-icon">🎯</span>
        Moves:<span className="stat-value">{moves}</span>
      </div>
    </div>
  </header>
);

AppHeader.propTypes = {
  moves: PropTypes.number,
  elapsedMs: PropTypes.number,
  onNewGame: PropTypes.func.isRequired,
  onRestart: PropTypes.func.isRequired,
  onGoHome: PropTypes.func.isRequired,
  onGoRoomList: PropTypes.func.isRequired,
};

AppHeader.defaultProps = {
  moves: 0,
  elapsedMs: 0,
};

export default AppHeader;
