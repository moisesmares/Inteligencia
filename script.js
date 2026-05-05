const canvas = document.getElementById('grafoCanvas');
const ctx = canvas.getContext('2d');

const inputInicio = document.getElementById('nodoInicio');
const inputFinal = document.getElementById('nodoFinal');
const inputSentido = document.getElementById('sentido');
const inputModoEdicion = document.getElementById('modoEdicion');
const inputArchivo = document.getElementById('archivoGrafo');

const recorridoDiv = document.getElementById('recorridoDiv');
const estadoMsg = document.getElementById('estadoMsg');
const graphSummary = document.getElementById('graphSummary');
const metricRuta = document.getElementById('metricRuta');
const metricVisitados = document.getElementById('metricVisitados');
const metricLongitud = document.getElementById('metricLongitud');
const algorithmLabel = document.getElementById('algorithmLabel');

const STORAGE_KEY = 'laboratorio_busquedas_grafo_v2';
const NODE_RADIUS = 20;
const CLICK_DISTANCE = 22;
const EDGE_DELETE_TOLERANCE = 8;

let nodos = [];
let enlaces = [];
let routePath = [];
let selectedNodeId = null;
let draggingNodeId = null;
let dragOffset = { x: 0, y: 0 };
let animationFrame = null;

// Grafo importado desde el JSON
const grafoEjemplo = {
  "nodos": [
    {"id":1,"x":572.9442970822281,"y":480},{"id":2,"x":431.6976127320955,"y":182.2296626984127},{"id":3,"x":629.6419098143236,"y":124.68998015873017},{"id":4,"x":370.026525198939,"y":353.8566468253968},{"id":5,"x":96.48541114058355,"y":112.78521825396825},{"id":6,"x":584.8806366047745,"y":418.3407738095238},{"id":7,"x":204.90716180371354,"y":23.49950396825397},{"id":8,"x":278.51458885941645,"y":102.86458333333334},{"id":9,"x":365.053050397878,"y":271.515376984127},{"id":10,"x":567.9708222811671,"y":225.88045634920636},{"id":11,"x":34.814323607427056,"y":31.436011904761905},{"id":12,"x":485.41114058355436,"y":227.86458333333334},{"id":13,"x":303.3819628647215,"y":382.62648809523813},{"id":14,"x":716.1803713527852,"y":53.261408730158735},{"id":15,"x":190.9814323607427,"y":166.35664682539684},{"id":16,"x":642.5729442970822,"y":346.9122023809524},{"id":17,"x":506.2997347480106,"y":319.13442460317464},{"id":18,"x":583.8859416445623,"y":37.38839285714286},{"id":19,"x":668.4350132625995,"y":271.515376984127},{"id":20,"x":714.1909814323608,"y":388.57886904761904},{"id":21,"x":511.2732095490716,"y":49.293154761904766},{"id":22,"x":515.2519893899205,"y":144.53125},{"id":23,"x":702.2546419098144,"y":180.24553571428572},{"id":24,"x":246.684350132626,"y":257.62648809523813},{"id":25,"x":722.1485411140584,"y":323.10267857142856},{"id":26,"x":582.8912466843501,"y":348.8963293650794},{"id":27,"x":340.18567639257293,"y":47.30902777777778},{"id":28,"x":374.0053050397878,"y":128.65823412698413}
  ],
  "enlaces": [
    {"desde":1,"hasta":6},{"desde":13,"hasta":1},{"desde":1,"hasta":4},{"desde":4,"hasta":13},{"desde":13,"hasta":24},{"desde":4,"hasta":9},{"desde":24,"hasta":9},{"desde":9,"hasta":17},{"desde":17,"hasta":26},{"desde":26,"hasta":16},{"desde":16,"hasta":6},{"desde":16,"hasta":20},{"desde":16,"hasta":25},{"desde":16,"hasta":19},{"desde":16,"hasta":10},{"desde":10,"hasta":12},{"desde":19,"hasta":23},{"desde":23,"hasta":3},{"desde":23,"hasta":22},{"desde":19,"hasta":3},{"desde":3,"hasta":14},{"desde":14,"hasta":23},{"desde":18,"hasta":14},{"desde":3,"hasta":18},{"desde":18,"hasta":21},{"desde":22,"hasta":21},{"desde":28,"hasta":21},{"desde":28,"hasta":22},{"desde":2,"hasta":22},{"desde":2,"hasta":28},{"desde":2,"hasta":12},{"desde":9,"hasta":28},{"desde":9,"hasta":2},{"desde":8,"hasta":28},{"desde":28,"hasta":27},{"desde":27,"hasta":8},{"desde":27,"hasta":21},{"desde":27,"hasta":7},{"desde":7,"hasta":11},{"desde":11,"hasta":5},{"desde":15,"hasta":5},{"desde":15,"hasta":24},{"desde":15,"hasta":8},{"desde":7,"hasta":8},{"desde":20,"hasta":25}
  ]
};

