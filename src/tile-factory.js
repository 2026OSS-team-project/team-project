import logos from './logos';
import randomSubarray from './random-subarray';
import { GAME_STARTED } from './game-states';

export default {
  newGame: (gridSize = 4) => {
    const totalTiles = gridSize * gridSize;
    const pairCount = Math.floor(totalTiles / 2);

    let randomLogos = randomSubarray(logos, pairCount);
    randomLogos = randomLogos.concat(randomLogos);

    const shuffled = randomSubarray(randomLogos, randomLogos.length).map((tile) => ({
      name: tile.name,
      flipped: false,
      isBonus: false,
      logo: `${tile.name.toLowerCase()}.png`,
    }));
    
    if (totalTiles % 2 === 1) {
      shuffled.splice(Math.floor(totalTiles / 2), 0, {
        name: 'bonus-tile',
        flipped: true,
        isBonus: true,
        logo: '',
      });
    }

    const tiles = shuffled.map((tile, tileId) => ({
      ...tile,
      id: tileId,
    }));

    return {
      gameState: GAME_STARTED,
      tiles,
      temporaryFlippedTiles: {},
      moves: 0,
    };
  },
};
