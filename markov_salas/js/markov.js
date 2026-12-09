/* ============================================================
   Núcleo matemático de Markov – Equipo 1 (Grupo Abejitas)
   Sin dependencias. Funciona en navegador y en Node.
   ============================================================ */
(function (root) {
  "use strict";

  const ESTADOS = ["L", "M", "S"];
  const NOMBRES = { L: "Libre", M: "Moderada", S: "Saturada" };
  const RANGOS  = { L: "< 40 %", M: "40 % a < 85 %", S: "85 % a 100 %" };
  const P_BASE = [
    [0.70, 0.25, 0.05],
    [0.20, 0.60, 0.20],
    [0.10, 0.35, 0.55],
  ];
  const TOL = 1e-9; // tolerancia numérica documentada

  const clonar = (M) => M.map((f) => f.slice());

  /* ---------- Clasificación (aritmética entera, sin errores de redondeo) ---------- */
  function clasificar(ocupados, capacidad) {
    // L: ocup/cap < 0.40 | M: 0.40 <= ocup/cap < 0.85 | S: 0.85 <= ocup/cap <= 1
    if (ocupados * 100 < 40 * capacidad) return "L";
    if (ocupados * 100 < 85 * capacidad) return "M";
    return "S";
  }

  /* ---------- Álgebra básica ---------- */
  function vecMat(v, P) {
    const n = P.length, r = new Array(n).fill(0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) r[j] += v[i] * P[i][j];
    return r;
  }
  function matMul(A, B) {
    const n = A.length, m = B[0].length, k = B.length;
    const R = Array.from({ length: n }, () => new Array(m).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (let t = 0; t < k; t++) R[i][j] += A[i][t] * B[t][j];
    return R;
  }
  function matPow(P, h) {
    let R = P.map((_, i) => P.map((_, j) => (i === j ? 1 : 0)));
    let B = clonar(P), e = h;
    while (e > 0) { if (e & 1) R = matMul(R, B); B = matMul(B, B); e >>= 1; }
    return R;
  }

  /* ---------- Proyección v_h = v0 · P^h (paso a paso) ---------- */
  function proyectar(v0, P, h) {
    const traza = [v0.slice()];
    for (let t = 1; t <= h; t++) traza.push(vecMat(traza[t - 1], P));
    return traza;
  }

  /* ---------- Distribución estacionaria: πP = π, Σπ = 1 ---------- */
  function estacionaria(P) {
    const n = P.length;
    // (Pᵀ − I)π = 0 ; reemplazamos la última ecuación por Σπ = 1
    const A = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => P[j][i] - (i === j ? 1 : 0)));
    const b = new Array(n).fill(0);
    A[n - 1] = new Array(n).fill(1); b[n - 1] = 1;
    const pi = gauss(A, b);
    if (!pi) return { pi: null, ok: false, motivo: "El sistema es singular: no hay solución única." };
    const nonNeg = pi.every((x) => x >= -TOL);
    const piP = vecMat(pi, P);
    const residual = Math.max(...pi.map((x, i) => Math.abs(x - piP[i])));
    const suma = pi.reduce((a, b2) => a + b2, 0);
    return {
      pi: pi.map((x) => (Math.abs(x) < TOL ? 0 : x)),
      ok: nonNeg && residual < 1e-9 && Math.abs(suma - 1) < 1e-9,
      nonNeg, residual, suma,
    };
  }
  function gauss(A0, b0) {
    const n = b0.length, A = A0.map((f, i) => [...f, b0[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-14) return null;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = A[r][c] / A[c][c];
        for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
      }
    }
    return A.map((f, i) => f[n] / f[i]);
  }

  /* ---------- Irreducibilidad, aperiodicidad y convergencia ---------- */
  function esIrreducible(P) {
    const n = P.length;
    const alcanza = (s) => {
      const vis = new Set([s]), cola = [s];
      while (cola.length) { const u = cola.pop(); for (let v = 0; v < n; v++) if (P[u][v] > TOL && !vis.has(v)) { vis.add(v); cola.push(v); } }
      return vis.size === n;
    };
    return P.every((_, s) => alcanza(s));
  }
  function periodo(P) {
    // mcd de las longitudes de ciclos que vuelven al estado 0 (hasta 2n pasos)
    const n = P.length, gcd = (a, b) => (b ? gcd(b, a % b) : a);
    let g = 0, Q = P.map((_, i) => P.map((_, j) => (i === j ? 1 : 0)));
    for (let k = 1; k <= 2 * n * n; k++) { Q = matMul(Q, P); if (Q[0][0] > TOL) g = gcd(g, k); }
    return g || 0;
  }
  function convergencia(P, pi) {
    const Pk = matPow(P, 500);
    const dif = Math.max(...Pk.map((fila) => Math.max(...fila.map((x, j) => Math.abs(x - (pi ? pi[j] : 0))))));
    return { difMax: dif, converge: pi ? dif < 1e-8 : false };
  }
  function diagnostico(P) {
    const est = estacionaria(P);
    const irr = esIrreducible(P), per = periodo(P);
    const conv = convergencia(P, est.pi);
    const unica = est.ok && irr;
    return { est, irreducible: irr, periodo: per, aperiodica: per === 1, unica, conv,
      garantizada: irr && per === 1 && conv.converge };
  }

  /* ---------- Validaciones ---------- */
  function validarMatriz(P) {
    const errores = [];
    P.forEach((f, i) => {
      f.forEach((x, j) => { if (!(x >= -TOL && x <= 1 + TOL) || Number.isNaN(x)) errores.push(`p(${ESTADOS[i]}→${ESTADOS[j]}) = ${x} está fuera de [0, 1].`); });
      const s = f.reduce((a, b) => a + b, 0);
      if (Math.abs(s - 1) > TOL) errores.push(`La fila ${ESTADOS[i]} suma ${s.toFixed(6)} y debe sumar 1 (tolerancia ${TOL}).`);
    });
    return errores;
  }
  function validarVector(v) {
    const e = [];
    if (v.some((x) => Number.isNaN(x) || x < -TOL || x > 1 + TOL)) e.push("Cada componente de v₀ debe estar entre 0 y 1.");
    const s = v.reduce((a, b) => a + b, 0);
    if (Math.abs(s - 1) > TOL) e.push(`v₀ suma ${s.toFixed(6)} y debe sumar 1.`);
    return e;
  }
  function validarHorizonte(h) {
    if (!Number.isInteger(h) || h < 0) return ["El horizonte h debe ser un entero mayor o igual que 0."];
    if (h > 365) return ["El horizonte máximo permitido es 365 días operativos."];
    return [];
  }
  function validarObservacion(o, existentes, ignorarId) {
    const e = [];
    if (!o.sala || !String(o.sala).trim()) e.push("Escribe el nombre de la sala.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.fecha || "") || Number.isNaN(Date.parse(o.fecha))) e.push("La fecha no es válida (usa AAAA-MM-DD).");
    if (!o.turno) e.push("Elige un turno.");
    if (!Number.isInteger(o.cap) || o.cap <= 0) e.push("Los puestos habilitados deben ser un entero mayor que 0.");
    if (!Number.isInteger(o.occ) || o.occ < 0) e.push("Los puestos ocupados deben ser un entero mayor o igual que 0.");
    else if (Number.isInteger(o.cap) && o.cap > 0 && o.occ > o.cap) e.push(`Los puestos ocupados (${o.occ}) no pueden superar los habilitados (${o.cap}).`);
    if (o.sala && o.fecha && o.turno && existentes.some((x) => x.id !== ignorarId && x.sala.toLowerCase() === String(o.sala).trim().toLowerCase() && x.fecha === o.fecha && x.turno === o.turno))
      e.push("Ya existe un registro de esa sala, fecha y turno (período duplicado).");
    return e;
  }

  /* ---------- Estimación desde historial: p_ij = n_ij / Σ_k n_ik ---------- */
  const DIA = 86400000;
  const dias = (f) => Math.round(Date.parse(f + "T00:00:00Z") / DIA);
  function estimar(obs, filtro = {}) {
    const n = ESTADOS.length;
    const conteos = Array.from({ length: n }, () => new Array(n).fill(0));
    const grupos = new Map();
    obs.forEach((o) => {
      if (filtro.sala && filtro.sala !== "todas" && o.sala !== filtro.sala) return;
      if (filtro.turno && filtro.turno !== "todos" && o.turno !== filtro.turno) return;
      const k = o.sala + "||" + o.turno;
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(o);
    });
    let saltosValidos = 0, saltosOmitidos = 0;
    const detalle = [];
    grupos.forEach((lista, k) => {
      lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
      for (let i = 1; i < lista.length; i++) {
        const a = lista[i - 1], b = lista[i];
        const ia = ESTADOS.indexOf(clasificar(a.occ, a.cap)), ib = ESTADOS.indexOf(clasificar(b.occ, b.cap));
        if (dias(b.fecha) - dias(a.fecha) === 1) { conteos[ia][ib]++; saltosValidos++; }
        else { saltosOmitidos++; detalle.push(`${a.sala} (${a.turno}): salto omitido entre ${a.fecha} y ${b.fecha} (falta un período intermedio).`); }
      }
    });
    const totales = conteos.map((f) => f.reduce((a, b) => a + b, 0));
    const P = conteos.map((f, i) => (totales[i] > 0 ? f.map((x) => x / totales[i]) : null));
    return { conteos, totales, P, saltosValidos, saltosOmitidos, detalle, series: grupos.size };
  }
  // Completa filas sin observaciones de salida. modo: "base" | "pendiente"
  function completarMatriz(est, base, modo) {
    const origen = [], pendientes = [];
    const M = est.P.map((f, i) => {
      if (f) { origen.push("historial"); return f.slice(); }
      if (modo === "base") { origen.push("matriz base"); return base[i].slice(); }
      origen.push("pendiente"); pendientes.push(i); return null;
    });
    return { M, origen, pendientes };
  }

  /* ---------- Escenario: trasladar x p.p. de (fila→desde) a (fila→hasta) ---------- */
  function trasladar(P, fila, desde, hasta, xpp) {
    const Q = clonar(P);
    const x = xpp / 100;
    if (desde === hasta) return { error: "Elige dos transiciones distintas." };
    if (Q[fila][desde] - x < -TOL) return { error: `No se pueden restar ${xpp} p.p.: p(${ESTADOS[fila]}→${ESTADOS[desde]}) = ${(Q[fila][desde] * 100).toFixed(2)} % es menor.` };
    if (Q[fila][hasta] + x > 1 + TOL) return { error: `La probabilidad destino superaría 100 %.` };
    Q[fila][desde] = Math.max(0, +(Q[fila][desde] - x).toFixed(12));
    Q[fila][hasta] = +(Q[fila][hasta] + x).toFixed(12);
    return { P: Q };
  }

  /* ---------- Indicadores ---------- */
  function indicadores(v0, P, h) {
    const traza = proyectar(v0, P, h);
    const vh = traza[h];
    const d = diagnostico(P);
    return { traza, vh, pS: vh[2], piS: d.est.pi ? d.est.pi[2] : null, diag: d };
  }
  // Ranking de salas: parte del último estado de cada una
  function ranking(obs, P, h, filtro = {}) {
    const ult = new Map();
    obs.forEach((o) => {
      if (filtro.turno && filtro.turno !== "todos" && o.turno !== filtro.turno) return;
      const k = o.sala + "||" + o.turno;
      if (!ult.has(k) || ult.get(k).fecha < o.fecha) ult.set(k, o);
    });
    const filas = [];
    ult.forEach((o) => {
      const est = clasificar(o.occ, o.cap), i = ESTADOS.indexOf(est);
      const v0 = [0, 0, 0]; v0[i] = 1;
      const vh = proyectar(v0, P, h)[h];
      const todos = obs.filter((x) => x.sala === o.sala && x.turno === o.turno);
      const sat = todos.filter((x) => clasificar(x.occ, x.cap) === "S").length;
      filas.push({ sala: o.sala, turno: o.turno, fecha: o.fecha, estado: est, ocup: o.occ, cap: o.cap,
        pSh: vh[2], pctSat: todos.length ? sat / todos.length : 0, n: todos.length });
    });
    filas.sort((a, b) => (Math.abs(b.pSh - a.pSh) > 1e-12 ? b.pSh - a.pSh : 0) || b.pctSat - a.pctSat || a.sala.localeCompare(b.sala));
    return filas;
  }

  const API = { ESTADOS, NOMBRES, RANGOS, P_BASE, TOL, clonar, clasificar, vecMat, matMul, matPow, proyectar,
    estacionaria, esIrreducible, periodo, convergencia, diagnostico, validarMatriz, validarVector,
    validarHorizonte, validarObservacion, estimar, completarMatriz, trasladar, indicadores, ranking, dias };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Markov = API;
})(typeof window !== "undefined" ? window : globalThis);
