import React, { Component } from 'react';
import PropTypes from 'prop-types';

import RestartButton from './RestartButton';
import { GAME_STARTED, GAME_WON } from './game-states';
import { formatTime } from './rankingService';

import './GameStats.css';

class GameStats extends Component {
  render() {
    return (
      <div className="GameStats">
        {this._renderGameState()}
      </div>
    );
  }

  _renderGameState() {
    if (this.props.gameState === GAME_STARTED) {
      return null;
    }

    if (this.props.gameState === GAME_WON) {
      const { moves, elapsedMs, isNewRecord, bestTimeMs, user } = this.props;
      return (
        <div className="GameStats-Wrapper">
          <span className="GameStats-Message">
            클리어! 기록: <strong>{formatTime(elapsedMs)}</strong> ({moves}회 이동)
            {user ? (
              isNewRecord ? (
                <span> — 🎉 신기록 달성!</span>
              ) : bestTimeMs != null ? (
                <span> (내 최고: {formatTime(bestTimeMs)})</span>
              ) : null
            ) : (
              <span> (로그인하면 랭킹에 기록됩니다)</span>
            )}
          </span>
          <RestartButton onClick={this.props.onRestart} />
        </div>
      );
    }
  }
}

GameStats.propTypes = {
  gameState: PropTypes.symbol.isRequired,
  moves: PropTypes.number,
  elapsedMs: PropTypes.number,
  isNewRecord: PropTypes.bool,
  bestTimeMs: PropTypes.number,
  user: PropTypes.object,
  onRestart: PropTypes.func.isRequired,
};

GameStats.defaultProps = {
  moves: 0,
  elapsedMs: 0,
  isNewRecord: false,
  bestTimeMs: null,
  user: null,
};

export default GameStats;