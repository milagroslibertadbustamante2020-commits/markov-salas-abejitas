const M = require("../js/markov.js"); let ok = 0, bad = 0;
const eq = (a, b, m, t = 1e-9) => { const c = Math.abs(a - b) < t; c ? ok++ : bad++; console.log((c ? "OK  " : "FALLA ") + m + "  → " + a); };
const P = M.P_BASE;
// Proyección: h=0 → v0 ; h=1 desde S → fila S
eq(M.proyectar([0,0,1], P, 0)[0][2], 1, "h=0 devuelve v0");
const v1 = M.proyectar([0,0,1], P, 1)[1]; eq(v1[0], .10, "h=1 desde S: p(S→L)"); eq(v1[1], .35, "h=1 desde S: p(S→M)"); eq(v1[2], .55, "h=1 desde S: p(S→S)");
// Estacionaria (cálculo manual con cofactores): π = (0.4, 0.4, 0.2)?? se verifica con πP=π
const e = M.estacionaria(P); console.log("π base =", e.pi.map(x => x.toFixed(6)).join(", "));
eq(e.residual, 0, "πP = π (residual)", 1e-12); eq(e.suma, 1, "Σπ = 1");
// Escenario 10 p.p. S→S a S→M
const sc = M.trasladar(P, 2, 2, 1, 10).P; console.log("fila S escenario =", sc[2]);
const v5b = M.proyectar([0,0,1], P, 5)[5], v5e = M.proyectar([0,0,1], sc, 5)[5];
console.log("v5 base =", v5b.map(x=>x.toFixed(6)).join(", ")); console.log("v5 esc  =", v5e.map(x=>x.toFixed(6)).join(", "));
console.log("π esc =", M.estacionaria(sc).pi.map(x=>x.toFixed(6)).join(", "));
const d = M.diagnostico(P); console.log("irreducible", d.irreducible, "periodo", d.periodo, "converge", d.conv.converge);
eq(M.validarMatriz(P).length, 0, "matriz base válida (0 errores)");
// Clasificación en los bordes
["L","M","M","S","S"].forEach((x,i)=>{ const occ=[15,16,33,34,40][i]; const c=M.clasificar(occ,40); (c===x?ok++:bad++); console.log((c===x?"OK  ":"FALLA ")+`40 puestos, ${occ} ocupados → ${c}`); });
// Estimación con historial pequeño verificable a mano (cap 10): L,L,M,S,S,M → LL, LM, MS, SS, SM
const h = ["2026-01-01","2026-01-02","2026-01-03","2026-01-04","2026-01-05","2026-01-06"], occ = [1,2,5,9,10,6];
const obs = h.map((f,i)=>({id:i,sala:"T",fecha:f,turno:"Tarde",cap:10,occ:occ[i]}));
const es = M.estimar(obs); console.log("conteos", JSON.stringify(es.conteos), "totales", es.totales);
eq(es.conteos[0][0],1,"n_LL=1"); eq(es.conteos[0][1],1,"n_LM=1"); eq(es.conteos[1][2],1,"n_MS=1"); eq(es.conteos[2][2],1,"n_SS=1"); eq(es.conteos[2][1],1,"n_SM=1");
eq(es.P[0][0],.5,"p_LL=1/2"); eq(es.P[2][2],.5,"p_SS=1/2");
// Salto omitido
const o2 = obs.filter((_,i)=>i!==2); eq(M.estimar(o2).saltosOmitidos,1,"falta un día → 1 salto omitido");
// Validaciones
eq(M.validarObservacion({sala:"A",fecha:"2026-01-01",turno:"Tarde",cap:10,occ:11},[]).length,1,"ocupados > capacidad se rechaza");
eq(M.trasladar(P,2,2,1,60).error?1:0,1,"restar más de lo disponible se rechaza");
console.log(`\n${ok} correctas, ${bad} fallas`); process.exit(bad?1:0);
