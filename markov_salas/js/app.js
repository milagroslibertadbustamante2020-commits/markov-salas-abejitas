/* ============================================================
   Interfaz – Sistema de Salas de Computación (Equipo 01)
   Grupo Abejitas · Investigación Operativa II
   ============================================================ */
(function () {
  "use strict";
  const M = window.Markov;
  const E = M.ESTADOS;
  const KEY = "abejitas_markov_salas_v1";
  const TURNOS = ["Mañana", "Tarde", "Noche"];
  const COL = { L: "#6E9444", M: "#E0A417", S: "#B5402A" };

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f4 = (x) => (x == null ? "—" : x.toFixed(4));
  const pc = (x, d = 2) => (x == null ? "—" : (x * 100).toFixed(d) + " %");
  const chip = (e) => `<span class="chip ${e}">${e} · ${M.NOMBRES[e]}</span>`;
  const hoy = () => new Date().toISOString().slice(0, 10);
  let tToast;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(tToast); tToast = setTimeout(() => el.classList.remove("on"), 2600); }

  /* ---------- Estado y persistencia ---------- */
  const porDefecto = () => ({ obs: [], escenarios: [], cfg: { modo: "base", sala: "todas", turno: "todos", faltantes: "base" }, sig: 1 });
  let S = porDefecto();
  function cargar() {
    try { const t = localStorage.getItem(KEY); if (t) { S = Object.assign(porDefecto(), JSON.parse(t)); return true; } } catch (e) {}
    return false;
  }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("No se pudo guardar en el navegador."); } }
  function cargarDemo() {
    S.obs = (window.DEMO_OBS || []).map((o, i) => Object.assign({}, o, { id: i + 1 }));
    S.sig = S.obs.length + 1; guardar();
  }
  if (!cargar()) cargarDemo();

  const ui = {
    tab: "inicio", fSala: "todas", fTurno: "todos", salasTurno: "todos", rankH: 5,
    v0modo: "estado", estado: "S", v0: [0, 0, 1], h: 5, N: 10,
    sc: { fila: 2, desde: 2, hasta: 1, x: 10 }, nombreSc: "", errores: [], regErr: [],
  };

  /* ---------- Matriz activa (base o estimada) ---------- */
  function matrizActiva() {
    if (S.cfg.modo === "base") {
      return { M: M.clonar(M.P_BASE), origen: E.map(() => "matriz base"), pendientes: [], est: null };
    }
    const est = M.estimar(S.obs, { sala: S.cfg.sala, turno: S.cfg.turno });
    const comp = M.completarMatriz(est, M.P_BASE, S.cfg.faltantes);
    return { M: comp.M, origen: comp.origen, pendientes: comp.pendientes, est };
  }
  const v0Actual = () => (ui.v0modo === "estado" ? E.map((e) => (e === ui.estado ? 1 : 0)) : ui.v0.slice());

  /* ---------- Componentes visuales ---------- */
  function matHTML(P, opts = {}) {
    const mod = opts.mod || [];
    let h = `<div class="matriz" style="grid-template-columns:auto repeat(3,1fr)"><div></div>${E.map((e) => `<div class="c h">${e}</div>`).join("")}`;
    P.forEach((f, i) => {
      h += `<div class="c h">${E[i]}</div>`;
      if (!f) { h += `<div class="c" style="grid-column:span 3;background:#FBE3DC;color:#7a2414">fila pendiente</div>`; return; }
      f.forEach((x, j) => {
        const m = mod.some((q) => q[0] === i && q[1] === j) ? " mod" : "";
        h += `<div class="c${m}" style="background:rgba(242,169,0,${(0.08 + x * 0.72).toFixed(2)})">${x.toFixed(4)}</div>`;
      });
    });
    return h + "</div>";
  }
  function lineChart(traza, pi) {
    const W = 680, H = 320, m = { l: 52, r: 18, t: 18, b: 44 }, h = traza.length - 1;
    const x = (i) => m.l + (h ? i / h : 0.5) * (W - m.l - m.r), y = (p) => m.t + (1 - p) * (H - m.t - m.b);
    let s = `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de la distribución de estados">`;
    [0, 0.25, 0.5, 0.75, 1].forEach((g) => { s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(g)}" y2="${y(g)}" stroke="#F3E4B0"/><text x="${m.l - 8}" y="${y(g) + 4}" text-anchor="end" font-size="12" fill="#8B5E34">${(g * 100) | 0}%</text>`; });
    const paso = Math.max(1, Math.ceil(h / 12));
    for (let i = 0; i <= h; i += paso) s += `<text x="${x(i)}" y="${H - 18}" text-anchor="middle" font-size="12" fill="#8B5E34">${i}</text>`;
    s += `<text x="${W / 2}" y="${H - 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#4A3420">día operativo t</text>`;
    E.forEach((e, k) => {
      if (pi) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(pi[k])}" y2="${y(pi[k])}" stroke="${COL[e]}" stroke-dasharray="6 5" opacity=".55"/>`;
      s += `<polyline fill="none" stroke="${COL[e]}" stroke-width="3.5" stroke-linejoin="round" points="${traza.map((v, i) => x(i) + "," + y(v[k])).join(" ")}"/>`;
      traza.forEach((v, i) => (s += `<circle cx="${x(i)}" cy="${y(v[k])}" r="4.5" fill="#fff" stroke="${COL[e]}" stroke-width="2.5"><title>t=${i} · ${e}: ${pc(v[k])}</title></circle>`));
    });
    return s + `</svg><div class="leyenda">${E.map((e) => `<span style="--c:${COL[e]}">${e} ${M.NOMBRES[e]}</span>`).join("")}${pi ? '<span style="--c:#8B5E34">Línea punteada: largo plazo π</span>' : ""}</div>`;
  }
  function barChart(a, b, nomA, nomB) {
    const W = 680, H = 300, m = { l: 52, r: 18, t: 18, b: 42 }, bw = 56;
    const mx = Math.max(0.1, ...a, ...b) * 1.15, y = (p) => m.t + (1 - p / mx) * (H - m.t - m.b);
    let s = `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparación de escenarios">`;
    for (let g = 0; g <= 4; g++) { const v = (mx * g) / 4; s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#F3E4B0"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="#8B5E34">${(v * 100).toFixed(0)}%</text>`; }
    const gw = (W - m.l - m.r) / a.length;
    a.forEach((v, i) => {
      const cx = m.l + gw * i + gw / 2;
      s += `<rect x="${cx - bw - 4}" y="${y(v)}" width="${bw}" height="${H - m.b - y(v)}" rx="8" fill="#8B5E34"><title>${nomA}: ${pc(v)}</title></rect>`;
      s += `<rect x="${cx + 4}" y="${y(b[i])}" width="${bw}" height="${H - m.b - y(b[i])}" rx="8" fill="#F2A900"><title>${nomB}: ${pc(b[i])}</title></rect>`;
      s += `<text x="${cx - bw / 2 - 4}" y="${y(v) - 6}" text-anchor="middle" font-size="12" font-weight="800">${(v * 100).toFixed(1)}%</text><text x="${cx + bw / 2 + 4}" y="${y(b[i]) - 6}" text-anchor="middle" font-size="12" font-weight="800">${(b[i] * 100).toFixed(1)}%</text>`;
      s += `<text x="${cx}" y="${H - 16}" text-anchor="middle" font-size="14" font-weight="900" fill="#4A3420">${E[i]} · ${M.NOMBRES[E[i]]}</text>`;
    });
    return s + `</svg><div class="leyenda"><span style="--c:#8B5E34">${nomA}</span><span style="--c:#F2A900">${nomB}</span></div>`;
  }
  const erroresHTML = (l) => (l.length ? `<ul class="errores">${l.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : "");
  const selTurno = (id, val, todos = true) => `<select data-bind="${id}">${todos ? `<option value="todos" ${val === "todos" ? "selected" : ""}>Todos los turnos</option>` : ""}${TURNOS.map((t) => `<option ${val === t ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  const nombresSalas = () => [...new Set(S.obs.map((o) => o.sala))].sort();

  /* ============================================================
     PÁGINAS
     ============================================================ */
  const PAGINAS = [
    ["inicio", "🏠 Inicio"], ["registro", "📝 Registro"], ["salas", "🖥️ Salas y prioridad"], ["matriz", "🧮 Matriz P"],
    ["proyeccion", "📈 Proyección"], ["escenarios", "⚖️ Escenarios"], ["demo", "🎯 Demostración"], ["validacion", "✅ Validación"], ["ayuda", "📖 Guía"],
  ];

  /* ---------- INICIO ---------- */
  function rInicio() {
    const total = S.obs.length, salas = nombresSalas().length;
    const sat = S.obs.filter((o) => M.clasificar(o.occ, o.cap) === "S").length;
    const d = M.diagnostico(M.P_BASE);
    return `
    <div class="grid g4">
      <div class="card miel kpi"><div class="hex">📋</div><div><div class="v">${total}</div><div class="t">Observaciones</div></div></div>
      <div class="card miel kpi"><div class="hex">🖥️</div><div><div class="v">${salas}</div><div class="t">Salas registradas</div></div></div>
      <div class="card miel kpi"><div class="hex">🔥</div><div><div class="v">${total ? pc(sat / total, 1) : "—"}</div><div class="t">Días saturados (hist.)</div></div></div>
      <div class="card miel kpi"><div class="hex">♾️</div><div><div class="v">${pc(d.est.pi[2], 1)}</div><div class="t">π saturada (largo plazo)</div></div></div>
    </div>
    <div class="grid g2" style="margin-top:18px">
      <div class="card">
        <h2>¿Qué hace este sistema?</h2>
        <p>Cada <b>sala</b> en un <b>turno fijo</b> se observa todos los días. Según el porcentaje de puestos ocupados, la sala está en un estado:</p>
        <div class="tabla-wrap"><table><thead><tr><th>Estado</th><th>Significado</th><th>Ocupación</th></tr></thead><tbody>
          ${E.map((e) => `<tr><td>${chip(e)}</td><td class="izq">${M.NOMBRES[e]}</td><td>${M.RANGOS[e]}</td></tr>`).join("")}
        </tbody></table></div>
        <p>Con las probabilidades de pasar de un estado a otro se <b>proyecta</b> qué tan probable es que cada sala quede <b>saturada</b> y así se decide <b>dónde habilitar puestos adicionales</b>.</p>
        <div class="acciones"><button class="btn" data-go="registro">Registrar datos</button><button class="btn verde" data-go="demo">Ver la demostración</button></div>
      </div>
      <div class="card hoja">
        <h2>Matriz base P</h2>
        <p class="sub">Filas = origen · Columnas = destino · 1 paso = 1 día operativo</p>
        <div class="mat-caja"><figure>${matHTML(M.P_BASE)}</figure></div>
        <div class="nota ok"><b>Largo plazo:</b> π = (${d.est.pi.map(f4).join(", ")}). La cadena es irreducible y aperiódica, así que converge a π desde cualquier estado.</div>
      </div>
    </div>
    <div class="card" style="margin-top:18px">
      <h2>Cómo usarlo en 5 pasos 🐝</h2>
      <ol class="pasos">
        <li><b>Registro:</b> carga o registra observaciones (sala, fecha, turno, puestos habilitados y ocupados). El estado se calcula solo.</li>
        <li><b>Matriz P:</b> usa la matriz base de la ficha o estima una nueva con tu historial (p<sub>ij</sub> = n<sub>ij</sub> / Σ<sub>k</sub> n<sub>ik</sub>).</li>
        <li><b>Proyección:</b> elige estado inicial u horizonte h y calcula v<sub>h</sub> = v₀·Pʰ.</li>
        <li><b>Escenarios:</b> traslada x p.p. entre transiciones de una fila y compara contra la base.</li>
        <li><b>Salas y prioridad:</b> ordena las salas por su probabilidad proyectada de saturación y decide dónde habilitar puestos.</li>
      </ol>
    </div>`;
  }

  /* ---------- REGISTRO ---------- */
  function rRegistro() {
    const lista = S.obs.filter((o) => (ui.fSala === "todas" || o.sala === ui.fSala) && (ui.fTurno === "todos" || o.turno === ui.fTurno))
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.sala.localeCompare(b.sala));
    const filas = lista.slice(0, 120).map((o) => { const e = M.clasificar(o.occ, o.cap);
      return `<tr><td class="izq"><b>${esc(o.sala)}</b></td><td>${o.fecha}</td><td>${esc(o.turno)}</td><td>${o.cap}</td><td>${o.occ}</td><td>${pc(o.occ / o.cap, 1)}</td><td>${chip(e)}</td><td><button class="btn mini rojo" data-act="borrar" data-id="${o.id}" title="Eliminar">✕</button></td></tr>`; }).join("");
    return `
    <div class="grid g2">
      <div class="card">
        <h2>Nuevo registro</h2>
        <p class="sub">Una observación = una sala, un turno y una hora de corte del día.</p>
        <div class="fila">
          <div><label>Sala</label><input id="r-sala" list="lista-salas" placeholder="Ej. Lab 1" maxlength="40"><datalist id="lista-salas">${nombresSalas().map((s) => `<option value="${esc(s)}">`).join("")}</datalist></div>
          <div><label>Fecha</label><input id="r-fecha" type="date" value="${hoy()}"></div>
          <div><label>Turno</label>${`<select id="r-turno">${TURNOS.map((t) => `<option>${t}</option>`).join("")}</select>`}</div>
        </div>
        <div class="fila" style="margin-top:12px">
          <div><label>Puestos habilitados</label><input id="r-cap" type="number" min="1" step="1" placeholder="30"></div>
          <div><label>Puestos ocupados</label><input id="r-occ" type="number" min="0" step="1" placeholder="12"></div>
        </div>
        <div class="vista" id="r-vista">Estado automático: escribe los puestos para ver la clasificación.</div>
        <div id="r-err">${erroresHTML(ui.regErr)}</div>
        <div class="acciones"><button class="btn" data-act="agregar">➕ Guardar observación</button></div>
        <div class="nota tip"><b>Se valida:</b> ocupados entre 0 y la capacidad habilitada, enteros, fecha real y que no se repita sala + fecha + turno. La capacidad se guarda en cada registro.</div>
      </div>
      <div class="card hoja">
        <h2>Datos</h2>
        <p>Hay <b>${S.obs.length}</b> observaciones guardadas en este navegador.</p>
        <div class="acciones">
          <button class="btn verde" data-act="demo">🌼 Cargar datos de demostración</button>
          <button class="btn suave" data-act="csv">⬇️ Exportar CSV</button>
          <label class="btn suave" style="display:inline-block;margin:0">⬆️ Importar CSV<input type="file" id="f-csv" accept=".csv,text/csv" hidden></label>
          <button class="btn suave" data-act="json">💾 Copia de seguridad (JSON)</button>
          <button class="btn rojo" data-act="vaciar">🗑️ Borrar todo</button>
        </div>
        <div class="nota"><b>Formato CSV:</b> <code>sala,fecha,turno,capacidad,ocupados</code> con fecha AAAA-MM-DD. Las filas inválidas se reportan y no se importan.</div>
        <div id="imp-msg"></div>
      </div>
    </div>
    <div class="card" style="margin-top:18px">
      <h2>Historial</h2>
      <div class="fila" style="max-width:520px;margin-bottom:12px">
        <div><label>Filtrar por sala</label><select data-bind="ui.fSala"><option value="todas">Todas</option>${nombresSalas().map((s) => `<option ${ui.fSala === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
        <div><label>Filtrar por turno</label>${selTurno("ui.fTurno", ui.fTurno)}</div>
      </div>
      ${lista.length ? `<div class="tabla-wrap"><table><thead><tr><th class="izq">Sala</th><th>Fecha</th><th>Turno</th><th>Habilitados</th><th>Ocupados</th><th>% ocup.</th><th>Estado</th><th></th></tr></thead><tbody>${filas}</tbody></table></div>
      <p class="sub">${lista.length > 120 ? "Mostrando los 120 más recientes de " + lista.length + "." : lista.length + " registros."}</p>` : '<div class="vacio">Sin registros con ese filtro 🐝</div>'}
    </div>`;
  }
  function leerForm() {
    return { sala: $("#r-sala").value.trim(), fecha: $("#r-fecha").value, turno: $("#r-turno").value,
      cap: $("#r-cap").value === "" ? NaN : Number($("#r-cap").value), occ: $("#r-occ").value === "" ? NaN : Number($("#r-occ").value) };
  }
  function vistaForm() {
    const o = leerForm(), v = $("#r-vista"); if (!v) return;
    if (Number.isInteger(o.cap) && o.cap > 0 && Number.isInteger(o.occ) && o.occ >= 0 && o.occ <= o.cap) {
      const e = M.clasificar(o.occ, o.cap); v.innerHTML = `Ocupación ${pc(o.occ / o.cap, 1)} → ${chip(e)}`;
    } else v.textContent = "Estado automático: completa puestos válidos para ver la clasificación.";
  }

  /* ---------- SALAS Y PRIORIDAD ---------- */
  function rSalas() {
    const act = matrizActiva();
    const filas = M.ranking(S.obs, act.M.every(Boolean) ? act.M : M.P_BASE, ui.rankH, { turno: ui.salasTurno });
    const series = new Map();
    S.obs.forEach((o) => { if (ui.salasTurno !== "todos" && o.turno !== ui.salasTurno) return; const k = o.sala + "||" + o.turno; if (!series.has(k)) series.set(k, []); series.get(k).push(o); });
    const tl = [...series.entries()].sort().map(([k, l]) => { l.sort((a, b) => a.fecha.localeCompare(b.fecha)); const [s, t] = k.split("||");
      return `<div class="linea-t"><div class="nom">${esc(s)} <span class="pill">${esc(t)}</span></div><div class="celdas">${l.map((o) => `<i class="${M.clasificar(o.occ, o.cap)}" title="${o.fecha} · ${o.occ}/${o.cap} · ${M.clasificar(o.occ, o.cap)}"></i>`).join("")}</div></div>`; }).join("");
    return `
    <div class="card">
      <h2>Análisis por sala</h2>
      <div class="fila" style="max-width:560px">
        <div><label>Turno</label>${selTurno("ui.salasTurno", ui.salasTurno)}</div>
        <div><label>Horizonte h (días)</label><input type="number" min="0" max="365" step="1" value="${ui.rankH}" data-bind="ui.rankH" data-type="int"></div>
      </div>
      ${S.cfg.modo === "estimada" && act.pendientes.length ? '<div class="nota mal"><b>Ojo:</b> la matriz estimada tiene filas pendientes; el ranking usa la matriz base mientras tanto.</div>' : ""}
      <div class="nota ok">Ranking calculado con la <b>matriz ${S.cfg.modo === "base" ? "base" : "estimada"}</b>, partiendo del <b>último estado</b> de cada sala en cada turno. Prioridad = mayor P(S) al día ${ui.rankH}.</div>
      ${filas.length ? `<div class="tabla-wrap"><table><thead><tr><th>#</th><th class="izq">Sala</th><th>Turno</th><th>Último corte</th><th>Último estado</th><th>Ocup.</th><th>Días observados</th><th>% días saturados</th><th>P(S) al día ${ui.rankH}</th></tr></thead><tbody>
      ${filas.map((r, i) => `<tr><td><b>${i + 1}</b></td><td class="izq"><b>${esc(r.sala)}</b></td><td>${esc(r.turno)}</td><td>${r.fecha}</td><td>${chip(r.estado)}</td><td>${r.ocup}/${r.cap}</td><td>${r.n}</td><td>${pc(r.pctSat, 1)}</td>
        <td><div style="display:flex;gap:8px;align-items:center;justify-content:center"><div class="barra" style="width:110px"><i style="width:${(r.pSh * 100).toFixed(1)}%"></i></div><b>${pc(r.pSh)}</b></div></td></tr>`).join("")}
      </tbody></table></div>
      ${filas[1] && Math.abs(filas[0].pSh - filas[1].pSh) < 1e-12 ? '<div class="nota tip"><b>Empates:</b> las salas que parten del mismo estado tienen la misma P(S); se desempata por el mayor % histórico de días saturados.</div>' : ""}
      ${filas[0] ? `<div class="nota"><b>Decisión:</b> se atendería primero <b>${esc(filas[0].sala)}</b> (${esc(filas[0].turno)}), con ${pc(filas[0].pSh)} de probabilidad de estar saturada al día ${ui.rankH}.</div>` : ""}`
      : '<div class="vacio">No hay datos para este turno.</div>'}
    </div>
    <div class="card" style="margin-top:18px">
      <h2>Historial visual</h2>
      <p class="sub">Cada hexágono es un día: <span class="pill ok">L libre</span> <span class="pill" style="background:#F6E2A0">M moderada</span> <span class="pill mal">S saturada</span>. Pasa el cursor para ver el detalle.</p>
      ${tl || '<div class="vacio">Sin datos</div>'}
    </div>`;
  }

  /* ---------- MATRIZ ---------- */
  function rMatriz() {
    const act = matrizActiva(), est = act.est, c = S.cfg;
    let est_html = "";
    if (c.modo === "estimada") {
      est_html = `
      <div class="card" style="margin-top:18px">
        <h2>Estimación desde el historial</h2>
        <div class="formula">p<sub>ij</sub> = n<sub>ij</sub> / Σ<sub>k</sub> n<sub>ik</sub> &nbsp;&nbsp;(n<sub>ij</sub> = veces que se pasó de i a j en días consecutivos)</div>
        <p>Series usadas: <b>${est.series}</b> · saltos válidos: <b>${est.saltosValidos}</b> · saltos omitidos por falta de un período intermedio: <b>${est.saltosOmitidos}</b></p>
        <h3>Conteos n<sub>ij</sub></h3>
        <div class="tabla-wrap" style="max-width:560px"><table><thead><tr><th>Origen \\ Destino</th>${E.map((e) => `<th>${e}</th>`).join("")}<th>Σ fila</th></tr></thead><tbody>
          ${est.conteos.map((f, i) => `<tr><td><b>${E[i]}</b></td>${f.map((x) => `<td>${x}</td>`).join("")}<td><b>${est.totales[i]}</b></td></tr>`).join("")}
          <tr class="total"><td>Total</td>${E.map((_, j) => `<td>${est.conteos.reduce((a, f) => a + f[j], 0)}</td>`).join("")}<td>${est.saltosValidos}</td></tr></tbody></table></div>
        <h3>Origen de cada fila de la matriz activa</h3>
        <div class="tabla-wrap" style="max-width:560px"><table><thead><tr><th>Fila</th><th>Observaciones de salida</th><th>Origen de las probabilidades</th></tr></thead><tbody>
          ${E.map((e, i) => `<tr><td><b>${e}</b></td><td>${est.totales[i]}</td><td>${act.origen[i] === "historial" ? '<span class="pill ok">historial</span>' : act.origen[i] === "pendiente" ? '<span class="pill mal">pendiente</span>' : '<span class="pill">matriz base</span>'}</td></tr>`).join("")}</tbody></table></div>
        ${est.totales.some((t) => t === 0) ? `<div class="nota mal"><b>Fila sin observaciones de salida:</b> ${E.filter((_, i) => est.totales[i] === 0).join(", ")}. ${c.faltantes === "base" ? "Se completó con la matriz base (se indica arriba su origen)." : "Quedó <b>pendiente</b>: no se puede proyectar hasta completarla."}</div>` : ""}
        ${est.detalle.length ? `<details><summary><b>Ver saltos omitidos (${est.detalle.length})</b></summary><ul>${est.detalle.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></details>` : ""}
      </div>`;
    }
    const errM = act.M.every(Boolean) ? M.validarMatriz(act.M) : [];
    return `
    <div class="card">
      <h2>Matriz de transición</h2>
      <label>Modo de construcción</label>
      <div class="radio-grupo">
        <label><input type="radio" name="modo" data-bind="cfg.modo" value="base" ${c.modo === "base" ? "checked" : ""}> Matriz base de la ficha</label>
        <label><input type="radio" name="modo" data-bind="cfg.modo" value="estimada" ${c.modo === "estimada" ? "checked" : ""}> Estimar con el historial</label>
      </div>
      ${c.modo === "estimada" ? `
      <div class="fila" style="margin-top:14px;max-width:640px">
        <div><label>Sala</label><select data-bind="cfg.sala"><option value="todas">Todas las salas</option>${nombresSalas().map((s) => `<option ${c.sala === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
        <div><label>Turno</label>${selTurno("cfg.turno", c.turno)}</div>
      </div>
      <label style="margin-top:14px">Si una fila no tiene observaciones de salida</label>
      <div class="radio-grupo">
        <label><input type="radio" name="falt" data-bind="cfg.faltantes" value="base" ${c.faltantes === "base" ? "checked" : ""}> Completar con la matriz base</label>
        <label><input type="radio" name="falt" data-bind="cfg.faltantes" value="pendiente" ${c.faltantes === "pendiente" ? "checked" : ""}> Dejar pendiente</label>
      </div>` : ""}
      <h3 style="margin-top:20px">Matriz activa (la que usan Proyección, Escenarios y Prioridad)</h3>
      <div class="mat-caja"><figure>${matHTML(act.M)}</figure>
        <figure><figcaption>Matriz base de la ficha (referencia)</figcaption>${matHTML(M.P_BASE)}</figure></div>
      ${errM.length ? erroresHTML(errM) : act.M.every(Boolean) ? '<div class="nota ok"><b>✔ Válida:</b> todas las probabilidades están en [0, 1] y cada fila suma 1 (tolerancia 10⁻⁹).</div>' : '<div class="nota mal"><b>Matriz incompleta:</b> completa las filas pendientes para poder proyectar.</div>'}
    </div>${est_html}`;
  }

  /* ---------- PROYECCIÓN ---------- */
  function bloqueV0(prefijo) {
    return `
      <div class="fila">
        <div><label>Estado inicial</label><select data-bind="ui.v0modo"><option value="estado" ${ui.v0modo === "estado" ? "selected" : ""}>Un solo estado</option><option value="dist" ${ui.v0modo === "dist" ? "selected" : ""}>Distribución v₀</option></select></div>
        ${ui.v0modo === "estado"
          ? `<div><label>Estado</label><select data-bind="ui.estado">${E.map((e) => `<option value="${e}" ${ui.estado === e ? "selected" : ""}>${e} · ${M.NOMBRES[e]}</option>`).join("")}</select></div>`
          : E.map((e, i) => `<div><label>v₀(${e})</label><input type="number" step="0.01" min="0" max="1" value="${ui.v0[i]}" data-bind="ui.v0.${i}" data-type="float"></div>`).join("")}
        <div><label>Horizonte h (días)</label><input type="number" min="0" max="365" step="1" value="${ui.h}" data-bind="ui.h" data-type="int"></div>
      </div>`;
  }
  function rProyeccion() {
    const act = matrizActiva();
    if (!act.M.every(Boolean)) return `<div class="card"><h2>Proyección</h2><div class="nota mal"><b>La matriz tiene filas pendientes.</b> Ve a «Matriz P» y complétalas con la base para poder proyectar.</div></div>`;
    const v0 = v0Actual();
    const errs = [...M.validarVector(v0), ...M.validarHorizonte(ui.h), ...M.validarMatriz(act.M)];
    let res = "";
    if (!errs.length) {
      const r = M.indicadores(v0, act.M, ui.h), d = r.diag;
      const salasActual = (() => { const u = new Map(); S.obs.forEach((o) => { const k = o.sala + "||" + o.turno; if (!u.has(k) || u.get(k).fecha < o.fecha) u.set(k, o); }); return [...u.values()]; })();
      const obsC = E.map((e) => salasActual.filter((o) => M.clasificar(o.occ, o.cap) === e).length);
      res = `
      <div class="grid g3" style="margin:16px 0">
        <div class="card miel kpi"><div class="hex">S</div><div><div class="v">${pc(r.pS)}</div><div class="t">P(saturada) al día ${ui.h}</div></div></div>
        <div class="card miel kpi"><div class="hex">♾️</div><div><div class="v">${pc(r.piS)}</div><div class="t">Proporción estacionaria π<sub>S</sub></div></div></div>
        <div class="card miel kpi"><div class="hex">Δ</div><div><div class="v">${r.piS != null ? ((r.pS - r.piS) * 100).toFixed(2) + " p.p." : "—"}</div><div class="t">Día ${ui.h} menos largo plazo</div></div></div>
      </div>
      <h3>Evolución desde el período 0: v<sub>t</sub> = v<sub>t−1</sub>·P</h3>
      <div class="tabla-wrap"><table><thead><tr><th>t</th><th>P(L)</th><th>P(M)</th><th>P(S)</th><th>Σ</th><th>Esperado L</th><th>Esperado M</th><th>Esperado S</th></tr></thead><tbody>
        ${r.traza.map((v, t) => `<tr><td><b>${t}</b></td>${v.map((x) => `<td>${f4(x)}</td>`).join("")}<td>${f4(v.reduce((a, b) => a + b, 0))}</td>${v.map((x) => `<td>${(x * ui.N).toFixed(3)}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div>
      <div class="fila" style="max-width:300px;margin-top:12px"><div><label>Cantidad inicial de salas (para valores esperados)</label><input type="number" min="1" step="1" value="${ui.N}" data-bind="ui.N" data-type="int"></div></div>
      <div class="nota tip"><b>Esperados vs. observados:</b> los valores «esperados» son N·v<sub>t</sub> y pueden tener decimales porque son promedios del modelo. Los <b>observados</b> son conteos reales: en el último corte registrado hay <b>${obsC[0]}</b> series en L, <b>${obsC[1]}</b> en M y <b>${obsC[2]}</b> en S.</div>
      <h3>Gráfico</h3>${lineChart(r.traza, d.est.pi)}
      <h3>Largo plazo (πP = π, Σπ = 1)</h3>
      <div class="tabla-wrap" style="max-width:640px"><table><thead><tr><th></th>${E.map((e) => `<th>π(${e})</th>`).join("")}<th>Σ</th></tr></thead><tbody>
        <tr><td><b>π</b></td>${d.est.pi.map((x) => `<td>${f4(x)}</td>`).join("")}<td>${f4(d.est.suma)}</td></tr>
        <tr><td><b>π·P</b></td>${M.vecMat(d.est.pi, act.M).map((x) => `<td>${f4(x)}</td>`).join("")}<td>—</td></tr></tbody></table></div>
      <div class="nota ${d.garantizada ? "ok" : "mal"}"><b>Diagnóstico:</b> π ${d.est.nonNeg ? "no tiene componentes negativas" : "tiene componentes negativas"} y |πP − π|<sub>máx</sub> = ${d.est.residual.toExponential(2)}.
        La cadena ${d.irreducible ? "<b>es irreducible</b>" : "<b>no es irreducible</b>"} y ${d.aperiodica ? "<b>aperiódica</b>" : "<b>periódica (periodo " + d.periodo + ")</b>"}.
        ${d.garantizada ? "Por eso la distribución estacionaria es única y las proyecciones convergen a π desde cualquier estado inicial (diferencia máxima tras 500 pasos: " + d.conv.difMax.toExponential(1) + ")." : "No se puede sostener la unicidad ni la convergencia general: la proyección se mantiene a horizonte fijo y π solo se muestra como referencia."}</div>`;
    }
    return `<div class="card"><h2>Proyección de estados</h2><p class="sub">v<sub>h</sub> = v₀ · Pʰ con la matriz activa (${S.cfg.modo === "base" ? "base" : "estimada"}).</p>${bloqueV0()}${erroresHTML(errs)}${res}</div>`;
  }

  /* ---------- ESCENARIOS ---------- */
  function calcEscenario(act, v0, sc, h) {
    const t = M.trasladar(act.M, sc.fila, sc.desde, sc.hasta, sc.x);
    if (t.error) return { error: t.error };
    const a = M.indicadores(v0, act.M, h), b = M.indicadores(v0, t.P, h);
    return { base: a, esc: b, Pesc: t.P };
  }
  function rEscenarios() {
    const act = matrizActiva();
    if (!act.M.every(Boolean)) return `<div class="card"><h2>Escenarios</h2><div class="nota mal">Completa primero las filas pendientes de la matriz.</div></div>`;
    const v0 = v0Actual(), sc = ui.sc, errs = [...M.validarVector(v0), ...M.validarHorizonte(ui.h)];
    if (!(sc.x >= 0) || Number.isNaN(sc.x)) errs.push("Los puntos porcentuales x deben ser un número mayor o igual que 0.");
    const opt = (sel) => E.map((e, i) => `<option value="${i}" ${sel === i ? "selected" : ""}>${E[sc.fila]}→${e}</option>`).join("");
    let res = "";
    if (!errs.length) {
      const r = calcEscenario(act, v0, sc, ui.h);
      if (r.error) errs.push(r.error);
      else {
        const a = r.base, b = r.esc, pa = a.diag.est.pi, pb = b.diag.est.pi;
        const dif = (x, y) => { const d = (y - x) * 100; return `<b style="color:${d > 0.005 ? "#B5402A" : d < -0.005 ? "#3E5B2A" : "inherit"}">${d > 0 ? "+" : ""}${d.toFixed(2)} p.p.</b>`; };
        res = `
        <h3>Matrices (celdas modificadas con borde punteado)</h3>
        <div class="mat-caja"><figure><figcaption>Base (matriz activa)</figcaption>${matHTML(act.M)}</figure>
          <figure><figcaption>Escenario editado</figcaption>${matHTML(r.Pesc, { mod: [[sc.fila, sc.desde], [sc.fila, sc.hasta]] })}</figure></div>
        <h3>Resultados con la misma v₀ y el mismo h = ${ui.h}</h3>
        <div class="tabla-wrap"><table><thead><tr><th class="izq">Indicador</th><th>Base</th><th>Escenario</th><th>Diferencia</th></tr></thead><tbody>
          ${E.map((e, k) => `<tr><td class="izq">P(${e}) al día ${ui.h}</td><td>${pc(a.vh[k])}</td><td>${pc(b.vh[k])}</td><td>${dif(a.vh[k], b.vh[k])}</td></tr>`).join("")}
          ${E.map((e, k) => `<tr><td class="izq">π(${e}) largo plazo</td><td>${pa ? pc(pa[k]) : "—"}</td><td>${pb ? pc(pb[k]) : "—"}</td><td>${pa && pb ? dif(pa[k], pb[k]) : "—"}</td></tr>`).join("")}
        </tbody></table></div>
        <h3>Gráfico: distribución al día ${ui.h}</h3>${barChart(a.vh, b.vh, "Base", "Escenario")}
        <div class="nota ${b.pS < a.pS ? "ok" : "mal"}"><b>Lectura:</b> trasladar ${sc.x} p.p. de ${E[sc.fila]}→${E[sc.desde]} a ${E[sc.fila]}→${E[sc.hasta]} ${b.pS < a.pS ? "<b>reduce</b>" : b.pS > a.pS ? "<b>aumenta</b>" : "no cambia"} la probabilidad de saturación al día ${ui.h} de ${pc(a.pS)} a ${pc(b.pS)}${pa && pb ? " y la de largo plazo de " + pc(pa[2]) + " a " + pc(pb[2]) : ""}.</div>
        <div class="fila" style="margin-top:14px;max-width:560px"><div><label>Guardar este escenario con el nombre</label><input data-bind="ui.nombreSc" value="${esc(ui.nombreSc)}" placeholder="Ej. Redistribución de cursos"></div><div><button class="btn verde" data-act="guardarSc">💾 Guardar escenario</button></div></div>`;
      }
    }
    const guardados = S.escenarios.length ? `<div class="tabla-wrap"><table><thead><tr><th class="izq">Nombre</th><th>Traslado</th><th>v₀</th><th>h</th><th>Guardado</th><th></th></tr></thead><tbody>
      ${S.escenarios.map((e) => `<tr><td class="izq"><b>${esc(e.nombre)}</b></td><td>${e.x} p.p. ${E[e.sc.fila]}→${E[e.sc.desde]} a ${E[e.sc.fila]}→${E[e.sc.hasta]}</td><td>${e.v0.map((x) => +x.toFixed(3)).join(", ")}</td><td>${e.h}</td><td>${esc(e.fecha)}</td>
      <td><button class="btn mini" data-act="abrirSc" data-id="${e.id}">Reabrir</button> <button class="btn mini rojo" data-act="borrarSc" data-id="${e.id}">✕</button></td></tr>`).join("")}</tbody></table></div>` : '<div class="vacio">Aún no hay escenarios guardados.</div>';
    return `
    <div class="card"><h2>Comparación de escenarios</h2>
      <p class="sub">Trasladar x p.p. de una transición a otra significa restar x/100 a la primera y sumar x/100 a la segunda, dentro de la misma fila.</p>
      ${bloqueV0()}
      <div class="fila" style="margin-top:12px">
        <div><label>Fila (estado de origen)</label><select data-bind="ui.sc.fila" data-type="int">${E.map((e, i) => `<option value="${i}" ${sc.fila === i ? "selected" : ""}>${e} · ${M.NOMBRES[e]}</option>`).join("")}</select></div>
        <div><label>Restar a la transición</label><select data-bind="ui.sc.desde" data-type="int">${opt(sc.desde)}</select></div>
        <div><label>Sumar a la transición</label><select data-bind="ui.sc.hasta" data-type="int">${opt(sc.hasta)}</select></div>
        <div><label>x (puntos porcentuales)</label><input type="number" min="0" step="0.5" value="${sc.x}" data-bind="ui.sc.x" data-type="float"></div>
      </div>
      ${erroresHTML(errs)}${res}
    </div>
    <div class="card hoja" style="margin-top:18px"><h2>Escenarios guardados</h2><p class="sub">Se conservan al cerrar y volver a abrir el sistema.</p>${guardados}</div>`;
  }

  /* ---------- DEMOSTRACIÓN ---------- */
  function rDemo() {
    const base = M.P_BASE, v0 = [0, 0, 1], h = 5;
    const t = M.trasladar(base, 2, 2, 1, 10), Pe = t.P;
    const a = M.indicadores(v0, base, h), b = M.indicadores(v0, Pe, h);
    const rb = M.ranking(S.obs, base, h, { turno: "todos" }), re = M.ranking(S.obs, Pe, h, { turno: "todos" });
    const pa = a.diag.est.pi, pb = b.diag.est.pi;
    return `
    <div class="card miel"><h2>🎯 Demostración de la ficha</h2>
      <p><b>Enunciado:</b> proyectar cinco días operativos para una sala que comienza en <b>S</b>; comparar la base con un escenario de redistribución de cursos que traslade <b>10 p.p. de S→S a S→M</b>; explicar en qué sala se atendería primero la saturación y qué diferencia hay entre la proyección al quinto día y la proporción de largo plazo.</p>
    </div>
    <div class="grid g2" style="margin-top:18px">
      <div class="card"><h3>Matriz base</h3>${matHTML(base)}<h3>Escenario (fila S: 55 → 45 y 35 → 45)</h3>${matHTML(Pe, { mod: [[2, 2], [2, 1]] })}</div>
      <div class="card"><h3>Evolución día a día desde S (base)</h3>
        <div class="tabla-wrap"><table><thead><tr><th>t</th><th>L</th><th>M</th><th>S</th></tr></thead><tbody>${a.traza.map((v, i) => `<tr><td><b>${i}</b></td>${v.map((x) => `<td>${f4(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <h3 style="margin-top:14px">Evolución día a día desde S (escenario)</h3>
        <div class="tabla-wrap"><table><thead><tr><th>t</th><th>L</th><th>M</th><th>S</th></tr></thead><tbody>${b.traza.map((v, i) => `<tr><td><b>${i}</b></td>${v.map((x) => `<td>${f4(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
    </div>
    <div class="card" style="margin-top:18px"><h3>Comparación al día 5</h3>${barChart(a.vh, b.vh, "Base", "Escenario")}
      <div class="tabla-wrap" style="margin-top:12px"><table><thead><tr><th class="izq">Indicador</th><th>Base</th><th>Escenario</th><th>Diferencia</th></tr></thead><tbody>
        <tr><td class="izq">P(S) al día 5</td><td>${pc(a.pS)}</td><td>${pc(b.pS)}</td><td><b>${((b.pS - a.pS) * 100).toFixed(2)} p.p.</b></td></tr>
        <tr><td class="izq">π(S) largo plazo</td><td>${pc(pa[2])}</td><td>${pc(pb[2])}</td><td><b>${((pb[2] - pa[2]) * 100).toFixed(2)} p.p.</b></td></tr>
        <tr><td class="izq">P(S) día 5 − π(S)</td><td>${((a.pS - pa[2]) * 100).toFixed(2)} p.p.</td><td>${((b.pS - pb[2]) * 100).toFixed(2)} p.p.</td><td>—</td></tr></tbody></table></div>
    </div>
    <div class="grid g2" style="margin-top:18px">
      <div class="card hoja"><h3>¿Qué sala se atendería primero?</h3>
        <p class="sub">Ranking con los datos registrados, parte del último estado de cada sala, h = 5.</p>
        <div class="tabla-wrap"><table><thead><tr><th>#</th><th class="izq">Sala</th><th>Turno</th><th>Último</th><th>P(S) base</th><th>P(S) escenario</th></tr></thead><tbody>
        ${rb.slice(0, 6).map((r, i) => { const q = re.find((x) => x.sala === r.sala && x.turno === r.turno); return `<tr><td>${i + 1}</td><td class="izq"><b>${esc(r.sala)}</b></td><td>${esc(r.turno)}</td><td>${chip(r.estado)}</td><td>${pc(r.pSh)}</td><td>${pc(q.pSh)}</td></tr>`; }).join("")}</tbody></table></div></div>
      <div class="card"><h3>Explicación</h3>
        <ul>
          <li>Una sala que parte en <b>S</b> tiene <b>${pc(a.pS)}</b> de seguir saturada al día 5 con la matriz base. Con la redistribución de cursos baja a <b>${pc(b.pS)}</b> (${((b.pS - a.pS) * 100).toFixed(2)} p.p.).</li>
          <li>Se atendería primero <b>${rb[0] ? esc(rb[0].sala) + " (" + esc(rb[0].turno) + ")" : "—"}</b>: ${rb[0] ? "es la que, partiendo de su último estado (" + rb[0].estado + "), tiene mayor probabilidad proyectada de saturarse (" + pc(rb[0].pSh) + ")" : ""}.</li>
          ${rb[1] && Math.abs(rb[0].pSh - rb[1].pSh) < 1e-12 ? "<li><b>Empates:</b> varias salas parten del mismo estado y por eso tienen igual P(S) proyectada; se desempata por el mayor porcentaje histórico de días saturados.</li>" : ""}
          <li>La proyección al día 5 depende del estado inicial (${pc(a.pS)} desde S); la proporción de largo plazo (<b>${pc(pa[2])}</b> en la base) no depende de dónde se empiece. Al día 5 todavía queda ${((a.pS - pa[2]) * 100).toFixed(2)} p.p. de «memoria» de haber empezado saturada.</li>
          <li>El escenario baja también el largo plazo de ${pc(pa[2])} a ${pc(pb[2])}: la redistribución no solo alivia los primeros días, sino que reduce la proporción de días saturados.</li>
        </ul></div>
    </div>`;
  }

  /* ---------- VALIDACIÓN (autopruebas) ---------- */
  function pruebas() {
    const R = [], t = (nombre, ok, det) => R.push({ nombre, ok, det });
    const P = M.P_BASE;
    t("Con h = 0 el sistema devuelve v₀", M.proyectar([0.2, 0.3, 0.5], P, 0)[0].join() === "0.2,0.3,0.5", "v₀ = (0.2, 0.3, 0.5)");
    E.forEach((e, i) => { const v = [0, 0, 0]; v[i] = 1; const r = M.proyectar(v, P, 1)[1]; t(`Con h = 1 desde ${e} devuelve la fila ${e} de P`, r.every((x, j) => Math.abs(x - P[i][j]) < 1e-12), r.map(f4).join(", ")); });
    t("Cada fila de la matriz base suma 1", M.validarMatriz(P).length === 0, "tolerancia 10⁻⁹");
    const est = M.estacionaria(P);
    t("π cumple πP = π, Σπ = 1 y π ≥ 0", est.ok, "π = " + est.pi.map(f4).join(", "));
    const d = M.diagnostico(P); t("La cadena base es irreducible y aperiódica", d.garantizada, "periodo " + d.periodo);
    const v5 = M.proyectar([0, 0, 1], P, 5)[5], m5 = M.matPow(P, 5)[2];
    t("v₅ por pasos coincide con la fila S de P⁵", v5.every((x, i) => Math.abs(x - m5[i]) < 1e-12), v5.map(f4).join(", "));
    const hist = [1, 2, 5, 9, 10, 6].map((o, i) => ({ id: i, sala: "T", fecha: "2026-01-0" + (i + 1), turno: "Tarde", cap: 10, occ: o }));
    const eh = M.estimar(hist);
    t("Estimación con historial pequeño (L,L,M,S,S,M): n_LL=1, n_LM=1, n_MS=1, n_SS=1, n_SM=1", eh.conteos.flat().join() === "1,1,0,0,0,1,0,1,1" && eh.P[0][0] === 0.5, "p_LL = 1/2, p_LM = 1/2");
    t("Un día faltante omite el salto", M.estimar(hist.filter((_, i) => i !== 2)).saltosOmitidos === 1, "1 salto omitido");
    t("Entrada inválida: ocupados > capacidad se rechaza", M.validarObservacion({ sala: "A", fecha: "2026-01-01", turno: "Tarde", cap: 10, occ: 11 }, []).length === 1, "mensaje claro al usuario");
    t("Entrada inválida: período duplicado se rechaza", M.validarObservacion({ sala: "T", fecha: "2026-01-01", turno: "Tarde", cap: 10, occ: 3 }, hist).length === 1, "sala + fecha + turno");
    t("Entrada inválida: v₀ que no suma 1 se rechaza", M.validarVector([0.5, 0.5, 0.5]).length === 1, "suma 1.5");
    t("Entrada inválida: h negativo o decimal se rechaza", M.validarHorizonte(-1).length === 1 && M.validarHorizonte(2.5).length === 1, "h entero ≥ 0");
    const sc = M.trasladar(P, 2, 2, 1, 10).P;
    t("Escenario: la fila S sigue sumando 1 y cambia a (0.10, 0.45, 0.45)", M.validarMatriz(sc).length === 0 && sc[2].map((x) => +x.toFixed(6)).join() === "0.1,0.45,0.45", sc[2].join(", "));
    t("Traslado imposible (restar más de lo disponible) se rechaza", !!M.trasladar(P, 2, 2, 1, 60).error, "55 − 60 < 0");
    const copia = JSON.parse(JSON.stringify({ escenarios: [{ P: sc, h: 5 }] }));
    t("Reapertura de un escenario guardado reproduce el mismo resultado", M.proyectar([0, 0, 1], copia.escenarios[0].P, 5)[5].join() === M.proyectar([0, 0, 1], sc, 5)[5].join(), "ida y vuelta por JSON");
    t("Clasificación en los bordes (40 puestos: 15→L, 16→M, 33→M, 34→S)", [15, 16, 33, 34].map((o) => M.clasificar(o, 40)).join("") === "LMMS", "40 % y 85 % pertenecen al estado superior");
    return R;
  }
  function rValidacion() {
    const R = pruebas(), okN = R.filter((r) => r.ok).length;
    return `
    <div class="card"><h2>Autopruebas del sistema</h2>
      <div class="nota ${okN === R.length ? "ok" : "mal"}"><b>${okN} de ${R.length} comprobaciones correctas.</b> Se ejecutan cada vez que abres esta pestaña. Tolerancia numérica documentada: <code>10⁻⁹</code>.</div>
      ${R.map((r) => `<div class="test ${r.ok ? "ok" : "mal"}"><span class="ic">${r.ok ? "✔" : "✖"}</span><div><b>${r.nombre}</b><br><span class="sub">${esc(r.det)}</span></div></div>`).join("")}
    </div>
    <div class="card hoja" style="margin-top:18px"><h2>Comprobación independiente (a mano o en Excel)</h2>
      <p>Para verificar fuera del sistema, desde <b>S</b>:</p>
      <div class="formula">v₁ = (0.10, 0.35, 0.55) &nbsp;→&nbsp; v₂ = v₁·P = (0.10·0.70+0.35·0.20+0.55·0.10, …) = (0.1950, 0.4000, 0.4050)</div>
      <p>En Excel: <code>=MMULT(v;P)</code> repetido, o <code>=MMULT(v0;MPOTENCIA(P;h))</code> con la matriz P en un rango 3×3. La distribución estacionaria sale de resolver el sistema <code>πP = π, Σπ = 1</code>: <b>π = (11/31, 13/31, 7/31)</b>.</p></div>`;
  }

  /* ---------- GUÍA ---------- */
  function rAyuda() {
    return `
    <div class="grid g2">
      <div class="card"><h2>¿Por qué el estado actual resume la información?</h2>
        <p>El modelo supone la <b>propiedad de Markov</b>: la probabilidad de que mañana una sala esté Libre, Moderada o Saturada depende <b>solo del estado de hoy</b>, no de cómo llegó hasta ahí. Si hoy está saturada, ya sabemos que tiene mucha demanda; lo que pasó la semana pasada aporta poco una vez conocido el estado actual. Esto permite describir todo el comportamiento con una matriz 3×3.</p>
        <div class="formula">P(X<sub>t+1</sub>=j | X<sub>t</sub>=i, X<sub>t−1</sub>, …, X<sub>0</sub>) = P(X<sub>t+1</sub>=j | X<sub>t</sub>=i) = p<sub>ij</sub></div></div>
      <div class="card"><h2>Limitaciones de usar probabilidades constantes</h2>
        <ul>
          <li><b>Estacionalidad:</b> no distingue lunes de viernes, ni semana de exámenes, ni feriados.</li>
          <li><b>Una matriz por turno y sala:</b> mezclar turnos o salas con distinta demanda diluye las probabilidades.</li>
          <li><b>Estimación con pocos datos:</b> con historiales cortos las p<sub>ij</sub> son muy inestables.</li>
          <li><b>Discretización:</b> 40 % y 85 % son cortes didácticos; 84 % y 86 % cambian de estado.</li>
          <li><b>Independencia entre salas:</b> si una se satura, parte de los alumnos se mueve a otra; el modelo no lo ve.</li>
          <li><b>Horizonte:</b> a mayor h, más pesa el supuesto de que P no cambia.</li>
        </ul></div>
    </div>
    <div class="card" style="margin-top:18px"><h2>Fórmulas que implementa el sistema</h2>
      <div class="formula">Estimación: p<sub>ij</sub> = n<sub>ij</sub> / Σ<sub>k</sub> n<sub>ik</sub></div>
      <div class="formula">Proyección: v<sub>h</sub> = v₀ · Pʰ &nbsp;(v<sub>t</sub> = v<sub>t−1</sub> · P)</div>
      <div class="formula">Largo plazo: πP = π, &nbsp;Σ<sub>i</sub> π<sub>i</sub> = 1 &nbsp;(se resuelve el sistema lineal por eliminación de Gauss)</div>
      <div class="formula">Valores esperados: N · v<sub>t</sub> &nbsp;(promedios del modelo, no conteos observados)</div>
      <div class="formula">Escenario: p′<sub>i,a</sub> = p<sub>i,a</sub> − x/100 &nbsp;y&nbsp; p′<sub>i,b</sub> = p<sub>i,b</sub> + x/100</div></div>
    <div class="grid g2" style="margin-top:18px">
      <div class="card hoja"><h2>Dónde está cada cosa en el código</h2>
        <ul><li><code>js/markov.js</code>: toda la matemática (clasificación, estimación, proyección, π, validaciones).</li>
        <li><code>js/app.js</code>: pantallas, formularios y guardado en el navegador.</li>
        <li><code>data/demo.js</code>: historial sintético de demostración.</li>
        <li><code>tests/test_markov.js</code>: pruebas (<code>node tests/test_markov.js</code>).</li>
        <li><code>css/styles.css</code>: estilos del tema abejitas.</li></ul></div>
      <div class="card"><h2>Origen de los datos</h2><p>Los datos precargados son <b>sintéticos</b>, generados con una semilla fija (<code>tools/gen_demo.js</code>) a partir de la matriz base. No son mediciones reales. La matriz base y la demostración provienen de la ficha del Equipo 01 del proyecto de IO II.</p>
        <p><b>Integrantes:</b> José Jhunior Alanoca Castillo · Milagros Libertad Virginia Bustamante Chuquimia · Limbert Franz Flores Acarapi.</p></div>
    </div>`;
  }

  /* ============================================================
     Enrutado y eventos
     ============================================================ */
  const RENDER = { inicio: rInicio, registro: rRegistro, salas: rSalas, matriz: rMatriz, proyeccion: rProyeccion, escenarios: rEscenarios, demo: rDemo, validacion: rValidacion, ayuda: rAyuda };
  function pintar() {
    const el = $("#p-" + ui.tab); el.innerHTML = RENDER[ui.tab]();
    if (ui.tab === "registro") vistaForm();
  }
  function ir(t) {
    if (!RENDER[t]) t = "inicio"; ui.tab = t;
    document.querySelectorAll(".pagina").forEach((p) => p.classList.toggle("on", p.id === "p-" + t));
    document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("on", a.dataset.t === t));
    pintar(); if (location.hash !== "#" + t) history.replaceState(null, "", "#" + t); window.scrollTo({ top: 0 });
  }
  $("#tabs").innerHTML = PAGINAS.map(([k, n]) => `<li><a href="#${k}" data-t="${k}">${n}</a></li>`).join("");

  function fijar(path, val) {
    const p = path.split("."), raiz = p[0] === "ui" ? ui : S.cfg; const ruta = p[0] === "ui" ? p.slice(1) : p.slice(1);
    let o = raiz; for (let i = 0; i < ruta.length - 1; i++) o = o[ruta[i]]; o[ruta[ruta.length - 1]] = val;
  }
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[data-t]"); if (a) { ev.preventDefault(); ir(a.dataset.t); return; }
    const g = ev.target.closest("[data-go]"); if (g) { ir(g.dataset.go); return; }
    const b = ev.target.closest("[data-act]"); if (!b) return;
    const id = Number(b.dataset.id);
    switch (b.dataset.act) {
      case "agregar": {
        const o = leerForm(), e = M.validarObservacion(o, S.obs);
        if (e.length) { ui.regErr = e; $("#r-err").innerHTML = erroresHTML(e); return; }
        ui.regErr = []; S.obs.push({ id: S.sig++, sala: o.sala, fecha: o.fecha, turno: o.turno, cap: o.cap, occ: o.occ });
        guardar(); toast("Observación guardada 🐝"); pintar(); break; }
      case "borrar": S.obs = S.obs.filter((o) => o.id !== id); guardar(); pintar(); toast("Registro eliminado"); break;
      case "demo": if (!S.obs.length || confirm("Esto reemplaza tus registros actuales por los datos de demostración. ¿Continuar?")) { cargarDemo(); pintar(); toast("Datos de demostración cargados 🌼"); } break;
      case "vaciar": if (confirm("¿Borrar TODAS las observaciones? Los escenarios guardados se conservan.")) { S.obs = []; guardar(); pintar(); toast("Datos borrados"); } break;
      case "csv": {
        const t = "sala,fecha,turno,capacidad,ocupados\n" + S.obs.map((o) => [o.sala, o.fecha, o.turno, o.cap, o.occ].map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(",")).join("\n");
        descargar("observaciones_salas.csv", t, "text/csv"); break; }
      case "json": descargar("copia_abejitas.json", JSON.stringify(S, null, 2), "application/json"); break;
      case "guardarSc": {
        const act = matrizActiva(), v0 = v0Actual(), r = calcEscenario(act, v0, ui.sc, ui.h);
        if (r.error) { toast(r.error); return; }
        const nombre = (ui.nombreSc || "").trim() || "Escenario " + (S.escenarios.length + 1);
        S.escenarios.push({ id: Date.now(), nombre, fecha: new Date().toLocaleString("es-BO"), sc: Object.assign({}, ui.sc), v0, h: ui.h, P: act.M, Pesc: r.Pesc });
        ui.nombreSc = ""; guardar(); pintar(); toast("Escenario guardado 💾"); break; }
      case "abrirSc": { const e = S.escenarios.find((x) => x.id === id); if (!e) return;
        ui.sc = Object.assign({}, e.sc); ui.h = e.h; ui.v0 = e.v0.slice(); ui.v0modo = "dist"; pintar(); toast("Escenario «" + e.nombre + "» reabierto"); break; }
      case "borrarSc": S.escenarios = S.escenarios.filter((x) => x.id !== id); guardar(); pintar(); break;
    }
  });
  document.addEventListener("input", (ev) => { if (ev.target.id && ev.target.id.startsWith("r-")) vistaForm(); });
  document.addEventListener("change", (ev) => {
    const el = ev.target;
    if (el.id === "f-csv") { importarCSV(el.files[0]); el.value = ""; return; }
    if (!el.dataset.bind) return;
    let v = el.value; const tp = el.dataset.type;
    if (tp === "int") v = v === "" ? NaN : Number(v); else if (tp === "float") v = v === "" ? NaN : parseFloat(v);
    fijar(el.dataset.bind, v);
    if (el.dataset.bind.startsWith("cfg.")) guardar();
    pintar();
  });
  function descargar(nombre, texto, tipo) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + texto], { type: tipo + ";charset=utf-8" })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importarCSV(file) {
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      const lineas = String(rd.result).replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
      let ok = 0; const malas = [];
      lineas.forEach((l, i) => {
        const c = l.split(",").map((x) => x.replace(/^"|"$/g, "").trim());
        if (i === 0 && /sala/i.test(c[0])) return;
        const o = { sala: c[0], fecha: c[1], turno: c[2], cap: Number(c[3]), occ: Number(c[4]) };
        const e = M.validarObservacion(o, S.obs);
        if (e.length) malas.push(`Línea ${i + 1}: ${e[0]}`); else { S.obs.push(Object.assign({ id: S.sig++ }, o)); ok++; }
      });
      guardar(); pintar();
      const m = $("#imp-msg"); if (m) m.innerHTML = `<div class="nota ${malas.length ? "mal" : "ok"}"><b>${ok}</b> filas importadas, <b>${malas.length}</b> rechazadas.${malas.length ? "<ul>" + malas.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join("") + "</ul>" : ""}</div>`;
      toast(ok + " filas importadas");
    };
    rd.readAsText(file);
  }
  window.addEventListener("hashchange", () => ir(location.hash.slice(1)));
  ir(location.hash.slice(1) || "inicio");
})();