const algorithmNames = {
  ancho: 'Búsqueda en ancho',
  profundidad: 'Búsqueda en profundidad',
  escalada: 'Escalada simple',
  maxpendiente: 'Escalada máxima pendiente',
  primero: 'Primero el mejor'
};

function msg(texto, tipo = 'info') {
  const prefix = {
    info: 'ℹ️',
    ok: '✅',
    warn: '⚠️',
    error: '❌'
  }[tipo] || 'ℹ️';
  estadoMsg.textContent = `${prefix} ${texto}`;
}

function actualizarResumen() {
  graphSummary.textContent = `${nodos.length} nodos · ${enlaces.length} aristas`;
  const maxId = nodos.length ? Math.max(...nodos.map(n => n.id)) : 1;
  inputInicio.max = String(maxId);
  inputFinal.max = String(maxId);
}

function actualizarMetricas(resultado = null) {
  if (!resultado) {
    metricRuta.textContent = '-';
    metricVisitados.textContent = '-';
    metricLongitud.textContent = '-';
    return;
  }
  metricRuta.textContent = resultado.path ? 'Sí' : 'No';
  metricVisitados.textContent = resultado.visitedOrder.length;
  metricLongitud.textContent = resultado.path ? Math.max(resultado.path.length - 1, 0) : '-';
}

function actualizarRutaTexto(resultado) {
  if (!resultado || !resultado.path) {
    recorridoDiv.textContent = 'No se encontró ruta con el algoritmo seleccionado.';
    return;
  }
  recorridoDiv.textContent = `Ruta encontrada: ${resultado.path.join(' → ')}\nVisitados: ${resultado.visitedOrder.join(', ')}`;
}

function nodeById(id) {
  return nodos.find(n => n.id === id);
}

function edgeKey(desde, hasta, directedMode = inputSentido.value !== 'no') {
  if (directedMode) return `${desde}>${hasta}`;
  return [desde, hasta].sort((a, b) => a - b).join('-');
}

function layoutCircular() {
  const total = nodos.length;
  if (!total) return;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = Math.min(canvas.width, canvas.height) * 0.34;
  nodos.forEach((n, i) => {
    const angle = (-Math.PI / 2) + i * ((Math.PI * 2) / total);
    n.x = cx + radius * Math.cos(angle);
    n.y = cy + radius * Math.sin(angle);
  });
}

function inicializarNodos(cantidad = 28) {
  nodos = [];
  for (let i = 1; i <= cantidad; i++) {
    nodos.push({ id: i, x: 0, y: 0 });
  }
  layoutCircular();
}

function resetearGrafo() {
  // Inicializamos usando los datos del JSON de ejemplo
  nodos = grafoEjemplo.nodos.map(n => ({ ...n }));
  enlaces = grafoEjemplo.enlaces.map(e => ({ ...e }));

  // Centrar el grafo dinámicamente en el canvas
  if (nodos.length > 0) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    
    nodos.forEach(n => {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    });

    const graphCenterX = (minX + maxX) / 2;
    const graphCenterY = (minY + maxY) / 2;

    const canvasCenterX = canvas.width / 2;
    const canvasCenterY = canvas.height / 2;

    const offsetX = canvasCenterX - graphCenterX;
    const offsetY = canvasCenterY - graphCenterY;

    nodos.forEach(n => {
      n.x += offsetX;
      n.y += offsetY;
    });
  }

  routePath = [];
  selectedNodeId = null;
  actualizarResumen();
  actualizarMetricas();
  algorithmLabel.textContent = 'Ejemplo cargado';
  recorridoDiv.textContent = 'La ruta aparecerá aquí.';
  msg('Se cargó y centró el grafo de ejemplo.', 'ok');
  dibujar();
}

