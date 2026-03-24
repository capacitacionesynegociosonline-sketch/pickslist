"use client";

import AccessDenied from "@/components/access-denied";
import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import styles from "./page.module.css";

type User = {
  id: number;
  email: string;
  role: "ADMIN" | "USER";
  isActive: boolean;
  createdAt: string;
};

type Prediction = {
  id: number;
  sportType: string;
  match: string;
  betType: string;
  odds: number;
  stake: string;
  matchTime?: string;
  league?: string;
  analysis?: string;
  betLink: string;
  result: "PENDING" | "WON" | "LOST" | "VOID";
  jornada: { id: number; date: string };
};

type Tab = "users" | "predictions" | "create" | "newUser";

/** Parse a date string (YYYY-MM-DD or ISO) as a local date (no timezone offset shift). */
const parseUtcDate = (dateStr: string) => {
  const [year, month, day] = dateStr.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** Today's date as YYYY-MM-DD in local time. */
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const SPORT_OPTIONS = [
  { value: "futbol", label: "⚽ Fútbol" },
  { value: "nba", label: "🏀 NBA" },
  { value: "nfl", label: "🏈 NFL" },
  { value: "tenis", label: "🎾 Tenis" },
  { value: "mlb", label: "⚾ MLB" },
  { value: "hockey", label: "🏒 Hockey" },
  { value: "ufc", label: "🥊 UFC" },
];

const RESULT_META = {
  PENDING: { icon: "⏳", className: "resultPENDING" },
  WON: { icon: "✅", className: "resultWON" },
  LOST: { icon: "❌", className: "resultLOST" },
  VOID: { icon: "↩️", className: "resultVOID" },
} as const;

type FormSubmitEvent = Parameters<NonNullable<ComponentProps<"form">["onSubmit"]>>[0];

export default function AdminPage() {
  const { user, token, loading } = useAuth();

  const apiUrl = useMemo(
    () => process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000",
    [],
  );

  const [tab, setTab] = useState<Tab>("predictions");
  const [users, setUsers] = useState<User[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [tempPassword, setTempPassword] = useState<{ email: string; pwd: string } | null>(null);

  // Create prediction form
  const [form, setForm] = useState({
    sportType: "",
    league: "",
    match: "",
    matchTime: "",
    betType: "",
    odds: "",
    stake: "",
    date: localToday(),
    betLink: "",    analysis: "",    result: "PENDING" as "PENDING" | "WON" | "LOST",
  });

  // Create user form
  const [userForm, setUserForm] = useState({
    email: "",
    password: "",
    role: "USER" as "USER" | "ADMIN",
  });

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    }),
    [token],
  );

  const fetchUsers = useCallback(async () => {
    setLoadingData(true);
    setError("");
    try {
      const res = await fetch(`${apiUrl}/users`, { headers });
      if (!res.ok) throw new Error("Error al obtener usuarios");
      setUsers((await res.json()) as User[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoadingData(false);
    }
  }, [apiUrl, headers]);

  const fetchPredictions = useCallback(async () => {
    setLoadingData(true);
    setError("");
    try {
      const res = await fetch(`${apiUrl}/predictions`, { headers });
      if (!res.ok) throw new Error("Error al obtener pronósticos");
      setPredictions((await res.json()) as Prediction[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoadingData(false);
    }
  }, [apiUrl, headers]);

  useEffect(() => {
    if (!token) return;
    if (tab === "users") fetchUsers();
    if (tab === "predictions") fetchPredictions();
  }, [tab, token, fetchUsers, fetchPredictions]);

  const toggleRole = async (u: User) => {
    const newRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    try {
      const res = await fetch(`${apiUrl}/users/${u.id}/role`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) throw new Error("Error al cambiar rol");
      setUsers((prev) =>
        prev.map((x) => (x.id === u.id ? { ...x, role: newRole } : x)),
      );
      flashSuccess(`Rol de ${u.email} cambiado a ${newRole}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const toggleActive = async (u: User) => {
    const newActive = !u.isActive;
    try {
      const res = await fetch(`${apiUrl}/users/${u.id}/active`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ isActive: newActive }),
      });
      if (!res.ok) throw new Error("Error al cambiar estado");
      setUsers((prev) =>
        prev.map((x) => (x.id === u.id ? { ...x, isActive: newActive } : x)),
      );
      flashSuccess(`${u.email} ${newActive ? "habilitado" : "deshabilitado"}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const deleteUser = async (u: User) => {
    if (!window.confirm(`¿Eliminar permanentemente la cuenta de ${u.email}? Esta acción no se puede deshacer.`)) return;
    try {
      const res = await fetch(`${apiUrl}/users/${u.id}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) throw new Error("Error al eliminar usuario");
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      flashSuccess(`Cuenta de ${u.email} eliminada`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const resetPassword = async (u: User) => {
    if (!window.confirm(`¿Resetear la contraseña de ${u.email}? Se generará una nueva contraseña temporal.`)) return;
    try {
      const res = await fetch(`${apiUrl}/users/${u.id}/reset-password`, {
        method: "PATCH",
        headers,
      });
      if (!res.ok) throw new Error("Error al resetear contraseña");
      const data = (await res.json()) as { tempPassword: string };
      setTempPassword({ email: u.email, pwd: data.tempPassword });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const updateResult = async (p: Prediction, result: "PENDING" | "WON" | "LOST" | "VOID") => {
    try {
      const res = await fetch(`${apiUrl}/predictions/${p.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ result }),
      });
      if (!res.ok) throw new Error("Error al actualizar resultado");
      setPredictions((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, result } : x)),
      );
      flashSuccess(`"${p.match}" marcado como ${result}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const deletePrediction = async (p: Prediction) => {
    try {
      const res = await fetch(`${apiUrl}/predictions/${p.id}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) throw new Error("Error al eliminar pronóstico");
      setPredictions((prev) => prev.filter((x) => x.id !== p.id));
      flashSuccess(`"${p.match}" eliminado`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  const createUser = async (e: FormSubmitEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${apiUrl}/users`, {
        method: "POST",
        headers,
        body: JSON.stringify(userForm),
      });
      if (!res.ok) {
        const data = (await res.json()) as { message?: string | string[] };
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message ?? "Error al crear usuario";
        throw new Error(msg);
      }
      flashSuccess(`Usuario ${userForm.email} creado correctamente`);
      setUserForm({ email: "", password: "", role: "USER" });
      setTab("users");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  };

  const createPrediction = async (e: FormSubmitEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${apiUrl}/predictions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...form,
          odds: Number.parseFloat(form.odds),
          stake: form.stake ? Number.parseFloat(form.stake) : undefined,
          analysis: form.analysis || undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { message?: string | string[] };
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message ?? "Error al crear pronóstico";
        throw new Error(msg);
      }
      flashSuccess("Pronóstico creado correctamente");
      setForm({
        sportType: "",
        league: "",
        match: "",
        matchTime: "",
        betType: "",
        odds: "",
        stake: "",
        date: localToday(),
        betLink: "",
        analysis: "",
        result: "PENDING",
      });
      setTab("predictions");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  };

  const flashSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 3000);
  };

  let usersContent: React.ReactNode = null;

  if (loadingData) {
    usersContent = <p className={styles.loading}>Cargando usuarios...</p>;
  } else if (users.length === 0) {
    usersContent = <p className={styles.empty}>No hay usuarios registrados.</p>;
  } else {
    usersContent = (
      <>
        {tempPassword && (
          <div className={styles.tempPwdBox}>
            <div className={styles.tempPwdHeader}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Contraseña temporal generada para <strong>{tempPassword.email}</strong>
            </div>
            <div className={styles.tempPwdRow}>
              <code className={styles.tempPwdCode}>{tempPassword.pwd}</code>
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => {
                  void navigator.clipboard.writeText(tempPassword.pwd);
                  flashSuccess("Contraseña copiada al portapapeles");
                }}
              >
                Copiar
              </button>
              <button type="button" className={styles.closeBtn} onClick={() => setTempPassword(null)}>✕</button>
            </div>
          </div>
        )}
        <div className={styles.table}>
          <div className={`${styles.row} ${styles.rowHeader}`}>
            <span>ID</span>
            <span>Email</span>
            <span>Rol</span>
            <span>Estado</span>
            <span>Registro</span>
            <span>Acciones</span>
          </div>
          {users.map((u) => (
            <div key={u.id} className={`${styles.row} ${!u.isActive ? styles.rowDisabled : ""}`}>
              <span className={styles.muted}>{u.id}</span>
              <span>{u.email}</span>
              <span className={u.role === "ADMIN" ? styles.badgeAdmin : styles.badgeUser}>
                {u.role}
              </span>
              <span className={u.isActive ? styles.badgeActive : styles.badgeInactive}>
                {u.isActive ? "Activo" : "Inactivo"}
              </span>
              <span className={styles.muted}>
                {new Date(u.createdAt).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "2-digit" })}
              </span>
              <div className={styles.actionGroup}>
                <button
                  className={styles.actionBtn}
                  title={`Cambiar a ${u.role === "ADMIN" ? "USER" : "ADMIN"}`}
                  onClick={() => toggleRole(u)}
                  type="button"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
                </button>
                <button
                  className={`${styles.actionBtn} ${u.isActive ? styles.actionWarn : styles.actionOk}`}
                  title={u.isActive ? "Deshabilitar cuenta" : "Habilitar cuenta"}
                  onClick={() => toggleActive(u)}
                  type="button"
                >
                  {u.isActive
                    ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                    : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  }
                </button>
                <button
                  className={`${styles.actionBtn} ${styles.actionNeutral}`}
                  title="Resetear contraseña"
                  onClick={() => resetPassword(u)}
                  type="button"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </button>
                <button
                  className={`${styles.actionBtn} ${styles.actionDanger}`}
                  title="Eliminar cuenta"
                  onClick={() => deleteUser(u)}
                  type="button"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  let predictionsContent: React.ReactNode = null;

  if (loadingData) {
    predictionsContent = <p className={styles.loading}>Cargando pronósticos...</p>;
  } else if (predictions.length === 0) {
    predictionsContent = <p className={styles.empty}>No hay pronósticos.</p>;
  } else {
    // Group predictions by jornada
    const jornadaMap = new Map<number, { id: number; date: string; preds: Prediction[] }>();
    for (const p of predictions) {
      if (!jornadaMap.has(p.jornada.id)) {
        jornadaMap.set(p.jornada.id, { ...p.jornada, preds: [] });
      }
      jornadaMap.get(p.jornada.id)!.preds.push(p);
    }
    const jornadaGroups = Array.from(jornadaMap.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    predictionsContent = (
      <div className={styles.jornadaGroups}>
        {jornadaGroups.map((j) => (
          <div key={j.id} className={styles.jornadaGroup}>
            <div className={styles.jornadaGroupHeader}>
              <span className={styles.jornadaGroupDate}>
                📅 {parseUtcDate(j.date).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </span>
            </div>
            <div className={styles.grid}>
              {j.preds.map((p) => (
                <article key={p.id} className={styles.card}>
                  <div className={styles.cardHead}>
                    <span className={styles.sport}>{p.sportType}{p.league ? ` · ${p.league}` : ""}</span>
                    <span className={styles.date}>
                      {p.matchTime ?? ""}
                    </span>
                  </div>
                  <h3 className={styles.match}>{p.match}</h3>
                  <p className={styles.betInfo}>
                    {p.betType} · Cuota {p.odds}
                  </p>
                  {p.analysis && (
                    <p className={styles.cardAnalysis}>{p.analysis}</p>
                  )}

                  <div className={styles.resultBtns}>
                    {(["PENDING", "WON", "LOST", "VOID"] as const).map((r) => {
                      const resultMeta = RESULT_META[r];
                      const resultClassName = [
                        styles.resultBtn,
                        p.result === r ? styles[resultMeta.className] : "",
                      ].filter(Boolean).join(" ");
                      return (
                        <button key={r} className={resultClassName} onClick={() => updateResult(p, r)} type="button">
                          {resultMeta.icon}
                        </button>
                      );
                    })}
                  </div>

                  <button className={styles.deleteBtn} onClick={() => deletePrediction(p)} type="button">
                    Eliminar
                  </button>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bp-page">
        <main className={styles.main}>
          <p className={styles.loading}>Verificando acceso...</p>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <AccessDenied
        title="Acceso restringido"
        description="Debes iniciar sesión con una cuenta administradora para entrar al panel de administración."
        primaryHref="/login"
        primaryLabel="Iniciar sesión"
        secondaryHref="/"
        secondaryLabel="Volver al inicio"
      />
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <AccessDenied
        title="Permisos insuficientes"
        description="Tu cuenta está autenticada, pero no tiene permisos para acceder a esta sección administrativa."
        primaryHref="/dashboard"
        primaryLabel="Ir al dashboard"
        secondaryHref="/"
        secondaryLabel="Volver al inicio"
      />
    );
  }

  return (
    <div className="bp-page">
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Panel de Administración</h1>
          <nav className={styles.tabs}>
            <button
              className={`${styles.tab} ${tab === "predictions" ? styles.active : ""}`}
              onClick={() => setTab("predictions")}
              type="button"
            >
              Pronósticos
            </button>
            <button
              className={`${styles.tab} ${tab === "create" ? styles.active : ""}`}
              onClick={() => setTab("create")}
              type="button"
            >
              + Nuevo pick
            </button>
            <button
              className={`${styles.tab} ${tab === "newUser" ? styles.active : ""}`}
              onClick={() => setTab("newUser")}
              type="button"
            >
              + Crear usuario
            </button>
            <button
              className={`${styles.tab} ${tab === "users" ? styles.active : ""}`}
              onClick={() => setTab("users")}
              type="button"
            >
              Usuarios
            </button>
          </nav>
        </header>

        {success && <p className={styles.success}>{success}</p>}
        {error && <p className={styles.error}>{error}</p>}

        {/* ── Users ── */}
        {tab === "users" && (
          <section className={styles.section}>
            {usersContent}
          </section>
        )}

        {/* ── Predictions ── */}
        {tab === "predictions" && (
          <section className={styles.section}>{predictionsContent}</section>
        )}

        {/* ── New User ── */}
        {tab === "newUser" && (
          <section className={styles.section}>
            <form onSubmit={createUser} className={styles.form}>
              <div className={styles.formGrid}>
                <label className={styles.label}>
                  <span>Email</span>
                  <input
                    className={styles.input}
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="usuario@email.com"
                    required
                  />
                </label>
                <label className={styles.label}>
                  <span>Contraseña</span>
                  <input
                    className={styles.input}
                    type="password"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder="Mínimo 6 caracteres"
                    minLength={6}
                    required
                  />
                </label>
                <label className={styles.label}>
                  <span>Rol</span>
                  <select
                    className={styles.input}
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm({ ...userForm, role: e.target.value as "USER" | "ADMIN" })
                    }
                  >
                    <option value="USER">USER — Cliente</option>
                    <option value="ADMIN">ADMIN — Administrador</option>
                  </select>
                </label>
              </div>
              <button type="submit" className={styles.submitBtn}>
                Crear usuario
              </button>
            </form>
          </section>
        )}

        {/* ── Create Pick ── */}
        {tab === "create" && (
          <section className={styles.section}>
            <form onSubmit={createPrediction} className={styles.form}>
              <div className={styles.formGrid}>
                <label className={styles.label}>
                  <span>Deporte</span>
                  <select
                    className={styles.input}
                    value={form.sportType}
                    onChange={(e) => setForm({ ...form, sportType: e.target.value })}
                    required
                  >
                    <option value="" disabled>
                      Selecciona un deporte
                    </option>
                    {SPORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.label}>
                  <span>Liga / Competición</span>
                  <input
                    className={styles.input}
                    value={form.league}
                    onChange={(e) => setForm({ ...form, league: e.target.value })}
                    placeholder="La Liga, Premier League, NBA..."
                  />
                </label>
                <label className={styles.label}>
                  <span>Partido</span>
                  <input
                    className={styles.input}
                    value={form.match}
                    onChange={(e) => setForm({ ...form, match: e.target.value })}
                    placeholder="Equipo A vs Equipo B"
                    required
                  />
                </label>
                <label className={styles.label}>
                  <span>Horario</span>
                  <input
                    className={styles.input}
                    type="time"
                    value={form.matchTime}
                    onChange={(e) => setForm({ ...form, matchTime: e.target.value })}
                  />
                </label>
                <label className={styles.label}>
                  <span>Tipo de apuesta</span>
                  <input
                    className={styles.input}
                    value={form.betType}
                    onChange={(e) => setForm({ ...form, betType: e.target.value })}
                    placeholder="ganador local, over 2.5..."
                    required
                  />
                </label>
                <label className={styles.label}>
                  <span>Cuota</span>
                  <input
                    className={styles.input}
                    type="number"
                    step="0.01"
                    min="1"
                    value={form.odds}
                    onChange={(e) => setForm({ ...form, odds: e.target.value })}
                    placeholder="1.85"
                    required
                  />
                </label>
                <label className={styles.label}>
                  <span>Stake (%)</span>
                  <input
                    className={styles.input}
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="100"
                    value={form.stake}
                    onChange={(e) => setForm({ ...form, stake: e.target.value })}
                    placeholder="1-10% del capital"
                  />
                </label>
                <label className={styles.label}>
                  <span>Fecha</span>
                  <input
                    className={styles.input}
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </label>
                <label className={styles.label}>
                  <span>Link de apuesta</span>
                  <input
                    className={styles.input}
                    type="url"
                    value={form.betLink}
                    onChange={(e) => setForm({ ...form, betLink: e.target.value })}
                    placeholder="https://..."
                    required
                  />
                </label>
              </div>
              <label className={`${styles.label} ${styles.labelFull}`}>
                <span>Análisis / Justificación <span className={styles.optional}>(opcional)</span></span>
                <textarea
                  className={`${styles.input} ${styles.textarea}`}
                  value={form.analysis}
                  onChange={(e) => setForm({ ...form, analysis: e.target.value })}
                  rows={3}
                  placeholder="¿Por qué es esta apuesta? Valor detectado, tendencia, situación..."
                />
              </label>
              <button type="submit" className={styles.submitBtn}>
                Crear pronóstico
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
