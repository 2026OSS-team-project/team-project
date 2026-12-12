import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import {
  getLevelRanking,
  getMyBestRecords,
  formatTime,
} from "./rankingService";
import "./RankingBoard.css";

function Avatar({ photoURL, name, size = 40 }) {
  if (photoURL) {
    return (
      <img
        src={photoURL}
        alt={name || "플레이어"}
        referrerPolicy="no-referrer"
        className="Ranking-avatar"
        style={{ width: size, height: size }}
      />
    );
  }

  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <div
      className="Ranking-avatar-fallback"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {initial}
    </div>
  );
}

function RankingBoard({ levels, initialLevel, user, onBack }) {
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [rankings, setRankings] = useState([]);
  const [myBest, setMyBest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchData() {
      setLoading(true);
      try {
        const list = await getLevelRanking(selectedLevel, 10);
        if (!active) return;
        setRankings(list);

        if (user) {
          const mine = await getMyBestRecords(user.uid, [selectedLevel]);
          if (active) setMyBest(mine[selectedLevel] ?? null);
        } else {
          setMyBest(null);
        }
      } catch (err) {
        console.error("랭킹 불러오기 실패:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchData();
    return () => {
      active = false;
    };
  }, [selectedLevel, user]);

  // 시상대 표시 순서: 2위(왼쪽) - 1위(가운데) - 3위(오른쪽)
  const podiumSlots = [
    { rank: 2, medal: "🥈", tier: "silver", item: rankings[1] || null },
    { rank: 1, medal: "👑", tier: "gold", item: rankings[0] || null },
    { rank: 3, medal: "🥉", tier: "bronze", item: rankings[2] || null },
  ];

  const restRankings = rankings.slice(3);
  const myRankIndex = user
    ? rankings.findIndex((item) => item.uid === user.uid)
    : -1;

  return (
    <div className="App">
      <header className="App-header">
        <div
          className="App-header-title"
          onClick={onBack}
          style={{ cursor: "pointer" }}
        >
          Memory Puzzle
        </div>
      </header>

      <div className="App-content py-4 px-3">
        <div className="Ranking-shell card border-0 shadow-sm w-100">
          {/* 상단 헤더 영역 */}
          <div className="Ranking-hero">
            <button
              type="button"
              className="btn btn-sm Ranking-back-btn"
              onClick={onBack}
            >
              ← 뒤로
            </button>

            <div className="Ranking-hero-center">
              <h2 className="Ranking-title">레벨별 랭킹</h2>
              <p className="Ranking-subtitle mb-0">
                {levels[selectedLevel]?.label} · TOP 10 최단 기록
              </p>
            </div>
          </div>

          <div className="card-body p-3 p-sm-4">
            {/* 레벨 선택 세그먼트 탭 */}
            <div className="Ranking-level-bar">
              {Object.entries(levels).map(([key]) => {
                const levelNum = Number(key);
                const isActive = selectedLevel === levelNum;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`Ranking-level-pill ${isActive ? "active" : ""}`}
                    onClick={() => setSelectedLevel(levelNum)}
                  >
                    Lv.{key}
                  </button>
                );
              })}
            </div>

            {/* 로그인 유저 내 기록 요약 배너 */}
            {user && (
              <div className="Ranking-my-banner">
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <Avatar
                    photoURL={user.photoURL}
                    name={user.displayName}
                    size={34}
                  />
                  <div className="text-start min-w-0">
                    <div className="Ranking-my-label">내 최고 기록</div>
                    <div className="Ranking-my-name text-truncate">
                      {user.displayName}
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                  {myRankIndex !== -1 && (
                    <span className="Ranking-my-rank-badge">
                      현재 {myRankIndex + 1}위
                    </span>
                  )}
                  <span className="Ranking-my-time">{formatTime(myBest)}</span>
                </div>
              </div>
            )}

            {/* 본문 상태별 렌더링 */}
            {loading ? (
              <div className="Ranking-state-box">
                <div
                  className="spinner-border text-primary mb-2"
                  role="status"
                />
                <div className="small text-secondary">
                  랭킹을 불러오는 중입니다...
                </div>
              </div>
            ) : rankings.length === 0 ? (
              <div className="Ranking-state-box">
                <div className="Ranking-empty-icon">🏆</div>
                <div className="fw-semibold text-dark mb-1">
                  아직 등록된 기록이 없어요
                </div>
                <div className="small text-secondary">
                  {levels[selectedLevel]?.label} 첫 번째 1위의 주인공이 되어
                  보세요!
                </div>
              </div>
            ) : (
              <>
                {/* TOP 3 시상대 */}
                <div className="Ranking-podium">
                  {podiumSlots.map(({ rank, medal, tier, item }) => {
                    if (!item) {
                      return (
                        <div
                          key={rank}
                          className={`Ranking-podium-card ${tier} empty`}
                        >
                          <div className="Ranking-podium-rank">{rank}위</div>
                          <div className="Ranking-podium-empty-text">
                            도전 대기중
                          </div>
                        </div>
                      );
                    }

                    const isMe = Boolean(user && item.uid === user.uid);
                    return (
                      <div
                        key={item.id}
                        className={`Ranking-podium-card ${tier} ${isMe ? "is-me" : ""}`}
                      >
                        <div className="Ranking-podium-medal">{medal}</div>
                        <div className="Ranking-podium-avatar-wrap">
                          <Avatar
                            photoURL={item.photoURL}
                            name={item.displayName}
                            size={rank === 1 ? 54 : 44}
                          />
                          <span className={`Ranking-rank-dot ${tier}`}>
                            {rank}
                          </span>
                        </div>

                        <div className="Ranking-podium-name">
                          <span className="text-truncate">
                            {item.displayName}
                          </span>
                          {isMe && <span className="Ranking-me-tag">나</span>}
                        </div>

                        <div className="Ranking-podium-time">
                          {formatTime(item.timeMs)}
                        </div>
                        <div className="Ranking-podium-moves">
                          {item.moves}회 이동
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 4위 ~ 10위 리스트 */}
                {restRankings.length > 0 && (
                  <div className="Ranking-list">
                    {restRankings.map((item, idx) => {
                      const rank = idx + 4;
                      const isMe = Boolean(user && item.uid === user.uid);
                      return (
                        <div
                          key={item.id}
                          className={`Ranking-row ${isMe ? "is-me" : ""}`}
                        >
                          <div className="Ranking-row-left">
                            <span className="Ranking-row-num">{rank}</span>
                            <Avatar
                              photoURL={item.photoURL}
                              name={item.displayName}
                              size={34}
                            />
                            <div className="Ranking-row-name-wrap">
                              <span className="Ranking-row-name text-truncate">
                                {item.displayName}
                              </span>
                              {isMe && (
                                <span className="Ranking-me-tag">나</span>
                              )}
                            </div>
                          </div>

                          <div className="Ranking-row-right">
                            <span className="Ranking-row-time">
                              {formatTime(item.timeMs)}
                            </span>
                            <span className="Ranking-row-moves">
                              {item.moves}회
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default RankingBoard;
