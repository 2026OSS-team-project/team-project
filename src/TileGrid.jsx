import React, { Component } from "react";
import PropTypes from "prop-types";

import Tile from "./Tile";

import "./TileGrid.css";

class TileGrid extends Component {
  render() {
    const gridStyle = {
      display: "grid",
      gridTemplateColumns: `repeat(${this.props.gridSize}, auto)`,
      justifyContent: "center",
    };

    return (
      <div className="TileGrid" style={gridStyle}>
        {this.props.tiles.map((tile, i) => {
          return (
            <Tile
              key={`Tile-${this.props.gameId}-${i}`}
              lock={this.props.lock}
              onClick={this.props.onClick.bind(this, tile)}
              onFlip={this.props.onFlip}
              {...tile}
            />
          );
        })}
      </div>
    );
  }
}

TileGrid.propTypes = {
  tiles: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      name: PropTypes.string.isRequired,
      logo: PropTypes.string.isRequired,
    }),
  ).isRequired,
  gameId: PropTypes.number.isRequired,
  gridSize: PropTypes.number.isRequired,
  lock: PropTypes.bool,
  onClick: PropTypes.func.isRequired,
  onFlip: PropTypes.func.isRequired,
};

export default TileGrid;
