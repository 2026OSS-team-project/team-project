import React, { Component } from "react";
import axios from "axios";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";

import TileGrid from "./TileGrid";
import AppHeader from "./AppHeader";
import Footer from "./Footer";
import GameStats from "./GameStats";
import IndexPage from "./indexPage";
import tileFactory from "./tile-factory";
import { GAME_WON, GAME_STARTED } from "./game-states";
import randomSubarray from "./random-subarray";
import { auth, googleProvider } from "./firebase";
import { saveBestRecord } from "./rankingService";

import "./App.css";

const LEVELS = {
  1: { label: "Level 1 (3x3)", size: 3 },
  2: { label: "Level 2 (4x4)", size: 4 },
  3: { label: "Level 3 (5x5)", size: 5 },
  4: { label: "Level 4 (6x6)", size: 6 },
  5: { label: "Level 5 (7x7)", size: 7 },
};

class App extends Component {
  constructor(props) {
    super(props);

    this.onTileClick = this.onTileClick.bind(this);
    this.onTileFlip = this.onTileFlip.bind(this);
    this.onRestartGame = this.onRestartGame.bind(this);
    this.onNewGame = this.onNewGame.bind(this);
    this.startGame = this.startGame.bind(this);
    this.goHome = this.goHome.bind(this);

    this.timerId = null;
    this.startTime = null;

    const initialLevel = 2;
    const initialSize = LEVELS[initialLevel].size;

    this.state = {
      ...tileFactory.newGame(initialSize),
      page: "index",
      gameId: 0,
      level: initialLevel,
      isDogMode: false,
      loading: false,
      error: null,
      user: null,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
    };
  }

