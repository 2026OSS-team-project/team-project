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

    const initialLevel = 2; // 기본값: Level 2 (4x4)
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
    };
  }

  componentDidMount() {
    this.unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      this.setState({ user });
    });
  }

  componentWillUnmount() {
    if (this.unsubscribeAuth) {
      this.unsubscribeAuth();
    }
  }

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
          onNewGame={this.onNewGame}
          onRestart={this.onRestartGame}
          onGoHome={this.goHome}
        />
        <div className="App-content">
          {this.state.loading && <p>Loading...</p>}
          {this.state.error && <p>{this.state.error}</p>}

          <GameStats
            moves={this.state.moves}
            gameState={this.state.gameState}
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
    const matchingTile = this._getMatchingTile(tile);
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

      this.setState({
        tiles: modifiedTiles,
        gameState: gameWon ? GAME_WON : GAME_STARTED,
      });
    }

    this.setState((prevState) => ({
      moves: prevState.moves + 1,
    }));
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
    const size = LEVELS[selectedLevel].size;

    if (useDogMode) {
      this.setState({ page: "game", level: selectedLevel }, () => {
        this.loadApiPhotos(size);
      });
    } else {
      this.setState((prevState) => ({
        ...tileFactory.newGame(size),
        page: "game",
        level: selectedLevel,
        isDogMode: false,
        gameId: prevState.gameId + 1,
      }));
    }
  }

  onRestartGame() {
    this.setState((prevState) => ({
      moves: 0,
      gameState: GAME_STARTED,
      temporaryFlippedTiles: {},
      tiles: prevState.tiles.map((tile) => ({
        ...tile,
        flipped: Boolean(tile.isBonus),
      })),
    }));
  }

  onNewGame() {
    const gridSize = LEVELS[this.state.level].size;
    if (this.state.isDogMode) {
      this.loadApiPhotos(gridSize);
      return;
    }
    this.setState((prevState) => ({
      ...tileFactory.newGame(gridSize),
      isDogMode: false,
      gameId: prevState.gameId + 1,
    }));
  }

  goHome() {
    this.setState({ page: "index" });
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
    const totalTiles = gridSize * gridSize;
    const pairCount = Math.floor(totalTiles / 2);

    this.setState({ loading: true, error: null, isDogMode: true });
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
