# 🐝 Planificación de Salas de Computación · Cadenas de Markov
**Investigación Operativa II – Proyecto de aplicación de cadenas de Markov · Equipo 01 · Grupo Abejitas**

Integrantes: José Jhunior Alanoca Castillo · Milagros Libertad Virginia Bustamante Chuquimia · Limbert Franz Flores Acarapi
Jefatura de grupo: Mayra Toro Limachi

## Cómo ejecutarlo
Es una página web estática (HTML + CSS + JavaScript), **sin instalar nada**.
- **Local:** abre `index.html` con doble clic (Chrome, Edge o Firefox).
- **En la web:** sube TODA la carpeta (manteniendo `css/`, `js/`, `data/`) a GitHub Pages, Netlify, Vercel o cualquier hosting estático. `index.html` debe quedar en la raíz.
- Requiere internet solo para las tipografías de Google Fonts; sin internet usa fuentes del sistema y funciona igual.

## Dependencias y origen de los datos
- Sin librerías externas. Las operaciones de álgebra lineal (productos, potencias, sistema πP = π) están programadas en `js/markov.js`.
- Los datos precargados (`data/demo.js`) son **sintéticos**, generados con `tools/gen_demo.js` (semilla fija) a partir de la matriz base. Incluyen un día faltante (para mostrar que se omite el salto) y una sala (Lab 4) que nunca se satura (fila S sin observaciones de salida).
- Los registros y escenarios se guardan en `localStorage` del navegador: se conservan al cerrar y reabrir.

## Modelo (ficha del Equipo 01)
Entidad: sala por turno fijo · 1 paso = 1 día operativo · Estados: L (<40 %), M (40 % a <85 %), S (85 %–100 %)

P_base = 1/100 · [[70,25,5],[20,60,20],[10,35,55]]

## Estructura
```
index.html          página principal
css/styles.css      estilos (tema abejitas, sin azul)
js/markov.js        núcleo matemático (sin interfaz)
js/app.js           pantallas, formularios, guardado
data/demo.js        historial sintético
tools/gen_demo.js   generador de los datos
tests/test_markov.js  pruebas  →  node tests/test_markov.js
```

## Requerimientos → dónde están
| Requerimiento | Pestaña |
|---|---|
| Registro y validación de datos (ocupados ≤ capacidad, duplicados, fechas) | Registro |
| Matriz base y estimación p_ij = n_ij/Σn_ik con conteos, filas sin salida, saltos omitidos | Matriz P |
| Proyección v_h = v₀Pʰ, tabla desde t=0, esperados vs observados | Proyección |
| Comparación de escenarios (x p.p. dentro de la misma fila) y guardado | Escenarios |
| Último estado y % de días saturados por sala; ranking por P(S) proyectada | Salas y prioridad |
| Distribución estacionaria, unicidad y convergencia | Proyección |
| Demostración de la ficha (5 días desde S, 10 p.p. S→S a S→M) | Demostración |
| h=0 → v₀, h=1 → fila de P, estimación a mano, entradas inválidas, reapertura | Validación |
| Por qué el estado actual resume la información; limitaciones | Guía |

## Resultados de la demostración (verificables a mano / Excel)
- Desde S, base: v₁=(0.10, 0.35, 0.55), v₂=(0.1950, 0.4275, 0.3775), … v₅=(0.3231, 0.4284, 0.2485)
- Escenario (fila S = 0.10, 0.45, 0.45): v₅=(0.3340, 0.4578, 0.2082)
- Largo plazo base: π = (11/31, 13/31, 7/31) = (0.3548, 0.4194, 0.2258)
- Largo plazo escenario: π = (0.3611, 0.4444, 0.1944)

## Preguntas típicas de defensa
1. **¿Por qué una cadena de Markov?** La ocupación de mañana depende del estado de hoy; el estado resume lo necesario.
2. **¿Cómo se estima P?** Se cuentan los pasos entre días consecutivos (n_ij) y se divide por el total de cada fila.
3. **¿Qué hace si falta un día?** Omite ese salto; no inventa transiciones.
4. **¿Por qué converge a π?** La matriz es irreducible y aperiódica (todos sus elementos son positivos).
5. **¿Qué limitación tiene?** Probabilidades constantes: no capta días de la semana, exámenes ni feriados.
