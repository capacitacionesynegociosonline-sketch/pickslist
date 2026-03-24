"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./page.module.css";

type Result = "PENDING" | "WON" | "LOST" | "VOID";

type UserBet = { id: number; followed: boolean; amount: string } | null;

type Prediction = {
  id: number;
  sportType: string;
  match: string;
  betType: string;
  odds: string;
  stake: string;
  matchTime?: string;
  league?: string;
  analysis?: string;
  betLink: string;
  result: Result;
  profit?: number | null;
  roi?: number | null;
  personalProfit?: number | null;
  personalRoi?: number | null;
  userBet?: UserBet;
};

type TodayResponse = {
  date: string;
  isAvailable: boolean;
  predictions: Prediction[];
};

type HistoryJornada = {
  id: number;
  date: string;
  predictions: Prediction[];
  dayProfit: number;
  dayRoi: number | null;
  pDayProfit: number;
  pDayRoi: number | null;
};

type MonthGroupStats = {
  totalBets: number;
  wins: number;
  losses: number;
  voids: number;
  totalProfit: number;
  globalYield: number;
};

type MonthGroupPersonalStats = {
  totalBets: number;
  wins: number;
  losses: number;
  voids: number;
  totalProfit: number;
  personalYield: number;
};

type HistoryMonth = {
  monthKey: string;
  label: string;
  jornadas: HistoryJornada[];
  stats: MonthGroupStats;
  personalStats: MonthGroupPersonalStats;
};

type HistoryResponse = {
  months: HistoryMonth[];
  todayTracked: HistoryJornada | null;
  stats: MonthGroupStats;
  personalStats: MonthGroupPersonalStats;
};

const EMPTY_STATS: MonthGroupStats = { totalBets: 0, wins: 0, losses: 0, voids: 0, totalProfit: 0, globalYield: 0 };
const EMPTY_PERSONAL: MonthGroupPersonalStats = { totalBets: 0, wins: 0, losses: 0, voids: 0, totalProfit: 0, personalYield: 0 };

function normalizeHistory(raw: Record<string, unknown>): HistoryResponse {
  const r = raw as Partial<HistoryResponse> & Record<string, unknown>;
  const months = (Array.isArray(r.months) ? r.months : []).map((m: Partial<HistoryMonth>) => ({
    monthKey: m.monthKey ?? "",
    label: m.label ?? "",
    jornadas: (Array.isArray(m.jornadas) ? m.jornadas : []).map((j: Partial<HistoryJornada>) => ({
      ...j,
      predictions: Array.isArray(j.predictions) ? j.predictions : [],
    } as HistoryJornada)),
    stats: m.stats ?? { ...EMPTY_STATS },
    personalStats: m.personalStats ?? { ...EMPTY_PERSONAL },
  }));

  const todayTracked = r.todayTracked
    ? { ...r.todayTracked, predictions: Array.isArray(r.todayTracked.predictions) ? r.todayTracked.predictions : [] }
    : null;

  return {
    months,
    todayTracked,
    stats: r.stats ?? { ...EMPTY_STATS },
    personalStats: r.personalStats ?? { ...EMPTY_PERSONAL },
  };
}

const SPORT_ICON: Record<string, string> = {
  futbol: "⚽",
  nba: "🏀",
  nfl: "🏈",
  tenis: "🎾",
  mlb: "⚾",
  hockey: "🏒",
  ufc: "🥊",
};

/** Returns today as YYYY-MM-DD in local time. */
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const RESULT_CONFIG: Record<Result, { label: string; icon: string }> = {
  PENDING: { label: "Pendiente", icon: "⏳" },
  WON: { label: "Ganada", icon: "✅" },
  LOST: { label: "Perdida", icon: "❌" },
  VOID: { label: "Anulada", icon: "↩️" },
};

type Stage = "idle" | "analyzing" | "done" | "history";