function limpiarRecorrido() {
  routePath = [];
  cancelAnimation();
  actualizarMetricas();
  algorithmLabel.textContent = 'Sin algoritmo ejecutado';
  recorridoDiv.textContent = 'La ruta aparecerá aquí.';
  msg('Se limpió la ruta actual.', 'ok');
  dibujar();
}

function agregarNodo() {
  const nextId = nodos.length ? Math.max(...nodos.map(n => n.id)) + 1 : 1;
  const angle = (nextId * 0.73) % (Math.PI * 2);
  nodos.push({
    id: nextId,
    x: canvas.width / 2 + Math.cos(angle) * 120,
    y: canvas.height / 2 + Math.sin(angle) * 120
  });
  actualizarResumen();
  msg(`Nodo ${nextId} agregado.`, 'ok');
  dibujar();
}

function guardarGrafo() {
  const payload = JSON.stringify({ nodos, enlaces }, null, 2);
  localStorage.setItem(STORAGE_KEY, payload);
  msg('Grafo guardado en el navegador.', 'ok');
}

function cargarGrafo() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    msg('No hay un grafo guardado todavía.', 'warn');
    return;
  }
  try {
    const data = JSON.parse(raw);
    aplicarGrafoImportado(data);
    msg('Se cargó el último grafo guardado.', 'ok');
  } catch (error) {
    msg('El grafo guardado está dañado.', 'error');
  }
}

function exportarGrafo() {
  const contenido = JSON.stringify({ nodos, enlaces }, null, 2);
  const blob = new Blob([contenido], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'grafo-busquedas.json';
  a.click();
  URL.revokeObjectURL(url);
  msg('Grafo exportado a JSON.', 'ok');
}

function importarGrafo() {
  inputArchivo.value = '';
  inputArchivo.click();
}

function normalizarGrafoImportado(data) {
  return {
    nodos: (data.nodos || []).map(n => ({
      id: Number(n.id),
      x: Number(n.x),
      y: Number(n.y)
    })),
    enlaces: (data.enlaces || []).map(e => ({
      desde: Number(e.desde),
      hasta: Number(e.hasta)
    }))
  };
}

function validarGrafo(data) {
  if (!data || !Array.isArray(data.nodos) || !Array.isArray(data.enlaces)) {
    throw new Error('Formato inválido');
  }
  const ids = new Set();
  data.nodos.forEach(n => {
    if (!Number.isFinite(n.id) || !Number.isFinite(n.x) || !Number.isFinite(n.y)) {
      throw new Error('Nodo inválido');
    }
    if (ids.has(n.id)) throw new Error('IDs duplicados');
    ids.add(n.id);
  });
  data.enlaces.forEach(e => {
    if (!Number.isFinite(e.desde) || !Number.isFinite(e.hasta)) {
      throw new Error('Arista inválida');
    }
    if (!ids.has(e.desde) || !ids.has(e.hasta)) {
      throw new Error('Arista apunta a un nodo inexistente');
    }
  });
}

function aplicarGrafoImportado(data) {
  const normalizado = normalizarGrafoImportado(data);
  validarGrafo(normalizado);
  nodos = normalizado.nodos.map(n => ({ ...n }));
  enlaces = normalizado.enlaces.map(e => ({ ...e }));
  routePath = [];
  selectedNodeId = null;
  actualizarResumen();
  actualizarMetricas();
  algorithmLabel.textContent = 'Grafo importado';
  recorridoDiv.textContent = 'La ruta aparecerá aquí.';
  dibujar();
}

inputArchivo.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      aplicarGrafoImportado(data);
      inputSentido.value = 'no';
      dibujar();
      msg(`Archivo ${file.name} importado correctamente en modo No dirigido.`, 'ok');
    } catch (error) {
      console.error(error);
      msg('No se pudo importar el archivo JSON.', 'error');
    }
  };
  reader.readAsText(file);
});

function obtenerPosicionCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function encontrarNodoEn(x, y) {
  for (let i = nodos.length - 1; i >= 0; i--) {
    const n = nodos[i];
    const distance = Math.hypot(n.x - x, n.y - y);
    if (distance <= CLICK_DISTANCE) return n;
  }
  return null;
}

