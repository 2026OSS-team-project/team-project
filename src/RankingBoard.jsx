import React, { useEffect, useState } from "react";
import Footer from "./Footer";
import {
  getLevelRanking,
  getMyBestRecords,
  formatTime,
} from "./rankingService";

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

  return (
    <div className="App">
      <header className="App-header">
        <div
          className="App-header-title"
          onClick={onBack}
          style={{ cursor: "pointer" }}
        >
          Memory Puzzle - 랭킹
        </div>
      </header>

      <div className="App-content">
        <div className="IndexPage-card" style={{ maxWidth: 520 }}>
          {/* 제목 왼쪽에 뒤로가기 버튼 배치 */}
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 8,
            }}
          >
            <button
              className="IndexPage-option-btn"
              onClick={onBack}
              style={{
                position: "absolute",
                left: 0,
                minHeight: 34,
                padding: "4px 10px",
                fontSize: 13,
              }}
            >
              ← 뒤로
            </button>
            <h2 className="IndexPage-heading" style={{ margin: 0 }}>
              레벨별 랭킹 (TOP 10)
            </h2>
          </div>

          {/* 레벨 선택 탭 */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              justifyContent: "center",
              margin: "16px 0",
            }}
          >
            {Object.entries(levels).map(([key]) => {
              const levelNum = Number(key);
              const isActive = selectedLevel === levelNum;
              return (
                <button
                  key={key}
                  className={`IndexPage-option-btn ${isActive ? "active" : ""}`}
                  style={{ minHeight: 36, padding: "6px 10px", fontSize: 13 }}
                  onClick={() => setSelectedLevel(levelNum)}
                >
                  Lv.{key}
                </button>
              );
            })}
          </div>

          <p className="IndexPage-subtext" style={{ marginBottom: 12 }}>
            {levels[selectedLevel].label} 기준
            {user && (
              <>
                {" · "}
                <strong>내 최고 기록: {formatTime(myBest)}</strong>
              </>
            )}
          </p>

          {loading ? (
            <p>랭킹을 불러오는 중...</p>
          ) : rankings.length === 0 ? (
            <p style={{ color: "#666", padding: "20px 0" }}>
              아직 등록된 기록이 없습니다. 첫 기록을 세워보세요!
            </p>
          ) : (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 14,
              }}
            >
              <thead>
                <tr
                  style={{ borderBottom: "2px solid #4a7c7c", color: "#333" }}
                >
                  <th style={{ padding: "8px 4px" }}>순위</th>
                  <th style={{ padding: "8px 4px", textAlign: "left" }}>
                    플레이어
                  </th>
                  <th style={{ padding: "8px 4px" }}>기록</th>
                  <th style={{ padding: "8px 4px" }}>이동</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((item, idx) => {
                  const isMe = user && item.uid === user.uid;
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid #eee",
                        backgroundColor: isMe ? "#eef7f7" : "transparent",
                        fontWeight: isMe ? 700 : 400,
                      }}
                    >
                      <td style={{ padding: "8px 4px" }}>
                        {idx === 0
                          ? "🥇"
                          : idx === 1
                            ? "🥈"
                            : idx === 2
                              ? "🥉"
                              : idx + 1}
                      </td>
                      <td
                        style={{
                          padding: "8px 4px",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        {item.photoURL && (
                          <img
                            src={item.photoURL}
                            alt=""
                            referrerPolicy="no-referrer"
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: "50%",
                            }}
                          />
                        )}
                        <span>{item.displayName}</span>
                      </td>
                      <td style={{ padding: "8px 4px" }}>
                        {formatTime(item.timeMs)}
                      </td>
                      <td style={{ padding: "8px 4px" }}>{item.moves}회</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default RankingBoard;
