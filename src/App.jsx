import "bootstrap/dist/css/bootstrap.min.css";
import React, { Component } from "react";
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
import { fetchPhotoUrls } from "./photoApiService";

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
    this.goRoomList = this.goRoomList.bind(this);

    this.timerId = null;
    this.startTime = null;

    const initialLevel = 2;
    const initialSize = LEVELS[initialLevel].size;

    this.state = {
      ...tileFactory.newGame(initialSize),
      page: "index",
      initialIndexStep: "mode",
      gameId: 0,
      level: initialLevel,
      photoMode: "default",
      customGame: null,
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
      const result = await saveBestRecord(
        this.state.user,
        level,
        timeMs,
        moves,
      );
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
          initialStep={this.state.initialIndexStep}
          onStartGame={this.startGame}
          user={this.state.user}
          onGoogleLogin={this.handleGoogleLogin}
          onLogout={this.handleLogout}
        />
      );
    }

    const gridSize = LEVELS[this.state.level].size;

    let unmatchCount = 0;
    for (let i = 0; i < this.state.tiles.length; i++) {
      const tile = this.state.tiles[i];
      if (!tile.flipped && this.state.temporaryFlippedTiles[tile.id]) {
        unmatchCount++;
      }
    }
    const lock = unmatchCount >= 2;

    return (
      <div className="App">
        <AppHeader
          moves={this.state.moves}
          elapsedMs={this.state.elapsedMs}
          onNewGame={this.onNewGame}
          onRestart={this.onRestartGame}
          onGoHome={this.goHome}
          onGoRoomList={this.goRoomList}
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
      const modifiedTiles = [];
      let gameWon = true;

      for (let i = 0; i < this.state.tiles.length; i++) {
        const t = this.state.tiles[i];
        let nextTile = t;

        if (t.id === tile.id || t.id === matchingTile.tile.id) {
          nextTile = {
            ...t,
            flipped: true,
          };
        }

        if (!nextTile.flipped) {
          gameWon = false;
        }
        modifiedTiles.push(nextTile);
      }

      if (gameWon) {
        let finalTimeMs = this.state.elapsedMs;
        if (this.startTime) {
          finalTimeMs = Date.now() - this.startTime;
        }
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

  buildCustomTiles(gridSize, customGame) {
    const totalTiles = gridSize * gridSize;
    const pairCount = Math.floor(totalTiles / 2);

    let sourceImages = [];
    if (customGame && customGame.images) {
      sourceImages = customGame.images;
    }

    // 사진이 필요 쌍 수보다 많으면 랜덤 선택, 적거나 같으면 전부 사용
    let chosenCustom = [];
    if (sourceImages.length > pairCount) {
      chosenCustom = randomSubarray(sourceImages, pairCount);
    } else {
      chosenCustom = sourceImages.slice();
    }

    const pairs = [];
    for (let i = 0; i < chosenCustom.length; i++) {
      pairs.push({
        name: `custom-${i}`,
        logo: chosenCustom[i],
        isBonus: false,
        flipped: false,
      });
      pairs.push({
        name: `custom-${i}`,
        logo: chosenCustom[i],
        isBonus: false,
        flipped: false,
      });
    }

    // 사진이 부족하면 기본 타일에서 모자란 쌍 수만큼 섞어 넣기
    if (chosenCustom.length < pairCount) {
      const missingCount = pairCount - chosenCustom.length;
      const defaultGame = tileFactory.newGame(gridSize);
      const uniqueDefaults = [];
      const seenNames = [];

      for (let i = 0; i < defaultGame.tiles.length; i++) {
        const t = defaultGame.tiles[i];
        if (t.isBonus) continue;
        if (!seenNames.includes(t.name)) {
          seenNames.push(t.name);
          uniqueDefaults.push(t);
        }
        if (uniqueDefaults.length === missingCount) {
          break;
        }
      }

      for (let i = 0; i < uniqueDefaults.length; i++) {
        pairs.push({
          name: `default-fill-${i}`,
          logo: uniqueDefaults[i].logo,
          isBonus: false,
          flipped: false,
        });
        pairs.push({
          name: `default-fill-${i}`,
          logo: uniqueDefaults[i].logo,
          isBonus: false,
          flipped: false,
        });
      }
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

    const tiles = [];
    for (let i = 0; i < shuffled.length; i++) {
      tiles.push({
        ...shuffled[i],
        id: i,
      });
    }

    return tiles;
  }

  startGame(selectedLevel, photoMode, customGame = null) {
    this.resetTimer();
    const size = LEVELS[selectedLevel].size;

    if (photoMode === "custom" && customGame) {
      const tiles = this.buildCustomTiles(size, customGame);
      this.setState((prevState) => ({
        tiles,
        moves: 0,
        gameState: GAME_STARTED,
        temporaryFlippedTiles: {},
        page: "game",
        level: selectedLevel,
        photoMode: "custom",
        customGame: customGame,
        loading: false,
        error: null,
        elapsedMs: 0,
        isNewRecord: false,
        bestTimeMs: null,
        gameId: prevState.gameId + 1,
      }));
      return;
    }

    if (photoMode !== "default") {
      this.setState(
        {
          page: "game",
          level: selectedLevel,
          photoMode: photoMode,
          customGame: null,
          elapsedMs: 0,
          isNewRecord: false,
          bestTimeMs: null,
        },
        () => {
          this.loadApiPhotos(size, photoMode);
        },
      );
      return;
    }

    this.setState((prevState) => ({
      ...tileFactory.newGame(size),
      page: "game",
      level: selectedLevel,
      photoMode: "default",
      customGame: null,
      loading: false,
      error: null,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
      gameId: prevState.gameId + 1,
    }));
  }

  onRestartGame() {
    this.resetTimer();
    this.setState((prevState) => {
      const resetTiles = [];
      for (let i = 0; i < prevState.tiles.length; i++) {
        const tile = prevState.tiles[i];
        resetTiles.push({
          ...tile,
          flipped: Boolean(tile.isBonus),
        });
      }

      return {
        moves: 0,
        elapsedMs: 0,
        isNewRecord: false,
        bestTimeMs: null,
        gameState: GAME_STARTED,
        temporaryFlippedTiles: {},
        tiles: resetTiles,
      };
    });
  }

  onNewGame() {
    this.resetTimer();
    const gridSize = LEVELS[this.state.level].size;

    if (this.state.photoMode === "custom" && this.state.customGame) {
      const tiles = this.buildCustomTiles(gridSize, this.state.customGame);
      this.setState((prevState) => ({
        tiles,
        moves: 0,
        gameState: GAME_STARTED,
        temporaryFlippedTiles: {},
        loading: false,
        error: null,
        elapsedMs: 0,
        isNewRecord: false,
        bestTimeMs: null,
        gameId: prevState.gameId + 1,
      }));
      return;
    }

    if (this.state.photoMode !== "default") {
      this.loadApiPhotos(gridSize, this.state.photoMode);
      return;
    }

    this.setState((prevState) => ({
      ...tileFactory.newGame(gridSize),
      photoMode: "default",
      customGame: null,
      loading: false,
      error: null,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
      gameId: prevState.gameId + 1,
    }));
  }

  goHome() {
    this.resetTimer();
    this.setState({ page: "index", initialIndexStep: "mode", elapsedMs: 0 });
  }

  goRoomList() {
    this.resetTimer();
    this.setState({ page: "index", initialIndexStep: "rooms", elapsedMs: 0 });
  }
  _getMatchingTile(tile) {
    let matchingTile = null;
    for (let i = 0; i < this.state.tiles.length; i++) {
      const t = this.state.tiles[i];
      if (t.id !== tile.id && t.name === tile.name) {
        matchingTile = t;
        break;
      }
    }

    if (!matchingTile) {
      return { tile: null, temporarilyFlipped: false };
    }

    return {
      tile: matchingTile,
      temporarilyFlipped: this.state.temporaryFlippedTiles[matchingTile.id],
    };
  }

  loadApiPhotos = async (
    gridSize = LEVELS[this.state.level].size,
    mode = this.state.photoMode,
  ) => {
    this.resetTimer();
    const totalTiles = gridSize * gridSize;
    const pairCount = Math.floor(totalTiles / 2);

    this.setState({
      loading: true,
      error: null,
      photoMode: mode,
      customGame: null,
      elapsedMs: 0,
      isNewRecord: false,
      bestTimeMs: null,
    });

    try {
      const urls = await fetchPhotoUrls(mode, pairCount);
      const pairs = [];

      for (let i = 0; i < urls.length; i++) {
        pairs.push({
          name: `${mode}-${i}`,
          logo: urls[i],
          isBonus: false,
          flipped: false,
        });
        pairs.push({
          name: `${mode}-${i}`,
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

      const tiles = [];
      for (let i = 0; i < shuffled.length; i++) {
        tiles.push({
          ...shuffled[i],
          id: i,
        });
      }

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
