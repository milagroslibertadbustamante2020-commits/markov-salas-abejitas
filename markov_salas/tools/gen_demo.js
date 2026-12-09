// Genera data/demo.js con un historial SINTÉTICO reproducible (semilla fija).
const M = require("../js/markov.js");
let s = 20261207; const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const salas = [["Lab 1", 30], ["Lab 2", 25], ["Lab 3", 40], ["Lab 4", 20], ["Sala Sistemas", 36]];
const rango = { L: [0.10, 0.38], M: [0.42, 0.83], S: [0.86, 1.0] };
const obs = []; let id = 1;
function serie(sala, cap, turno, n, inicio, estIni, sinS) {
  let e = M.ESTADOS.indexOf(estIni);
  for (let d = 0; d < n; d++) {
    const [a, b] = rango[M.ESTADOS[e]];
    let occ = Math.round(cap * (a + (b - a) * rnd()));
    while (M.clasificar(occ, cap) !== M.ESTADOS[e]) occ = Math.round(cap * (a + (b - a) * rnd()));
    const f = new Date(Date.UTC(2026, 10, 1) + (inicio + d) * 86400000).toISOString().slice(0, 10);
    obs.push({ id: id++, sala, fecha: f, turno, cap, occ });
    let r = rnd(), P = M.P_BASE[e].slice();
    if (sinS) { P[2] = 0; const t = P[0] + P[1]; P = [P[0] / t, P[1] / t, 0]; }
    e = r < P[0] ? 0 : r < P[0] + P[1] ? 1 : 2;
  }
}
serie("Lab 1", 30, "Tarde", 18, 0, "M");
serie("Lab 2", 25, "Tarde", 18, 0, "S");
serie("Lab 3", 40, "Tarde", 18, 0, "L");
serie("Lab 4", 20, "Tarde", 18, 0, "L", true);   // nunca satura → fila S sin salidas
serie("Sala Sistemas", 36, "Tarde", 18, 0, "S");
serie("Lab 1", 30, "Mañana", 12, 0, "L");
serie("Lab 3", 40, "Noche", 12, 0, "M");
// Quitamos un día intermedio de Lab 2 (Tarde) para demostrar que el salto se omite
const gap = obs.findIndex((o) => o.sala === "Lab 2" && o.turno === "Tarde" && o.fecha === "2026-11-08");
obs.splice(gap, 1);
require("fs").writeFileSync(__dirname + "/../data/demo.js",
  "/* Datos SINTÉTICOS de demostración (generados con tools/gen_demo.js, semilla fija). */\nwindow.DEMO_OBS = " + JSON.stringify(obs) + ";\n");
console.log("registros:", obs.length);