function distanciaPuntoASegmento(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const abLen2 = abx * abx + aby * aby;
  if (abLen2 === 0) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * abx + (py - ay) * aby) / abLen2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

function encontrarAristaEn(x, y) {
  for (let i = enlaces.length - 1; i >= 0; i--) {
    const edge = enlaces[i];
    const desde = nodeById(edge.desde);
    const hasta = nodeById(edge.hasta);
    if (!desde || !hasta) continue;
    const d = distanciaPuntoASegmento(x, y, desde.x, desde.y, hasta.x, hasta.y);
    if (d <= EDGE_DELETE_TOLERANCE) return { edge, index: i };
  }
  return null;
}

function clamped(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function conectarNodos(a, b) {
  if (a === b) {
    msg('No puedes conectar un nodo consigo mismo.', 'warn');
    return;
  }
  const sentido = inputSentido.value;
  let desde = a;
  let hasta = b;
  if (sentido === 'horario' || sentido === 'antihorario') {
    const na = nodeById(a);
    const nb = nodeById(b);
    if (!na || !nb) return;
    const angleA = Math.atan2(na.y - canvas.height / 2, na.x - canvas.width / 2);
    const angleB = Math.atan2(nb.y - canvas.height / 2, nb.x - canvas.width / 2);
    let diff = angleB - angleA;
    while (diff <= -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    const esHorario = diff < 0;
    if ((sentido === 'horario' && !esHorario) || (sentido === 'antihorario' && esHorario)) {
      desde = b;
      hasta = a;
    }
  }
  const directed = sentido !== 'no';
  const exists = enlaces.some(e => edgeKey(e.desde, e.hasta, directed) === edgeKey(desde, hasta, directed));
  if (exists) {
    msg('Esa arista ya existe.', 'warn');
    return;
  }
  enlaces.push({ desde, hasta });
  msg(`Arista ${desde}${directed ? ' → ' : ' ↔ '} ${hasta} creada.`, 'ok');
  dibujar();
}

function eliminarArista(index) {
  const [edge] = enlaces.splice(index, 1);
  if (!edge) return;
  msg(`Arista eliminada: ${edge.desde} → ${edge.hasta}.`, 'ok');
  dibujar();
}

canvas.addEventListener('mousedown', (event) => {
  const modo = inputModoEdicion.value;
  const { x, y } = obtenerPosicionCanvas(event);
  const node = encontrarNodoEn(x, y);

  if (modo === 'mover' && node) {
    draggingNodeId = node.id;
    dragOffset.x = x - node.x;
    dragOffset.y = y - node.y;
    canvas.style.cursor = 'grabbing';
    return;
  }

  if (modo === 'conectar' && node) {
    if (selectedNodeId === null) {
      selectedNodeId = node.id;
      msg(`Nodo ${node.id} seleccionado. Elige otro para conectar.`, 'info');
    } else {
      conectarNodos(selectedNodeId, node.id);
      selectedNodeId = null;
    }
    dibujar();
  }
});

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = obtenerPosicionCanvas(event);
  if (draggingNodeId !== null) {
    const node = nodeById(draggingNodeId);
    if (!node) return;
    node.x = clamped(x - dragOffset.x, NODE_RADIUS + 8, canvas.width - NODE_RADIUS - 8);
    node.y = clamped(y - dragOffset.y, NODE_RADIUS + 8, canvas.height - NODE_RADIUS - 8);
    dibujar();
    return;
  }

  const modo = inputModoEdicion.value;
  const node = encontrarNodoEn(x, y);
  if (modo === 'mover') canvas.style.cursor = node ? 'grab' : 'default';
  else if (modo === 'conectar') canvas.style.cursor = node ? 'pointer' : 'crosshair';
  else canvas.style.cursor = encontrarAristaEn(x, y) ? 'not-allowed' : 'default';
});

canvas.addEventListener('mouseup', () => {
  draggingNodeId = null;
  if (inputModoEdicion.value === 'mover') canvas.style.cursor = 'grab';
});
canvas.addEventListener('mouseleave', () => {
  draggingNodeId = null;
  if (inputModoEdicion.value === 'mover') canvas.style.cursor = 'grab';
});