const ANALYSIS_STEPS = [
  "Escaneando mercados deportivos",
  "Calculando probabilidades de valor",
  "Filtrando picks de alto rendimiento",
  "Validando cuotas en tiempo real",
  "Confirmando selecciones definitivas",
];

const STEP_DURATION = 900;

export default function DashboardPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();

  const apiUrl = useMemo(
    () => process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000",
    [],
  );

  const [stage, setStage] = useState<Stage>("idle");
  const [activeStep, setActiveStep] = useState(0);
  const [todayData, setTodayData] = useState<TodayResponse | null>(null);
  const [historyData, setHistoryData] = useState<HistoryResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [userBetsMap, setUserBetsMap] = useState<Record<number, { followed: boolean; amount: string }>>({});
  const [historyTab, setHistoryTab] = useState<"tipster" | "personal">("tipster");
  const [analysisModal, setAnalysisModal] = useState<string | null>(null);
  const [error, setError] = useState("");
  const abortRef = useRef(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // Cancel in-flight animation on unmount
  useEffect(() => {
    return () => {
      abortRef.current = true;
    };
  }, []);

  // Initialize userBetsMap when today's data arrives
  useEffect(() => {
    if (!todayData) return;
    const initial: Record<number, { followed: boolean; amount: string }> = {};
    for (const p of todayData.predictions) {
      if (p.userBet) {
        initial[p.id] = { followed: p.userBet.followed, amount: String(p.userBet.amount) };
      }
    }
    setUserBetsMap(initial);
  }, [todayData]);

  const saveUserBet = useCallback(
    async (predictionId: number, followed: boolean, amount: string) => {
      await fetch(`${apiUrl}/user-bets/${predictionId}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ followed, amount: parseFloat(amount) || 0 }),
      });
      // Invalidate history cache so personal tab reloads fresh
      setHistoryData(null);
    },
    [apiUrl, token],
  );

  const handleToggleFollow = useCallback(
    (predictionId: number, followed: boolean, defaultStake: string) => {
      const amount = followed ? defaultStake : "0";
      setUserBetsMap((prev) => ({ ...prev, [predictionId]: { followed, amount } }));
      void saveUserBet(predictionId, followed, amount);
    },
    [saveUserBet],
  );

  const handleAmountChange = useCallback((predictionId: number, amount: string) => {
    setUserBetsMap((prev) => ({ ...prev, [predictionId]: { ...prev[predictionId], amount } }));
  }, []);

  const handleAmountBlur = useCallback(
    (predictionId: number) => {
      const state = userBetsMap[predictionId];
      if (state?.followed) void saveUserBet(predictionId, state.followed, state.amount);
    },
    [userBetsMap, saveUserBet],
  );

  const loadTodayData = useCallback(async (): Promise<TodayResponse> => {
    const res = await fetch(`${apiUrl}/jornadas/today?date=${localToday()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json()) as TodayResponse | { message?: string };
    if (!res.ok) {
      const msg =
        typeof data === "object" && data !== null && "message" in data
          ? String(data.message)
          : "No se pudo obtener la jornada";
      throw new Error(msg);
    }
    return data as TodayResponse;
  }, [apiUrl, token]);

  const startAnalysis = useCallback(async () => {
    abortRef.current = false;
    setStage("analyzing");
    setActiveStep(0);
    setError("");

    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    // Fire the API call immediately — in parallel with the animation
    const dataPromise = loadTodayData().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Error inesperado");
      return null;
    });

    // Advance through each analysis step
    for (let i = 1; i <= ANALYSIS_STEPS.length; i++) {
      await sleep(STEP_DURATION);
      if (abortRef.current) return;
      setActiveStep(i);
    }

    // Dramatic final pause
    await sleep(420);
    if (abortRef.current) return;

    const data = await dataPromise;
    if (abortRef.current) return;

    if (data) {
      setTodayData(data);
      setStage("done");
    } else {
      setStage("idle");
    }
  }, [loadTodayData]);

  const resetToIdle = useCallback(() => {
    abortRef.current = true;
    setStage("idle");
    setTodayData(null);
    setError("");
    setActiveStep(0);
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setError("");
    try {
      const res = await fetch(`${apiUrl}/jornadas/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        throw new Error(
          typeof data === "object" && data !== null && "message" in data ? String(data.message) : "Error al cargar historial",
        );
      }
      setHistoryData(normalizeHistory(data));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setHistoryLoading(false);
    }
  }, [apiUrl, token]);

  const openHistory = useCallback(() => {
    setStage("history");
    if (!historyData) void loadHistory();
  }, [historyData, loadHistory]);

  if (loading || (!loading && !user)) return null;

  const wonCount = todayData?.predictions.filter((p) => p.result === "WON").length ?? 0;
  const lostCount = todayData?.predictions.filter((p) => p.result === "LOST").length ?? 0;
  const pendingCount = todayData?.predictions.filter((p) => p.result === "PENDING").length ?? 0;

  return (
    <div className="bp-page">
      <main className={styles.main}>
        {/* ── Greeting ── */}
        <p className={styles.greeting}>
          Bienvenido, <strong>{user?.email}</strong>
        </p>

        {/* ── Stage: idle ── */}
        {stage === "idle" && (
          <section className={styles.heroCta}>
            <div className={styles.heroGlyph}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="11" y1="8" x2="11" y2="14" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
            </div>
            <h1 className={styles.heroTitle}>Picks del día</h1>
            <p className={styles.heroSub}>
              Nuestro sistema analiza los mercados deportivos en tiempo real para
              encontrar las mejores oportunidades del día.
            </p>
            {error && (
              <div className={styles.errorBox}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                {error}
              </div>
            )}
            <button className={styles.searchBtn} onClick={startAnalysis} type="button">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              Buscar pronósticos
            </button>
            <button className={styles.historyBtn} onClick={openHistory} type="button">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              Ver historial
            </button>
          </section>
        )}

        {/* ── Stage: analyzing ── */}
        {stage === "analyzing" && (
          <section className={styles.analysisStage}>
            <div className={styles.radarWrap}>
              <div className={styles.radarRing} style={{ animationDelay: "0ms" }} />
              <div className={styles.radarRing} style={{ animationDelay: "800ms" }} />
              <div className={styles.radarRing} style={{ animationDelay: "1600ms" }} />
              <div className={styles.radarCore}>
                <svg className={styles.radarIcon} width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
              </div>
            </div>

            <h2 className={styles.analysisTitle}>Analizando mercados</h2>
            <p className={styles.analysisSub}>
              {activeStep < ANALYSIS_STEPS.length
                ? ANALYSIS_STEPS[activeStep]
                : "Finalizando análisis..."}
            </p>

            <ul className={styles.stepsList}>
              {ANALYSIS_STEPS.map((label, idx) => {
                const isDone = activeStep > idx;
                const isActive = activeStep === idx;
                return (
                  <li
                    key={label}
                    className={`${styles.step} ${isDone ? styles.stepDone : isActive ? styles.stepActive : ""}`}
                  >
                    <span className={styles.stepDot}>
                      {isDone && (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </span>
                    <span className={styles.stepLabel}>{label}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ── Stage: done ── */}
        {stage === "done" && todayData && (
          <>
            <section className={styles.jornadaBar}>
              <div className={styles.jornadaLeft}>
                <span className={styles.calendarIcon}>📅</span>
                <span className={styles.jornadaDate}>
                  {new Date(todayData.date).toLocaleDateString("es-ES", { timeZone: 'UTC',
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </span>
                <span className={todayData.isAvailable ? styles.badgeAvailable : styles.badgeUnavailable}>
                  {todayData.isAvailable ? "Activa" : "Cerrada"}
                </span>
              </div>

              <div className={styles.jornadaRight}>
                {todayData.predictions.length > 0 && (
                  <div className={styles.statsRow}>
                    <span className={styles.stat}>
                      <span className={styles.statDot} data-status="pending" /> {pendingCount}
                    </span>
                    <span className={styles.stat}>
                      <span className={styles.statDot} data-status="won" /> {wonCount}
                    </span>
                    <span className={styles.stat}>
                      <span className={styles.statDot} data-status="lost" /> {lostCount}
                    </span>
                  </div>
                )}
                <button className={styles.reanalizeBtn} onClick={openHistory} type="button" title="Ver historial">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </button>
                <button className={styles.reanalizeBtn} onClick={startAnalysis} type="button" title="Volver a analizar">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10" />
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                  </svg>
                </button>
              </div>
            </section>

            {todayData.predictions.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>📭</span>
                <p>No hay pronósticos publicados para hoy.</p>
              </div>
            ) : (
              <div className={styles.grid}>
                {todayData.predictions.map((p, i) => {
                  const cfg = RESULT_CONFIG[p.result];
                  const icon = SPORT_ICON[p.sportType.toLowerCase()] ?? "🎲";
                  const betState = userBetsMap[p.id];
                  return (
                    <article
                      key={p.id}
                      className={`${styles.card} ${
                        p.result === "WON"
                          ? styles.cardWon
                          : p.result === "LOST"
                            ? styles.cardLost
                            : ""
                      }`}
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <div className={styles.cardTop}>
                        <span className={styles.sportChip}>
                          {icon} {p.sportType}{p.league ? ` · ${p.league}` : ""}
                        </span>
                        <span className={`${styles.resultChip} ${styles[`result${p.result}`]}`}>
                          {cfg.icon} {cfg.label}
                        </span>
                      </div>

                      <h3 className={styles.match}>{p.match}</h3>

                      {p.analysis && (
                        <button
                          type="button"
                          className={styles.analysisBox}
                          onClick={() => setAnalysisModal(p.analysis!)}
                          title="Ver análisis completo"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0, marginTop: 2}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                          <span className={styles.analysisText}>{p.analysis}</span>
                        </button>
                      )}

                      <div className={styles.cardDetails}>
                        {p.matchTime && (
                          <div className={styles.detail}>
                            <span className={styles.detailLabel}>Horario</span>
                            <span className={styles.detailValue}>{p.matchTime}</span>
                          </div>
                        )}
                        <div className={styles.detail}>
                          <span className={styles.detailLabel}>Apuesta</span>
                          <span className={styles.detailValue}>{p.betType}</span>
                        </div>
                        <div className={styles.detail}>
                          <span className={styles.detailLabel}>Cuota</span>
                          <span className={styles.oddsValue}>{p.odds}</span>
                        </div>
                        {p.stake && (
                          <div className={styles.detail}>
                            <span className={styles.detailLabel}>Stake</span>
                            <span className={styles.stakeValue}>{Number(p.stake)} | {Number(p.stake)}%</span>
                          </div>
                        )}
                      </div>

                      {/* ── Bet tracking ── */}
                      <div className={styles.trackSection}>
                        <span className={styles.trackLabel}>¿Seguiste esta apuesta?</span>
                        <div className={styles.trackActions}>
                          <button
                            type="button"
                            className={`${styles.trackBtn} ${betState?.followed === true ? styles.trackBtnYes : ""}`}
                            onClick={() => handleToggleFollow(p.id, true, p.stake)}
                          >
                            ✓ Sí
                          </button>
                          <button
                            type="button"
                            className={`${styles.trackBtn} ${betState?.followed === false ? styles.trackBtnNo : ""}`}
                            onClick={() => handleToggleFollow(p.id, false, p.stake)}
                          >
                            ✗ No
                          </button>
                          {betState?.followed && (
                            <div className={styles.trackAmountWrap}>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={betState.amount}
                                onChange={(e) => handleAmountChange(p.id, e.target.value)}
                                onBlur={() => handleAmountBlur(p.id)}
                                className={styles.trackInput}
                              />
                              <span className={styles.trackUnit}>u</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <a href={p.betLink} target="_blank" rel="noreferrer" className={styles.betLink}>
                        Abrir apuesta
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
        {/* ── Stage: history ── */}
        {stage === "history" && (
          <section className={styles.historySection}>
            <div className={styles.historyHeader}>
              <div>
                <h2 className={styles.historyTitle}>Historial de picks</h2>
                <p className={styles.historySub}>Resultados y rentabilidad de apuestas anteriores</p>
              </div>
              <button className={styles.reanalizeBtn} onClick={resetToIdle} type="button" title="Volver">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                </svg>
              </button>
            </div>

            {/* ── Tabs ── */}
            <div className={styles.historyTabs}>
              <button
                type="button"
                className={`${styles.historyTab} ${historyTab === "tipster" ? styles.historyTabActive : ""}`}
                onClick={() => setHistoryTab("tipster")}
              >
                📊 Tipster
              </button>
              <button
                type="button"
                className={`${styles.historyTab} ${historyTab === "personal" ? styles.historyTabActive : ""}`}
                onClick={() => setHistoryTab("personal")}
              >
                👤 Mis apuestas
              </button>
            </div>

            {error && (
              <div className={styles.errorBox}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                {error}
              </div>
            )}

            {historyLoading && <p className={styles.historyLoading}>Cargando historial...</p>}

            {!historyLoading && historyData && (
              <>
                {/* Stats bar — tipster or personal */}
                {historyTab === "tipster" ? (
                  <div className={styles.globalStats}>
                    <div className={styles.gStat}>
                      <span className={styles.gStatValue}>{historyData.stats.totalBets}</span>
                      <span className={styles.gStatLabel}>Picks totales</span>
                    </div>
                    <div className={styles.gStat}>
                      <span className={`${styles.gStatValue} ${styles.gStatWon}`}>{historyData.stats.wins}</span>
                      <span className={styles.gStatLabel}>Ganadas</span>
                    </div>
                    <div className={styles.gStat}>
                      <span className={`${styles.gStatValue} ${styles.gStatLost}`}>{historyData.stats.losses}</span>
                      <span className={styles.gStatLabel}>Perdidas</span>
                    </div>
                    <div className={styles.gStat}>
                      <span className={`${styles.gStatValue} ${styles.gStatVoid}`}>{historyData.stats.voids}</span>
                      <span className={styles.gStatLabel}>Anuladas</span>
                    </div>
                    <div className={`${styles.gStat} ${styles.gStatAccent}`}>
                      <span className={`${styles.gStatValue} ${historyData.stats.globalYield >= 0 ? styles.gStatWon : styles.gStatLost}`}>
                        {historyData.stats.globalYield >= 0 ? "+" : ""}{historyData.stats.globalYield.toFixed(1)}%
                      </span>
                      <span className={styles.gStatLabel}>Yield global</span>
                    </div>
                    <div className={`${styles.gStat} ${styles.gStatAccent}`}>
                      <span className={`${styles.gStatValue} ${historyData.stats.totalProfit >= 0 ? styles.gStatWon : styles.gStatLost}`}>
                        {historyData.stats.totalProfit >= 0 ? "+" : ""}{historyData.stats.totalProfit.toFixed(2)}u
                      </span>
                      <span className={styles.gStatLabel}>Beneficio total</span>
                    </div>
                  </div>
                ) : (
                  <div className={styles.globalStats}>
                    <div className={styles.gStat}>
                      <span className={styles.gStatValue}>{historyData.personalStats.totalBets}</span>
                      <span className={styles.gStatLabel}>Seguidas</span>
                    </div>
                    <div className={styles.gStat}>
                      <span className={`${styles.gStatValue} ${styles.gStatWon}`}>{historyData.personalStats.wins}</span>
                      <span className={styles.gStatLabel}>Ganadas</span>
                    </div>
                    <div className={styles.gStat}>
                      <span className={`${styles.gStatValue} ${styles.gStatLost}`}>{historyData.personalStats.losses}</span>
                      <span className={styles.gStatLabel}>Perdidas</span>
                    </div>
                    <div className={styles.gStat}>
                      <span className={`${styles.gStatValue} ${styles.gStatVoid}`}>{historyData.personalStats.voids}</span>
                      <span className={styles.gStatLabel}>Anuladas</span>
                    </div>
                    <div className={`${styles.gStat} ${styles.gStatAccent}`}>
                      <span className={`${styles.gStatValue} ${historyData.personalStats.personalYield >= 0 ? styles.gStatWon : styles.gStatLost}`}>
                        {historyData.personalStats.personalYield >= 0 ? "+" : ""}{historyData.personalStats.personalYield.toFixed(1)}%
                      </span>
                      <span className={styles.gStatLabel}>Mi yield</span>
                    </div>
                    <div className={`${styles.gStat} ${styles.gStatAccent}`}>
                      <span className={`${styles.gStatValue} ${historyData.personalStats.totalProfit >= 0 ? styles.gStatWon : styles.gStatLost}`}>
                        {historyData.personalStats.totalProfit >= 0 ? "+" : ""}{historyData.personalStats.totalProfit.toFixed(2)}u
                      </span>
                      <span className={styles.gStatLabel}>Mi beneficio</span>
                    </div>
                  </div>
                )}

                {/* Per-month jornadas */}
                {(() => {
                  const displayMonths = historyData.months.map((m) => ({
                    ...m,
                    jornadas: historyTab === "personal"
                      ? m.jornadas
                          .map((j) => ({ ...j, predictions: j.predictions.filter((p) => p.userBet?.followed) }))
                          .filter((j) => j.predictions.length > 0)
                      : m.jornadas,
                  })).filter((m) => m.jornadas.length > 0);

                  const hasTodayPersonal =
                    historyTab === "personal" &&
                    historyData.todayTracked &&
                    historyData.todayTracked.predictions.some((p) => p.userBet?.followed);

                  if (displayMonths.length === 0 && !hasTodayPersonal) {
                    return (
                      <div className={styles.emptyState}>
                        <span className={styles.emptyIcon}>{historyTab === "personal" ? "📊" : "📭"}</span>
                        <p>{historyTab === "personal" ? "Aún no has seguido ninguna apuesta." : "Aún no hay picks anteriores."}</p>
                      </div>
                    );
                  }

                  const renderPickRow = (p: Prediction, j: HistoryJornada) => {
                    const cfg = RESULT_CONFIG[p.result];
                    const icon = SPORT_ICON[p.sportType.toLowerCase()] ?? "🎲";
                    const showRoi = historyTab === "personal" ? p.personalRoi : p.roi;
                    const showStake =
                      historyTab === "personal" && p.userBet?.followed
                        ? Number(p.userBet.amount)
                        : Number(p.stake);
                    return (
                      <div key={p.id} className={`${styles.historyPick} ${styles[`hPick${p.result}`]}`}>
                        <div className={styles.hPickLeft}>
                          <span className={styles.hPickSport}>{icon} {p.league ?? p.sportType}</span>
                          <span className={styles.hPickMatch}>{p.match}</span>
                          <span className={styles.hPickBet}>{p.betType}</span>
                        </div>
                        <div className={styles.hPickRight}>
                          <span className={styles.hPickOdds}>{Number(p.odds).toFixed(2)}</span>
                          <span className={styles.hPickStake}>{showStake.toFixed(2)}u</span>
                          {showRoi !== null && showRoi !== undefined && p.result !== "VOID" && (
                            <span className={`${styles.hPickRoi} ${showRoi >= 0 ? styles.hPickRoiPos : styles.hPickRoiNeg}`}>
                              {showRoi >= 0 ? "+" : ""}{showRoi.toFixed(0)}%
                            </span>
                          )}
                          <span className={`${styles.hPickResult} ${styles[`hResult${p.result}`]}`}>
                            {cfg.icon}
                          </span>
                        </div>
                      </div>
                    );
                  };

                  return (
                    <div className={styles.historyList}>
                      {/* Today's tracked picks — personal tab only */}
                      {hasTodayPersonal && historyData.todayTracked && (
                        <div className={styles.historyDay}>
                          <div className={styles.historyDayHeader}>
                            <span className={styles.historyDayDate}>
                              📅 {new Date(historyData.todayTracked.date).toLocaleDateString("es-ES", { timeZone: 'UTC', weekday: "long", day: "numeric", month: "long" })}
                            </span>
                            <span className={styles.todayBadge}>Hoy · Pendiente</span>
                          </div>
                          <div className={styles.historyPicks}>
                            {historyData.todayTracked.predictions
                              .filter((p) => p.userBet?.followed)
                              .map((p) => renderPickRow(p, historyData.todayTracked!))}
                          </div>
                        </div>
                      )}
                      {displayMonths.map((m) => (
                        <div key={m.monthKey} className={styles.historyMonth}>
                          <div className={styles.historyMonthHeader}>
                            <span className={styles.monthLabel}>{m.label}</span>
                            <div className={styles.monthStats}>
                              {historyTab === "tipster" ? (
                                <>
                                  <span>{m.stats.totalBets} picks</span>
                                  <span className={m.stats.globalYield >= 0 ? styles.gStatWon : styles.gStatLost}>
                                    {m.stats.globalYield >= 0 ? "+" : ""}{m.stats.globalYield.toFixed(1)}% yield
                                  </span>
                                  <span className={m.stats.totalProfit >= 0 ? styles.gStatWon : styles.gStatLost}>
                                    {m.stats.totalProfit >= 0 ? "+" : ""}{m.stats.totalProfit.toFixed(2)}u
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span>{m.personalStats.totalBets} seguidas</span>
                                  <span className={m.personalStats.personalYield >= 0 ? styles.gStatWon : styles.gStatLost}>
                                    {m.personalStats.personalYield >= 0 ? "+" : ""}{m.personalStats.personalYield.toFixed(1)}% yield
                                  </span>
                                  <span className={m.personalStats.totalProfit >= 0 ? styles.gStatWon : styles.gStatLost}>
                                    {m.personalStats.totalProfit >= 0 ? "+" : ""}{m.personalStats.totalProfit.toFixed(2)}u
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          {m.jornadas.map((j) => (
                            <div key={j.id} className={styles.historyDay}>
                              <div className={styles.historyDayHeader}>
                                <span className={styles.historyDayDate}>
                                  📅 {new Date(j.date).toLocaleDateString("es-ES", { timeZone: 'UTC', weekday: "long", day: "numeric", month: "long" })}
                                </span>
                                {(() => {
                                  const roi = historyTab === "personal" ? j.pDayRoi : j.dayRoi;
                                  return roi !== null ? (
                                    <span className={`${styles.dayRoiBadge} ${roi >= 0 ? styles.dayRoiPos : styles.dayRoiNeg}`}>
                                      {roi >= 0 ? "+" : ""}{roi.toFixed(1)}% ROI
                                    </span>
                                  ) : null;
                                })()}
                              </div>
                              <div className={styles.historyPicks}>
                                {j.predictions.map((p) => renderPickRow(p, j))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </>
            )}
          </section>
        )}
      </main>

      {/* ── Analysis modal ── */}
      {analysisModal && (
        <div className={styles.modalOverlay} onClick={() => setAnalysisModal(null)} role="dialog" aria-modal="true">
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span className={styles.modalTitle}>Análisis</span>
              <button type="button" className={styles.modalClose} onClick={() => setAnalysisModal(null)} aria-label="Cerrar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <p className={styles.modalBody}>{analysisModal}</p>
          </div>
        </div>
      )}
    </div>
  );
}