  componentDidMount() {
    this.unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      this.setState({ user });
    });
  }

  componentWillUnmount() {
    this.stopTimer();
    if (this.unsubscribeAuth) {
      this.unsubscribeAuth();
    }
  }

  startTimer() {
    if (this.timerId) return;
    this.startTime = Date.now();
    this.timerId = setInterval(() => {
      this.setState({ elapsedMs: Date.now() - this.startTime });
    }, 100);
  }

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  resetTimer() {
    this.stopTimer();
    this.startTime = null;
  }

  handleSaveRecord = async (level, timeMs, moves) => {
    if (!this.state.user) return;
    try {
      const result = await saveBestRecord(this.state.user, level, timeMs, moves);
      this.setState({
        isNewRecord: result.isNewRecord,
        bestTimeMs: result.bestTimeMs,
      });
    } catch (err) {
      console.error("최고 기록 저장 실패:", err);
    }
  };

  handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Google 로그인 실패:", err);
      alert("로그인에 실패했습니다.");
    }
  };

  handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("로그아웃 실패:", err);
    }
  };

  render() {
    if (this.state.page === "index") {
      return (
        <IndexPage
          levels={LEVELS}
          initialLevel={this.state.level}
          onStartGame={this.startGame}
          user={this.state.user}
          onGoogleLogin={this.handleGoogleLogin}
          onLogout={this.handleLogout}
        />
      );
    }

    const gridSize = LEVELS[this.state.level].size;
    const UnmatchCount = this.state.tiles.filter(
      (tile) => !tile.flipped && this.state.temporaryFlippedTiles[tile.id],
    ).length;
    const lock = UnmatchCount >= 2;

    return (
      <div className="App">
        <AppHeader
          moves={this.state.moves}
          elapsedMs={this.state.elapsedMs}
          onNewGame={this.onNewGame}
          onRestart={this.onRestartGame}
          onGoHome={this.goHome}
        />
        <div className="App-content">
          {this.state.loading && <p>Loading...</p>}
          {this.state.error && <p>{this.state.error}</p>}

          <GameStats
            moves={this.state.moves}
            elapsedMs={this.state.elapsedMs}
            gameState={this.state.gameState}
            isNewRecord={this.state.isNewRecord}
            bestTimeMs={this.state.bestTimeMs}
            user={this.state.user}
            onRestart={this.onRestartGame}
          />
          <TileGrid
            tiles={this.state.tiles}
            gameId={this.state.gameId}
            gridSize={gridSize}
            lock={lock}
            onClick={this.onTileClick}
            onFlip={this.onTileFlip}
          />
        </div>
        <Footer />
      </div>
    );
  }

  onTileClick(tile) {
    // 첫 카드 클릭 시 타이머 시작
    if (!this.timerId && this.state.gameState === GAME_STARTED) {
      this.startTimer();
    }

    const matchingTile = this._getMatchingTile(tile);
    const nextMoves = this.state.moves + 1;

    if (matchingTile.temporarilyFlipped) {
      const modifiedTiles = [].concat(this.state.tiles).map((t) => {
        if (t.id === tile.id || t.id === matchingTile.tile.id) {
          return {
            ...t,
            flipped: true,
          };
        }
        return t;
      });

      const gameWon = modifiedTiles.reduce(
        (result, t) => result && t.flipped,
        true,
      );

      if (gameWon) {
        const finalTimeMs = this.startTime
          ? Date.now() - this.startTime
          : this.state.elapsedMs;
        this.stopTimer();

        this.setState({
          tiles: modifiedTiles,
          gameState: GAME_WON,
          moves: nextMoves,
          elapsedMs: finalTimeMs,
        });
        this.handleSaveRecord(this.state.level, finalTimeMs, nextMoves);
        return;
      }

      this.setState({
        tiles: modifiedTiles,
        gameState: GAME_STARTED,
        moves: nextMoves,
      });
      return;
    }

    this.setState({ moves: nextMoves });
  }

  onTileFlip(tileId, isFlipped) {
    this.setState((prevState) => ({
      temporaryFlippedTiles: {
        ...prevState.temporaryFlippedTiles,
        [tileId]: isFlipped,
      },
    }));
  }

  startGame(selectedLevel, useDogMode) {
    this.resetTimer();
    const size = LEVELS[selectedLevel].size;

    if (useDogMode) {
      this.setState(
        {
          page: "game",
          level: selectedLevel,
          elapsedMs: 0,
          isNewRecord: false,
          bestTimeMs: null,
        },
        () => {
          this.loadApiPhotos(size);
        },
      );
    } else {
      this.setState((prevState) => ({
        ...tileFactory.newGame(size),
        page: "game",
        level: selectedLevel,
        isDogMode: false,
        elapsedMs: 0,
        isNewRecord: false,
        bestTimeMs: null,
        gameId: prevState.gameId + 1,
      }));
    }
  }

  onRestartGame() {
    this.resetTimer();
    this.setState((prevState) => ({
      moves: 0,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
      gameState: GAME_STARTED,
      temporaryFlippedTiles: {},
      tiles: prevState.tiles.map((tile) => ({
        ...tile,
        flipped: Boolean(tile.isBonus),
      })),
    }));
  }

  onNewGame() {
    this.resetTimer();
    const gridSize = LEVELS[this.state.level].size;
    if (this.state.isDogMode) {
      this.loadApiPhotos(gridSize);
      return;
    }
    this.setState((prevState) => ({
      ...tileFactory.newGame(gridSize),
      isDogMode: false,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
      gameId: prevState.gameId + 1,
    }));
  }

  goHome() {
    this.resetTimer();
    this.setState({ page: "index", elapsedMs: 0 });
  }

  _getMatchingTile(tile) {
    const matchingTile = this.state.tiles.find(
      (t) => t.id !== tile.id && t.name === tile.name,
    );

    if (!matchingTile) {
      return { tile: null, temporarilyFlipped: false };
    }

    return {
      tile: matchingTile,
      temporarilyFlipped: this.state.temporaryFlippedTiles[matchingTile.id],
    };
  }

  loadApiPhotos = async (gridSize = LEVELS[this.state.level].size) => {
    this.resetTimer();
    const totalTiles = gridSize * gridSize;
    const pairCount = Math.floor(totalTiles / 2);

    this.setState({
      loading: true,
      error: null,
      isDogMode: true,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
    });
    try {
      const res = await axios.get(
        `https://dog.ceo/api/breeds/image/random/${pairCount}`,
      );
      const urls = res.data.message;
      const pairs = [];
      for (let i = 0; i < urls.length; i++) {
        pairs.push({
          name: `dog-${i}`,
          logo: urls[i],
          isBonus: false,
          flipped: false,
        });
        pairs.push({
          name: `dog-${i}`,
          logo: urls[i],
          isBonus: false,
          flipped: false,
        });
      }

      const shuffled = randomSubarray(pairs, pairs.length);

      if (totalTiles % 2 === 1) {
        shuffled.splice(Math.floor(totalTiles / 2), 0, {
          name: "bonus-tile",
          logo: "",
          isBonus: true,
          flipped: true,
        });
      }

      const tiles = shuffled.map((item, id) => ({
        ...item,
        id,
      }));

      this.setState((prev) => ({
        tiles,
        moves: 0,
        gameState: GAME_STARTED,
        temporaryFlippedTiles: {},
        gameId: prev.gameId + 1,
      }));
    } catch (err) {
      this.setState({ error: "이미지를 불러오지 못했습니다." });
    } finally {
      this.setState({ loading: false });
    }
  };
}

export default App;