canvas.addEventListener('dblclick', (event) => {
  if (inputModoEdicion.value !== 'eliminar') return;
  const { x, y } = obtenerPosicionCanvas(event);
  const found = encontrarAristaEn(x, y);
  if (!found) {
    msg('No se detectó ninguna arista en ese punto.', 'warn');
    return;
  }
  eliminarArista(found.index);
});

function construirGrafo() {
  const modo = inputSentido.value;
  const grafo = {};
  nodos.forEach(n => grafo[n.id] = []);

  enlaces.forEach(e => {
    if (modo === 'no') {
      grafo[e.desde].push(e.hasta);
      grafo[e.hasta].push(e.desde);
    } else {
      grafo[e.desde].push(e.hasta);
    }
  });

  for (const id of Object.keys(grafo)) {
    const actual = nodeById(Number(id));
    grafo[id].sort((a, b) => {
      const na = nodeById(a);
      const nb = nodeById(b);
      const angleA = Math.atan2(na.y - actual.y, na.x - actual.x);
      const angleB = Math.atan2(nb.y - actual.y, nb.x - actual.x);
      if (modo === 'horario') return angleB - angleA;
      if (modo === 'antihorario') return angleA - angleB;
      return a - b;
    });
  }

  return grafo;
}

function heuristica(nodo, meta) {
  const n1 = nodeById(nodo);
  const n2 = nodeById(meta);
  if (!n1 || !n2) return Infinity;
  return Math.hypot(n1.x - n2.x, n1.y - n2.y);
}

function reconstructPath(cameFrom, end) {
  const path = [end];
  let current = end;
  while (cameFrom.has(current)) {
    current = cameFrom.get(current);
    path.push(current);
  }
  return path.reverse();
}

function bfs(inicio, fin, grafo) {
  const queue = [inicio];
  const visited = new Set([inicio]);
  const cameFrom = new Map();
  const visitedOrder = [];

  while (queue.length) {
    const node = queue.shift();
    visitedOrder.push(node);
    if (node === fin) return { path: reconstructPath(cameFrom, fin), visitedOrder };
    for (const neighbor of grafo[node] || []) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      cameFrom.set(neighbor, node);
      queue.push(neighbor);
    }
  }
  return { path: null, visitedOrder };
}

function dfs(inicio, fin, grafo) {
  const stack = [inicio];
  const visited = new Set();
  const cameFrom = new Map();
  const visitedOrder = [];

  while (stack.length) {
    const node = stack.pop();
    if (visited.has(node)) continue;
    visited.add(node);
    visitedOrder.push(node);
    if (node === fin) return { path: reconstructPath(cameFrom, fin), visitedOrder };
    const neighbors = [...(grafo[node] || [])].reverse();
    for (const neighbor of neighbors) {
      if (visited.has(neighbor)) continue;
      if (!cameFrom.has(neighbor)) cameFrom.set(neighbor, node);
      stack.push(neighbor);
    }
  }
  return { path: null, visitedOrder };
}

function escaladaSimple(inicio, fin, grafo) {
  let current = inicio;
  const path = [current];
  const visitedOrder = [current];
  const visited = new Set([current]);

  while (current !== fin) {
    const currentH = heuristica(current, fin);
    const neighbors = (grafo[current] || []).filter(n => !visited.has(n));
    let next = null;
    for (const neighbor of neighbors) {
      const h = heuristica(neighbor, fin);
      if (h < currentH) {
        next = neighbor;
        break;
      }
    }
    if (next === null) return { path: null, visitedOrder };
    current = next;
    visited.add(current);
    visitedOrder.push(current);
    path.push(current);
  }
  return { path, visitedOrder };
}

function escaladaMaximaPendiente(inicio, fin, grafo) {
  let current = inicio;
  const path = [current];
  const visitedOrder = [current];
  const visited = new Set([current]);

  while (current !== fin) {
    const currentH = heuristica(current, fin);
    const neighbors = (grafo[current] || []).filter(n => !visited.has(n));
    if (!neighbors.length) return { path: null, visitedOrder };

    let bestNeighbor = null;
    let bestValue = currentH;

    for (const neighbor of neighbors) {
      const h = heuristica(neighbor, fin);
      if (h < bestValue) {
        bestValue = h;
        bestNeighbor = neighbor;
      }
    }

    if (bestNeighbor === null) return { path: null, visitedOrder };
    current = bestNeighbor;
    visited.add(current);
    visitedOrder.push(current);
    path.push(current);
  }
  return { path, visitedOrder };
}

