import React, { Component } from "react";
import PropTypes from "prop-types";

import "./Tile.css";

class Tile extends Component {
  constructor(props) {
    super(props);

    this.state = {
      flipped: props.flipped,
      pendingAnimationId: 0,
      prevFlippedProp: props.flipped,
      initialized: false,
    };
  }

  componentDidMount() {
    // Enable animations after initial render
    requestAnimationFrame(() => {
      this.setState({ initialized: true });
    });
  }

  render() {
    const classes = [
      "Tile-card",
      this.state.flipped ? "flipped" : "",
      !this.state.initialized ? "no-transition" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <section className="Tile-container" onClick={this._flipCard.bind(this)}>
        <div className={classes}>
          <figure className="front">
            <div className="front-content">
              <span className="question-mark">?</span>
            </div>
          </figure>
          <figure className="back">
            {this.props.isBonus ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "100%",
                  height: "100%",
                  fontSize: "28px",
                  backgroundColor: "#ffe082",
                }}
              >
                ★
              </div>
            ) : (
              <div style={this._getCardStyles(this.props.logo)} />
            )}
          </figure>
        </div>
      </section>
    );
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    if (nextProps.flipped !== prevState.prevFlippedProp) {
      return {
        flipped: nextProps.flipped,
        prevFlippedProp: nextProps.flipped,
        pendingAnimationId: 0,
      };
    }
    return null;
  }

  componentDidUpdate(prevProps, prevState) {
    if (prevState.flipped !== this.state.flipped) {
      this.props.onFlip(this.props.id, this.state.flipped);
    }
    if (
      prevProps.flipped !== this.props.flipped &&
      this.props.flipped !== prevState.flipped
    ) {
      this._cancelAnimation();
    }
    // 짝이 안 맞는 카드 2장이 열려 lock이 true가 되면, 열려 있던 두 카드 모두 0.8초 뒤 닫기
    if (
      !prevProps.lock &&
      this.props.lock &&
      this.state.flipped &&
      !this.props.flipped
    ) {
      this._enqueueAnimation(800);
    }
  }

  _enqueueAnimation(interval = 2000) {
    const timeout = setTimeout(this._internalFlipCard.bind(this), interval);
    this.setState({
      pendingAnimationId: timeout,
    });
  }

  _cancelAnimation() {
    if (this.state.pendingAnimationId) {
      clearTimeout(this.state.pendingAnimationId);
      this.setState({
        pendingAnimationId: 0,
      });
    }
  }

  _flipCard() {
    if (this.props.lock || this.props.flipped || this.state.flipped) {
      return;
    }
    this._internalFlipCard();

    // Call public callback
    this.props.onClick();
  }

  _internalFlipCard() {
    this.setState((prevState, props) => {
      if (!props.flipped) {
        return {
          flipped: !prevState.flipped,
          pendingAnimationId: 0,
        };
      } else {
        // If props.flipped is True then this card cannot be flipped again
        return {
          flipped: true,
          pendingAnimationId: 0,
        };
      }
    });
  }

  _getCardStyles(logo = "default.png") {
    const safeLogo = logo || "default.png";
    const isExternalImage =
      safeLogo.startsWith("http") || safeLogo.startsWith("data:image");

    let imageUrl = `assets/${safeLogo}`;
    let imageSize = 48;

    if (isExternalImage) {
      imageUrl = safeLogo;
      imageSize = "cover";
    }

    return {
      backgroundImage: `url('${imageUrl}')`,
      backgroundRepeat: "no-repeat",
      backgroundPosition: "center center",
      backgroundOrigin: "border-box",
      backgroundSize: imageSize,
      width: "100%",
      height: "100%",
    };
  }
}

Tile.propTypes = {
  onClick: PropTypes.func.isRequired,
  onFlip: PropTypes.func.isRequired,
  flipped: PropTypes.bool,
  id: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  logo: PropTypes.string.isRequired,
};

Tile.defaultProps = {
  flipped: false,
};

export default Tile;