function primeroMejor(inicio, fin, grafo) {
  const frontier = [{ node: inicio, priority: heuristica(inicio, fin) }];
  const visited = new Set();
  const cameFrom = new Map();
  const visitedOrder = [];

  while (frontier.length) {
    frontier.sort((a, b) => a.priority - b.priority);
    const current = frontier.shift().node;
    if (visited.has(current)) continue;

    visited.add(current);
    visitedOrder.push(current);

    if (current === fin) return { path: reconstructPath(cameFrom, fin), visitedOrder };

    for (const neighbor of grafo[current] || []) {
      if (visited.has(neighbor)) continue;
      if (!cameFrom.has(neighbor)) cameFrom.set(neighbor, current);
      frontier.push({ node: neighbor, priority: heuristica(neighbor, fin) });
    }
  }

  return { path: null, visitedOrder };
}

function existeRutaEntre(inicio, fin, modo = inputSentido.value) {
  const grafo = construirGrafoTemporal(modo);
  const queue = [inicio];
  const visited = new Set([inicio]);

  while (queue.length) {
    const node = queue.shift();
    if (node === fin) return true;
    for (const neighbor of grafo[node] || []) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      queue.push(neighbor);
    }
  }
  return false;
}

function construirGrafoTemporal(modo) {
  const anterior = inputSentido.value;
  inputSentido.value = modo;
  const grafo = construirGrafo();
  inputSentido.value = anterior;
  return grafo;
}

function validarNodosEntrada(inicio, fin) {
  const ids = new Set(nodos.map(n => n.id));
  if (!ids.has(inicio) || !ids.has(fin)) {
    msg('Inicio o meta no existen en el grafo actual.', 'error');
    return false;
  }
  return true;
}

function ejecutarBusqueda(tipo) {
  const inicio = Number(inputInicio.value);
  const fin = Number(inputFinal.value);
  if (!validarNodosEntrada(inicio, fin)) return;

  const grafo = construirGrafo();
  let resultado;

  switch (tipo) {
    case 'ancho': resultado = bfs(inicio, fin, grafo); break;
    case 'profundidad': resultado = dfs(inicio, fin, grafo); break;
    case 'escalada': resultado = escaladaSimple(inicio, fin, grafo); break;
    case 'maxpendiente': resultado = escaladaMaximaPendiente(inicio, fin, grafo); break;
    case 'primero': resultado = primeroMejor(inicio, fin, grafo); break;
    default:
      msg('Algoritmo no reconocido.', 'error');
      return;
  }

  routePath = resultado.path || [];
  algorithmLabel.textContent = algorithmNames[tipo];
  actualizarMetricas(resultado);
  actualizarRutaTexto(resultado);

  if (resultado.path) {
    msg(`Ruta calculada con ${algorithmNames[tipo]}.`, 'ok');
    animarRuta(resultado.path);
  } else {
    const modoActual = inputSentido.value;
    const hayRutaNoDirigido = modoActual !== 'no' && existeRutaEntre(inicio, fin, 'no');
    if (hayRutaNoDirigido) {
      msg(`No apareció ruta en modo ${inputSentido.options[inputSentido.selectedIndex].text}. En No dirigido sí existe camino.`, 'warn');
      recorridoDiv.textContent = `No se encontró ruta en modo ${inputSentido.options[inputSentido.selectedIndex].text}. Prueba cambiar a No dirigido.`;
    } else {
      msg(`No se encontró ruta con ${algorithmNames[tipo]}.`, 'warn');
    }
    dibujar();
  }
}

function cancelAnimation() {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }
}

function animarRuta(path) {
  cancelAnimation();
  let visible = 1;
  let lastTimestamp = 0;

  function step(timestamp) {
    if (!lastTimestamp || timestamp - lastTimestamp > 280) {
      lastTimestamp = timestamp;
      dibujar(path.slice(0, visible));
      visible += 1;
    }
    if (visible <= path.length) {
      animationFrame = requestAnimationFrame(step);
    } else {
      dibujar(path);
      animationFrame = null;
    }
  }

  animationFrame = requestAnimationFrame(step);
}

function dibujar(pathHighlight = routePath) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const highlightedEdges = new Set();
  if (Array.isArray(pathHighlight) && pathHighlight.length > 1) {
    for (let i = 0; i < pathHighlight.length - 1; i++) {
      const from = pathHighlight[i];
      const to = pathHighlight[i + 1];
      highlightedEdges.add(edgeKey(from, to, inputSentido.value !== 'no'));
      highlightedEdges.add(edgeKey(from, to, false));
    }
  }

  for (const edge of enlaces) {
    const from = nodeById(edge.desde);
    const to = nodeById(edge.hasta);
    if (!from || !to) continue;

    const keyDirected = edgeKey(edge.desde, edge.hasta, inputSentido.value !== 'no');
    const keyUndirected = edgeKey(edge.desde, edge.hasta, false);
    const isRoute = highlightedEdges.has(keyDirected) || highlightedEdges.has(keyUndirected);

    ctx.save();
    ctx.strokeStyle = isRoute ? '#22c55e' : 'rgba(125, 154, 195, 0.55)';
    ctx.lineWidth = isRoute ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    if (inputSentido.value !== 'no') {
      drawArrowHead(from, to, isRoute ? '#22c55e' : 'rgba(125, 154, 195, 0.75)');
    }
    ctx.restore();
  }

  for (const node of nodos) {
    const inRoute = pathHighlight.includes(node.id);
    const selected = node.id === selectedNodeId;

    ctx.save();
    const gradient = ctx.createRadialGradient(node.x - 6, node.y - 7, 2, node.x, node.y, 26);
    if (selected) {
      gradient.addColorStop(0, '#fbbf24');
      gradient.addColorStop(1, '#f59e0b');
    } else if (inRoute) {
      gradient.addColorStop(0, '#34d399');
      gradient.addColorStop(1, '#16a34a');
    } else {
      gradient.addColorStop(0, '#67e8f9');
      gradient.addColorStop(1, '#2563eb');
    }
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? 'rgba(255, 226, 138, 0.95)' : 'rgba(255,255,255,0.75)';
    ctx.stroke();

    ctx.fillStyle = '#f8fbff';
    ctx.font = '600 14px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(node.id), node.x, node.y);
    ctx.restore();
  }
}

function drawArrowHead(from, to, color) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const headLength = 14;
  const tx = to.x - Math.cos(angle) * (NODE_RADIUS + 2);
  const ty = to.y - Math.sin(angle) * (NODE_RADIUS + 2);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - headLength * Math.cos(angle - Math.PI / 7), ty - headLength * Math.sin(angle - Math.PI / 7));
  ctx.lineTo(tx - headLength * Math.cos(angle + Math.PI / 7), ty - headLength * Math.sin(angle + Math.PI / 7));
  ctx.closePath();
  ctx.fill();
}

document.querySelectorAll('[data-alg]').forEach(btn => {
  btn.addEventListener('click', () => ejecutarBusqueda(btn.dataset.alg));
});

document.getElementById('btnAgregar').addEventListener('click', agregarNodo);
document.getElementById('btnReset').addEventListener('click', resetearGrafo);
document.getElementById('btnLimpiar').addEventListener('click', limpiarRecorrido);
document.getElementById('btnGuardar').addEventListener('click', guardarGrafo);
document.getElementById('btnCargar').addEventListener('click', cargarGrafo);
document.getElementById('btnExportar').addEventListener('click', exportarGrafo);
document.getElementById('btnImportar').addEventListener('click', importarGrafo);
document.getElementById('btnAjustar').addEventListener('click', () => {
  layoutCircular();
  dibujar();
  msg('Nodos reacomodados automáticamente.', 'ok');
});

inputSentido.addEventListener('change', () => {
  dibujar();
  msg(`Modo de grafo cambiado a: ${inputSentido.options[inputSentido.selectedIndex].text}.`, 'info');
});

inputModoEdicion.addEventListener('change', () => {
  selectedNodeId = null;
  dibujar();
  msg(`Modo de edición: ${inputModoEdicion.options[inputModoEdicion.selectedIndex].text}.`, 'info');
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    selectedNodeId = null;
    draggingNodeId = null;
    dibujar();
    msg('Selección cancelada.', 'info');
  }
});

resetearGrafo();