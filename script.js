'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_WIDTH = 900;
const SVG_HEIGHT = 540;

const TOPOLOGIES = {
  mesh: {
    name: 'Mesh Network',
    nodes: [
      { id: 'R1', label: 'R1', type: 'router', x: 140, y: 145 },
      { id: 'R2', label: 'R2', type: 'router', x: 365, y: 95 },
      { id: 'R3', label: 'R3', type: 'router', x: 620, y: 145 },
      { id: 'R4', label: 'R4', type: 'router', x: 755, y: 335 },
      { id: 'R5', label: 'R5', type: 'router', x: 490, y: 420 },
      { id: 'H1', label: 'Host A', type: 'host', x: 145, y: 390 },
      { id: 'H2', label: 'Host B', type: 'host', x: 360, y: 285 },
    ],
    edges: [
      ['R1', 'R2', 4], ['R2', 'R3', 3], ['R3', 'R4', 5], ['R4', 'R5', 4],
      ['R5', 'R1', 8], ['R1', 'H1', 2], ['R2', 'H2', 3], ['H2', 'R5', 2],
      ['R1', 'H2', 6], ['R2', 'R5', 6], ['R3', 'R5', 3], ['H2', 'R3', 5],
    ],
  },
  hybrid: {
    name: 'Ring / Star Hybrid',
    nodes: [
      { id: 'R1', label: 'R1', type: 'router', x: 450, y: 95 },
      { id: 'R2', label: 'R2', type: 'router', x: 675, y: 205 },
      { id: 'R3', label: 'R3', type: 'router', x: 630, y: 405 },
      { id: 'R4', label: 'R4', type: 'router', x: 270, y: 405 },
      { id: 'R5', label: 'R5', type: 'router', x: 225, y: 205 },
      { id: 'S1', label: 'Switch 1', type: 'router', x: 450, y: 280 },
      { id: 'H1', label: 'Host A', type: 'host', x: 450, y: 460 },
      { id: 'H2', label: 'Host B', type: 'host', x: 80, y: 300 },
      { id: 'H3', label: 'Host C', type: 'host', x: 820, y: 300 },
    ],
    edges: [
      ['R1', 'R2', 4], ['R2', 'R3', 4], ['R3', 'R4', 4], ['R4', 'R5', 4], ['R5', 'R1', 4],
      ['R1', 'S1', 2], ['R2', 'S1', 3], ['R3', 'S1', 2], ['R4', 'S1', 3], ['R5', 'S1', 2],
      ['S1', 'H1', 1], ['R5', 'H2', 2], ['R2', 'H3', 2],
    ],
  },
  campus: {
    name: 'Campus LAN',
    nodes: [
      { id: 'CORE', label: 'Core', type: 'router', x: 450, y: 245 },
      { id: 'LIB', label: 'Library', type: 'router', x: 205, y: 115 },
      { id: 'SCI', label: 'Science', type: 'router', x: 690, y: 115 },
      { id: 'ADM', label: 'Admin', type: 'router', x: 205, y: 390 },
      { id: 'LAB', label: 'Labs', type: 'router', x: 690, y: 390 },
      { id: 'GW', label: 'Gateway', type: 'router', x: 450, y: 70 },
      { id: 'H1', label: 'Lib PC', type: 'host', x: 80, y: 210 },
      { id: 'H2', label: 'Lab PC', type: 'host', x: 820, y: 210 },
      { id: 'H3', label: 'Office', type: 'host', x: 450, y: 465 },
    ],
    edges: [
      ['CORE', 'LIB', 3], ['CORE', 'SCI', 3], ['CORE', 'ADM', 4], ['CORE', 'LAB', 4],
      ['CORE', 'GW', 2], ['GW', 'LIB', 5], ['GW', 'SCI', 5], ['LIB', 'ADM', 3],
      ['SCI', 'LAB', 3], ['LIB', 'H1', 1], ['LAB', 'H2', 1], ['ADM', 'H3', 2],
      ['ADM', 'LAB', 7], ['LIB', 'SCI', 8],
    ],
  },
};

const state = {
  topologyKey: 'mesh',
  nodes: [],
  edges: [],
  source: 'H1',
  destination: 'R4',
  mode: 'inspect',
  selectedNodeId: null,
  selectedEdgeId: null,
  addLinkFirstNode: null,
  addLinkCost: 3,
  speed: 1,
  packets: [],
  delivered: 0,
  blocked: 0,
  packetSequence: 0,
  animationFrame: null,
  lastFrameTime: 0,
  logEntries: 0,
  route: null,
};

const elements = {};
const $ = (id) => document.getElementById(id);

function cacheElements() {
  [
    'topologyPreset', 'resetButton', 'networkDot', 'networkStateText', 'activeNodeMetric', 'linkMetric',
    'deliveredMetric', 'transitMetric', 'networkSvg', 'edgeLayer', 'routeLayer', 'packetLayer', 'nodeLayer',
    'fitButton', 'mapHint', 'mapStatus', 'sourceSelect', 'destinationSelect', 'routeStatus', 'routePath',
    'routeCost', 'routeHops', 'sendButton', 'burstCount', 'burstMinus', 'burstPlus', 'burstButton',
    'speedRange', 'speedValue', 'packetActivityText', 'packetProgressBar', 'inspectorContent',
    'hopCount', 'routingTableBody', 'activityLog', 'clearLogButton', 'guideToggle', 'guideDetails', 'toastRegion',
  ].forEach((id) => { elements[id] = $(id); });
}

function cloneTopology(key) {
  const preset = TOPOLOGIES[key];
  return {
    nodes: preset.nodes.map((node) => ({ ...node, active: true })),
    edges: preset.edges.map(([a, b, weight], index) => ({ id: `${a}__${b}__${index}`, a, b, weight: Number(weight), active: true })),
  };
}

function loadTopology(key, shouldLog = true) {
  const preset = TOPOLOGIES[key] ? key : 'mesh';
  stopAllPackets(false);
  state.topologyKey = preset;
  const copy = cloneTopology(preset);
  state.nodes = copy.nodes;
  state.edges = copy.edges;
  state.selectedNodeId = null;
  state.selectedEdgeId = null;
  state.addLinkFirstNode = null;
  state.delivered = 0;
  state.blocked = 0;
  state.source = state.nodes.find((node) => node.type === 'host')?.id || state.nodes[0].id;
  state.destination = state.nodes[state.nodes.length - 1]?.id || state.nodes[1].id;
  elements.topologyPreset.value = preset;
  setMode('inspect');
  renderAll();
  if (shouldLog) addLog(`${TOPOLOGIES[preset].name} loaded`, 'Preset restored with all links and nodes online.', 'green');
}

function getNode(id) {
  return state.nodes.find((node) => node.id === id) || null;
}

function getEdge(a, b) {
  return state.edges.find((edge) => (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a)) || null;
}

function edgeIsUsable(edge) {
  const a = getNode(edge.a);
  const b = getNode(edge.b);
  return edge.active && a?.active && b?.active;
}

function getNeighbors(nodeId) {
  return state.edges.filter((edge) => edgeIsUsable(edge) && (edge.a === nodeId || edge.b === nodeId))
    .map((edge) => ({ nodeId: edge.a === nodeId ? edge.b : edge.a, edge }));
}

function dijkstra(startId, endId) {
  const start = getNode(startId);
  const end = getNode(endId);
  if (!start || !end || !start.active || !end.active) return null;
  if (startId === endId) return { nodes: [startId], edges: [], cost: 0 };

  const distances = new Map(state.nodes.map((node) => [node.id, Infinity]));
  const previous = new Map();
  const unvisited = new Set(state.nodes.filter((node) => node.active).map((node) => node.id));
  distances.set(startId, 0);

  while (unvisited.size) {
    let current = null;
    let bestDistance = Infinity;
    for (const id of unvisited) {
      const distance = distances.get(id);
      if (distance < bestDistance) {
        bestDistance = distance;
        current = id;
      }
    }
    if (current === null || bestDistance === Infinity) break;
    if (current === endId) break;
    unvisited.delete(current);

    for (const neighbor of getNeighbors(current)) {
      if (!unvisited.has(neighbor.nodeId)) continue;
      const candidate = bestDistance + neighbor.edge.weight;
      if (candidate < distances.get(neighbor.nodeId)) {
        distances.set(neighbor.nodeId, candidate);
        previous.set(neighbor.nodeId, { from: current, edge: neighbor.edge });
      }
    }
  }

  if (!Number.isFinite(distances.get(endId))) return null;
  const pathNodes = [endId];
  const pathEdges = [];
  let cursor = endId;
  while (cursor !== startId) {
    const step = previous.get(cursor);
    if (!step) return null;
    pathEdges.unshift(step.edge);
    cursor = step.from;
    pathNodes.unshift(cursor);
  }
  return { nodes: pathNodes, edges: pathEdges, cost: distances.get(endId) };
}

function renderAll() {
  renderNodeSelects();
  state.route = dijkstra(state.source, state.destination);
  renderMetrics();
  renderGraph();
  renderRouteSummary();
  renderRoutingTable();
  renderInspector();
  renderPacketStats();
}

function renderNodeSelects() {
  const currentSource = state.source;
  const currentDestination = state.destination;
  const options = state.nodes.map((node) => {
    const status = node.active ? '' : ' · DOWN';
    return `<option value="${escapeAttribute(node.id)}">${escapeHtml(node.label)}${status}</option>`;
  }).join('');
  elements.sourceSelect.innerHTML = options;
  elements.destinationSelect.innerHTML = options;
  elements.sourceSelect.value = currentSource;
  elements.destinationSelect.value = currentDestination;
}

function renderMetrics() {
  const activeCount = state.nodes.filter((node) => node.active).length;
  elements.activeNodeMetric.innerHTML = `${activeCount} <small>/ ${state.nodes.length}</small>`;
  elements.linkMetric.textContent = state.edges.length;
  elements.deliveredMetric.textContent = state.delivered;
  elements.transitMetric.textContent = state.packets.length;
  const allOnline = activeCount === state.nodes.length && state.edges.every((edge) => edge.active);
  elements.networkDot.classList.toggle('warning', !allOnline);
  elements.networkStateText.textContent = allOnline ? 'NETWORK ONLINE' : 'NETWORK DEGRADED';
  elements.mapStatus.textContent = `${activeCount} of ${state.nodes.length} nodes online · ${state.edges.filter(edgeIsUsable).length} usable links`;
}

function svgElement(tag, attributes = {}, textContent = '') {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
  if (textContent) element.textContent = textContent;
  return element;
}

function renderGraph() {
  elements.edgeLayer.replaceChildren();
  elements.routeLayer.replaceChildren();
  elements.nodeLayer.replaceChildren();
  elements.packetLayer.replaceChildren();
  const routeEdgeIds = new Set((state.route?.edges || []).map((edge) => edge.id));

  state.edges.forEach((edge) => {
    const a = getNode(edge.a);
    const b = getNode(edge.b);
    if (!a || !b) return;
    const midpoint = getEdgeMidpoint(a, b);
    const group = svgElement('g', {
      class: `edge-group${routeEdgeIds.has(edge.id) ? ' route-edge' : ''}${!edgeIsUsable(edge) ? ' down-edge' : ''}${state.selectedEdgeId === edge.id ? ' selected' : ''}`,
      'data-edge-id': edge.id,
      tabindex: '0',
      role: 'button',
      'aria-label': `Link ${a.label} to ${b.label}, cost ${edge.weight}`,
    });
    group.appendChild(svgElement('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'edge-hit' }));
    group.appendChild(svgElement('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'edge-line' }));
    group.appendChild(svgElement('rect', { x: midpoint.x - 17, y: midpoint.y - 10, width: 34, height: 20, rx: 6, class: 'edge-weight-bg' }));
    group.appendChild(svgElement('text', { x: midpoint.x, y: midpoint.y + .5, class: 'edge-weight' }, `${edge.weight} ms`));
    group.addEventListener('click', (event) => {
      event.stopPropagation();
      handleEdgeClick(edge.id);
    });
    group.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleEdgeClick(edge.id);
      }
    });
    elements.edgeLayer.appendChild(group);
  });

  state.nodes.forEach((node) => {
    const group = svgElement('g', {
      class: `node-group ${node.type}${node.active ? '' : ' down'}${state.selectedNodeId === node.id ? ' selected-node' : ''}`,
      'data-node-id': node.id,
      tabindex: '0',
      role: 'button',
      'aria-label': `${node.label}, ${node.active ? 'online' : 'offline'}. Click to toggle status.`,
    });
    group.appendChild(svgElement('circle', { cx: node.x, cy: node.y, r: 24, class: 'node-ring' }));
    if (node.type === 'router') {
      group.appendChild(svgElement('rect', { x: node.x - 9, y: node.y - 9, width: 18, height: 18, rx: 4, class: 'node-core' }));
      group.appendChild(svgElement('path', { d: `M ${node.x - 5} ${node.y - 3} h 10 M ${node.x - 5} ${node.y + 1} h 10 M ${node.x - 5} ${node.y + 5} h 10`, stroke: '#c4f0f1', 'stroke-width': 1.2, 'stroke-linecap': 'round' }));
    } else {
      group.appendChild(svgElement('circle', { cx: node.x, cy: node.y, r: 9, class: 'node-core' }));
      group.appendChild(svgElement('circle', { cx: node.x, cy: node.y, r: 3, fill: '#d8d0ff' }));
    }
    group.appendChild(svgElement('circle', { cx: node.x + 17, cy: node.y - 17, r: 4, class: 'node-state-dot' }));
    group.appendChild(svgElement('text', { x: node.x, y: node.y + 42, class: 'node-label' }, node.label));
    group.appendChild(svgElement('text', { x: node.x, y: node.y + 54, class: 'node-type-label' }, node.active ? node.type.toUpperCase() : 'OFFLINE'));
    group.addEventListener('click', (event) => {
      event.stopPropagation();
      handleNodeClick(node.id);
    });
    group.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleNodeClick(node.id);
      }
    });
    elements.nodeLayer.appendChild(group);
  });

  state.packets.forEach((packet) => {
    const position = getPacketPosition(packet);
    if (!position) return;
    elements.packetLayer.appendChild(svgElement('circle', {
      cx: position.x, cy: position.y, r: 5.1, class: 'packet-dot',
    }));
  });
  elements.networkSvg.classList.toggle('add-link-cursor', state.mode === 'add');
}

function getEdgeMidpoint(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const offset = Math.min(14, length * .12);
  const normalX = -dy / length;
  const normalY = dx / length;
  const side = (String(a.id).length + String(b.id).length) % 2 === 0 ? 1 : -1;
  return { x: (a.x + b.x) / 2 + normalX * offset * side, y: (a.y + b.y) / 2 + normalY * offset * side };
}

function getPacketPosition(packet) {
  const from = getNode(packet.from);
  const to = getNode(packet.to);
  if (!from || !to) return null;
  return {
    x: from.x + (to.x - from.x) * packet.progress,
    y: from.y + (to.y - from.y) * packet.progress,
  };
}

function renderRouteSummary() {
  const route = state.route;
  if (!route) {
    elements.routeStatus.textContent = 'NO ROUTE';
    elements.routeStatus.classList.add('no-route');
    elements.routePath.innerHTML = '<span class="path-empty">No available path between these nodes</span>';
    elements.routeCost.textContent = '—';
    elements.routeHops.textContent = '—';
    return;
  }
  elements.routeStatus.textContent = 'ROUTE FOUND';
  elements.routeStatus.classList.remove('no-route');
  elements.routePath.innerHTML = route.nodes.map((nodeId, index) => {
    const node = getNode(nodeId);
    const chip = `<span class="path-node">${escapeHtml(node?.label || nodeId)}</span>`;
    return index < route.nodes.length - 1 ? `${chip}<span class="path-arrow">→</span>` : chip;
  }).join('');
  elements.routeCost.innerHTML = `${route.cost} <small>ms</small>`;
  elements.routeHops.textContent = route.edges.length;
}

function renderRoutingTable() {
  const route = state.route;
  if (!route) {
    elements.hopCount.textContent = 'NO ROUTE';
    elements.routingTableBody.innerHTML = '<tr class="empty-row"><td colspan="5">No route is available. Restore a node or link to reconnect the network.</td></tr>';
    return;
  }
  elements.hopCount.textContent = `${route.edges.length} HOP${route.edges.length === 1 ? '' : 'S'}`;
  if (!route.edges.length) {
    elements.routingTableBody.innerHTML = `<tr><td><span class="hop-badge">SRC</span></td><td class="node-cell">${escapeHtml(getNode(route.nodes[0])?.label || route.nodes[0])}</td><td>—</td><td>0 ms</td><td><span class="table-status">DESTINATION</span></td></tr>`;
    return;
  }
  elements.routingTableBody.innerHTML = route.nodes.map((nodeId, index) => {
    const node = getNode(nodeId);
    const nextId = route.nodes[index + 1];
    const next = nextId ? getNode(nextId) : null;
    const edge = route.edges[index];
    const isLast = index === route.nodes.length - 1;
    const hopLabel = index === 0 ? 'SRC' : String(index);
    return `<tr>
      <td><span class="hop-badge">${hopLabel}</span></td>
      <td class="node-cell">${escapeHtml(node?.label || nodeId)}</td>
      <td>${next ? escapeHtml(next.label) : '—'}</td>
      <td>${edge ? `${edge.weight} ms` : '—'}</td>
      <td><span class="table-status">${isLast ? 'DESTINATION' : 'FORWARD'}</span></td>
    </tr>`;
  }).join('');
}

function renderInspector() {
  if (state.mode === 'add') {
    const firstNode = getNode(state.addLinkFirstNode);
    elements.inspectorContent.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-title"><div><strong>New network link</strong><span class="inspector-subtitle">ADD LINK MODE</span></div><span class="status-pill">READY</span></div>
        <div class="inspector-input-row"><label for="addLinkCostInput">NEW LINK COST</label><input id="addLinkCostInput" type="number" min="1" max="999" step="1" value="${state.addLinkCost}" /><span class="inspector-help">ms</span></div>
        <p class="inspector-help">${firstNode ? `First endpoint: <strong>${escapeHtml(firstNode.label)}</strong>. Choose a second node on the map.` : 'Choose two nodes on the map to connect them.'} Costs must be whole numbers from 1 to 999.</p>
      </div>`;
    $('addLinkCostInput').addEventListener('change', (event) => {
      const value = Number(event.target.value);
      if (!Number.isInteger(value) || value < 1 || value > 999) {
        event.target.value = state.addLinkCost;
        showToast('Enter a whole-number link cost from 1 to 999.', 'error');
        return;
      }
      state.addLinkCost = value;
    });
    return;
  }
  const selectedNode = getNode(state.selectedNodeId);
  const selectedEdge = state.edges.find((edge) => edge.id === state.selectedEdgeId);
  if (selectedNode) {
    const degree = getNeighbors(selectedNode.id).length;
    elements.inspectorContent.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-title"><div><strong>${escapeHtml(selectedNode.label)}</strong><span class="inspector-subtitle">${selectedNode.type.toUpperCase()} · ${escapeHtml(selectedNode.id)}</span></div><span class="status-pill ${selectedNode.active ? '' : 'down'}">${selectedNode.active ? 'ONLINE' : 'OFFLINE'}</span></div>
        <div class="inspector-fields"><div class="inspector-field"><span>CONNECTED LINKS</span><strong>${degree}</strong></div><div class="inspector-field"><span>NODE STATUS</span><strong>${selectedNode.active ? 'ACTIVE' : 'DOWN'}</strong></div></div>
        <div class="inspector-actions"><button class="small-action ${selectedNode.active ? 'danger' : ''}" id="toggleSelectedNode" type="button">${selectedNode.active ? 'Take offline' : 'Bring online'}</button><button class="small-action" id="setAsSource" type="button">Set as source</button><button class="small-action" id="setAsDestination" type="button">Set as destination</button></div>
        <p class="inspector-help">Clicking this node on the map also toggles its status.</p>
      </div>`;
    $('toggleSelectedNode').addEventListener('click', () => toggleNode(selectedNode.id));
    $('setAsSource').addEventListener('click', () => setRouteEndpoint('source', selectedNode.id));
    $('setAsDestination').addEventListener('click', () => setRouteEndpoint('destination', selectedNode.id));
    return;
  }
  if (selectedEdge) {
    const a = getNode(selectedEdge.a);
    const b = getNode(selectedEdge.b);
    elements.inspectorContent.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-title"><div><strong>${escapeHtml(a?.label || selectedEdge.a)} ↔ ${escapeHtml(b?.label || selectedEdge.b)}</strong><span class="inspector-subtitle">NETWORK LINK · ${selectedEdge.active ? 'AVAILABLE' : 'DISABLED'}</span></div><span class="status-pill ${selectedEdge.active ? '' : 'down'}">${selectedEdge.active ? 'ACTIVE' : 'DISABLED'}</span></div>
        <div class="inspector-input-row"><label for="linkCostInput">COST / LATENCY</label><input id="linkCostInput" type="number" min="1" max="999" step="1" value="${selectedEdge.weight}" /><span class="inspector-help">ms</span><button class="small-action" id="applyLinkCost" type="button">Apply</button></div>
        <div class="inspector-actions"><button class="small-action" id="toggleSelectedLink" type="button">${selectedEdge.active ? 'Disable link' : 'Enable link'}</button><button class="small-action danger" id="deleteSelectedLink" type="button">Remove link</button></div>
        <p class="inspector-help">Lower weights are preferred by shortest-path routing.</p>
      </div>`;
    $('applyLinkCost').addEventListener('click', () => updateEdgeCost(selectedEdge.id, $('linkCostInput').value));
    $('toggleSelectedLink').addEventListener('click', () => toggleEdge(selectedEdge.id));
    $('deleteSelectedLink').addEventListener('click', () => removeEdge(selectedEdge.id));
    return;
  }
  elements.inspectorContent.innerHTML = '<div class="empty-inspector"><span class="empty-icon">⌖</span><span>Choose a node or link on the map to edit its settings.</span></div>';
}

function renderPacketStats() {
  const active = state.packets.length;
  const total = state.delivered + state.blocked + active;
  const completedRatio = total === 0 ? 0 : (state.delivered / total) * 100;
  elements.packetActivityText.textContent = active ? `${active} in transit` : (state.delivered || state.blocked ? `${state.delivered} delivered · ${state.blocked} blocked` : 'Idle');
  elements.packetProgressBar.style.width = `${Math.max(0, Math.min(100, completedRatio))}%`;
  elements.sendButton.disabled = !state.route || state.source === state.destination;
  elements.burstButton.disabled = !state.route || state.source === state.destination;
}

function setMode(mode) {
  state.mode = mode;
  state.addLinkFirstNode = null;
  document.querySelectorAll('.mode-button').forEach((button) => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const hints = {
    inspect: 'Click a node to toggle it online or offline',
    add: 'Click two nodes to create a link between them',
    remove: 'Click a link to remove it from the topology',
  };
  elements.mapHint.textContent = hints[mode];
  renderGraph();
  renderInspector();
}

function handleNodeClick(nodeId) {
  if (state.mode === 'add') {
    if (!state.addLinkFirstNode) {
      state.addLinkFirstNode = nodeId;
      state.selectedNodeId = nodeId;
      state.selectedEdgeId = null;
      renderGraph();
      renderInspector();
      elements.mapHint.textContent = `Select a second node (first: ${getNode(nodeId)?.label})`;
      return;
    }
    if (state.addLinkFirstNode === nodeId) {
      showToast('Choose a different second node.', 'error');
      return;
    }
    const firstNodeId = state.addLinkFirstNode;
    state.addLinkFirstNode = null;
    createEdge(firstNodeId, nodeId, state.addLinkCost);
    renderInspector();
    elements.mapHint.textContent = 'Click two nodes to create a link between them';
    return;
  }
  if (state.mode === 'remove') {
    showToast('In Remove link mode, click a link instead of a node.', 'error');
    return;
  }
  toggleNode(nodeId);
}

function handleEdgeClick(edgeId) {
  if (state.mode === 'remove') {
    removeEdge(edgeId);
    return;
  }
  if (state.mode === 'add') {
    showToast('Choose two nodes to add a link.', 'error');
    return;
  }
  state.selectedEdgeId = edgeId;
  state.selectedNodeId = null;
  renderGraph();
  renderInspector();
}

function toggleNode(nodeId) {
  const node = getNode(nodeId);
  if (!node) return;
  node.active = !node.active;
  state.selectedNodeId = nodeId;
  state.selectedEdgeId = null;
  const description = node.active ? `${node.label} is back online.` : `${node.label} is offline. Routes are being recalculated.`;
  addLog(node.active ? 'Node restored' : 'Node taken offline', description, node.active ? 'green' : 'orange');
  updatePacketsForNetworkChange();
  renderAll();
  showToast(description, node.active ? 'success' : '');
}

function toggleEdge(edgeId) {
  const edge = state.edges.find((item) => item.id === edgeId);
  if (!edge) return;
  edge.active = !edge.active;
  state.selectedEdgeId = edgeId;
  state.selectedNodeId = null;
  addLog(edge.active ? 'Link enabled' : 'Link disabled', `${getNode(edge.a)?.label} ↔ ${getNode(edge.b)?.label} is ${edge.active ? 'available' : 'unavailable'}.`, edge.active ? 'green' : 'orange');
  updatePacketsForNetworkChange();
  renderAll();
}

function updateEdgeCost(edgeId, rawValue) {
  const edge = state.edges.find((item) => item.id === edgeId);
  const weight = Number(rawValue);
  if (!edge || !Number.isInteger(weight) || weight < 1 || weight > 999) {
    showToast('Enter a whole-number link cost from 1 to 999.', 'error');
    return;
  }
  const previous = edge.weight;
  edge.weight = weight;
  addLog('Link cost updated', `${getNode(edge.a)?.label} ↔ ${getNode(edge.b)?.label}: ${previous} ms → ${weight} ms.`, 'cyan');
  updatePacketsForNetworkChange();
  renderAll();
  showToast('Link cost updated. The shortest path has been recalculated.', 'success');
}

function createEdge(a, b, weight) {
  if (!getNode(a) || !getNode(b)) return;
  const existing = getEdge(a, b);
  if (existing) {
    state.selectedEdgeId = existing.id;
    state.selectedNodeId = null;
    renderAll();
    showToast('A link already connects these nodes. Select it to edit its cost.', 'error');
    return;
  }
  const safeWeight = Math.max(1, Math.min(999, Math.round(Number(weight) || 1)));
  const id = `${a}__${b}__${Date.now()}`;
  state.edges.push({ id, a, b, weight: safeWeight, active: true });
  state.selectedEdgeId = id;
  state.selectedNodeId = null;
  addLog('Link added', `${getNode(a)?.label} ↔ ${getNode(b)?.label} created with a cost of ${safeWeight} ms.`, 'green');
  updatePacketsForNetworkChange();
  renderAll();
  showToast('New network link added.', 'success');
}

function removeEdge(edgeId) {
  const index = state.edges.findIndex((edge) => edge.id === edgeId);
  if (index < 0) return;
  const [removed] = state.edges.splice(index, 1);
  state.selectedEdgeId = null;
  addLog('Link removed', `${getNode(removed.a)?.label} ↔ ${getNode(removed.b)?.label} removed from the topology.`, 'orange');
  updatePacketsForNetworkChange();
  renderAll();
  if (state.mode === 'remove') elements.mapHint.textContent = 'Click a link to remove it from the topology';
  showToast('Link removed. The route has been recalculated.', 'success');
}

function setRouteEndpoint(which, nodeId) {
  if (which === 'source') state.source = nodeId;
  else state.destination = nodeId;
  state.selectedNodeId = nodeId;
  state.selectedEdgeId = null;
  renderAll();
  addLog('Route endpoint changed', `${which === 'source' ? 'Source' : 'Destination'} set to ${getNode(nodeId)?.label}.`, 'cyan');
  showToast(`${which === 'source' ? 'Source' : 'Destination'} set to ${getNode(nodeId)?.label}.`, 'success');
}

function sendPackets(count) {
  const route = dijkstra(state.source, state.destination);
  if (!route) {
    showToast('No route is available. Restore a node or link first.', 'error');
    return;
  }
  if (state.source === state.destination) {
    showToast('Choose different source and destination nodes.', 'error');
    return;
  }
  const availableSlots = Math.max(0, 30 - state.packets.length);
  const amount = Math.min(count, availableSlots);
  if (!amount) {
    showToast('The simulator is already tracking 30 packets. Wait for some to finish.', 'error');
    return;
  }
  for (let i = 0; i < amount; i += 1) {
    const packet = {
      id: ++state.packetSequence,
      node: state.source,
      destination: state.destination,
      from: state.source,
      to: state.source,
      progress: 0,
      duration: 1,
      hops: 0,
      route: [],
    };
    if (planPacket(packet)) state.packets.push(packet);
    else state.blocked += 1;
  }
  addLog(amount === 1 ? 'Packet dispatched' : 'Packet burst dispatched', `${amount} packet${amount === 1 ? '' : 's'} sent from ${getNode(state.source)?.label} to ${getNode(state.destination)?.label}.`, 'green');
  renderPacketStats();
  renderGraph();
  if (!state.animationFrame) {
    state.lastFrameTime = 0;
    state.animationFrame = requestAnimationFrame(animationLoop);
  }
  if (amount < count) showToast(`Sent ${amount} of ${count}; the active packet limit is 30.`, '');
}

function planPacket(packet) {
  const route = dijkstra(packet.node, packet.destination);
  if (!route || route.nodes.length < 2) return false;
  packet.route = route.nodes;
  packet.from = route.nodes[0];
  packet.to = route.nodes[1];
  packet.progress = 0;
  packet.hops = packet.hops || 0;
  packet.duration = getSegmentDuration(getEdge(packet.from, packet.to));
  return true;
}

function getSegmentDuration(edge) {
  const weight = edge?.weight || 1;
  return Math.max(160, Math.min(2600, weight * 360 / state.speed));
}

function updatePacketsForNetworkChange() {
  state.packets = state.packets.filter((packet) => {
    const currentEdge = getEdge(packet.from, packet.to);
    const from = getNode(packet.from);
    const to = getNode(packet.to);
    if (packet.progress > 0 && currentEdge && edgeIsUsable(currentEdge) && from?.active && to?.active) {
      packet.replanAfterHop = true;
      return true;
    }
    if (packet.progress === 0) {
      const possible = planPacket(packet);
      if (!possible) {
        state.blocked += 1;
        addLog('Packet blocked', `Packet #${packet.id} has no available route to ${getNode(packet.destination)?.label || packet.destination}.`, 'red');
      }
      return possible;
    }
    packet.node = packet.from;
    const possible = planPacket(packet);
    if (!possible) {
      state.blocked += 1;
      addLog('Packet blocked', `Packet #${packet.id} could not reroute after a network change.`, 'red');
    }
    return possible;
  });
  renderPacketStats();
}

function animationLoop(timestamp) {
  if (!state.lastFrameTime) state.lastFrameTime = timestamp;
  const delta = Math.min(80, timestamp - state.lastFrameTime);
  state.lastFrameTime = timestamp;
  let changed = false;

  state.packets = state.packets.filter((packet) => {
    const edge = getEdge(packet.from, packet.to);
    if (!edge || !edgeIsUsable(edge)) {
      packet.node = packet.from;
      if (!planPacket(packet)) {
        state.blocked += 1;
        addLog('Packet blocked', `Packet #${packet.id} stopped because no route remains.`, 'red');
        changed = true;
        return false;
      }
      changed = true;
      return true;
    }

    packet.progress += delta / packet.duration;
    if (packet.progress >= 1) {
      packet.progress = 1;
      packet.node = packet.to;
      packet.hops += 1;
      changed = true;
      if (packet.node === packet.destination) {
        state.delivered += 1;
        addLog('Packet delivered', `Packet #${packet.id} reached ${getNode(packet.destination)?.label} in ${packet.hops} hop${packet.hops === 1 ? '' : 's'}.`, 'green');
        return false;
      }
      if (!planPacket(packet)) {
        state.blocked += 1;
        addLog('Packet blocked', `Packet #${packet.id} cannot reach ${getNode(packet.destination)?.label || packet.destination}.`, 'red');
        return false;
      }
      packet.replanAfterHop = false;
    }
    return true;
  });

  renderMetrics();
  renderGraph();
  renderPacketStats();
  if (state.packets.length) {
    state.animationFrame = requestAnimationFrame(animationLoop);
  } else {
    state.animationFrame = null;
    state.lastFrameTime = 0;
    renderPacketStats();
  }
}

function stopAllPackets(countAsBlocked = false) {
  if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
  state.animationFrame = null;
  state.lastFrameTime = 0;
  if (countAsBlocked) state.blocked += state.packets.length;
  state.packets = [];
}

function addLog(title, description, tone = 'cyan') {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const markerClass = tone === 'green' ? 'marker-green' : tone === 'orange' ? 'marker-orange' : tone === 'red' ? 'marker-red' : '';
  const item = document.createElement('div');
  item.className = 'activity-item';
  const marker = document.createElement('span');
  marker.className = `activity-marker ${markerClass}`;
  const copy = document.createElement('div');
  const heading = document.createElement('strong');
  heading.textContent = title;
  const detail = document.createElement('small');
  detail.textContent = description;
  const timestamp = document.createElement('time');
  timestamp.textContent = time;
  copy.append(heading, detail);
  item.append(marker, copy, timestamp);
  elements.activityLog.prepend(item);
  state.logEntries += 1;
  while (elements.activityLog.children.length > 35) elements.activityLog.lastElementChild.remove();
}

function showToast(message, type = '') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  elements.toastRegion.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3000);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function bindEvents() {
  elements.topologyPreset.addEventListener('change', (event) => loadTopology(event.target.value));
  elements.resetButton.addEventListener('click', () => loadTopology(state.topologyKey));
  elements.fitButton.addEventListener('click', () => {
    elements.networkSvg.setAttribute('viewBox', `0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`);
    showToast('Map view reset.', 'success');
  });
  document.querySelectorAll('.mode-button').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  elements.sourceSelect.addEventListener('change', (event) => {
    state.source = event.target.value;
    state.route = dijkstra(state.source, state.destination);
    renderAll();
  });
  elements.destinationSelect.addEventListener('change', (event) => {
    state.destination = event.target.value;
    state.route = dijkstra(state.source, state.destination);
    renderAll();
  });
  elements.sendButton.addEventListener('click', () => sendPackets(1));
  elements.burstButton.addEventListener('click', () => sendPackets(getBurstCount()));
  elements.burstMinus.addEventListener('click', () => setBurstCount(getBurstCount() - 1));
  elements.burstPlus.addEventListener('click', () => setBurstCount(getBurstCount() + 1));
  elements.burstCount.addEventListener('change', () => setBurstCount(getBurstCount()));
  elements.speedRange.addEventListener('input', (event) => {
    state.speed = Number(event.target.value);
    elements.speedValue.textContent = `${state.speed.toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}×`;
    state.packets.forEach((packet) => {
      packet.duration = getSegmentDuration(getEdge(packet.from, packet.to));
    });
  });
  elements.clearLogButton.addEventListener('click', () => {
    elements.activityLog.replaceChildren();
    addLog('Activity log cleared', 'New network events will appear here.', 'cyan');
  });
  elements.guideToggle.addEventListener('click', () => {
    const expanded = elements.guideToggle.getAttribute('aria-expanded') === 'true';
    elements.guideToggle.setAttribute('aria-expanded', String(!expanded));
    elements.guideDetails.hidden = expanded;
    elements.guideToggle.innerHTML = expanded ? 'Show controls <span>⌄</span>' : 'Hide controls <span>⌃</span>';
  });
  elements.networkSvg.addEventListener('click', (event) => {
    if (event.target === elements.networkSvg || event.target.tagName.toLowerCase() === 'rect') {
      if (state.mode === 'add') state.addLinkFirstNode = null;
      state.selectedNodeId = null;
      state.selectedEdgeId = null;
      renderGraph();
      renderInspector();
    }
  });
}

function getBurstCount() {
  return Math.max(1, Math.min(20, Math.round(Number(elements.burstCount.value) || 1)));
}

function setBurstCount(value) {
  elements.burstCount.value = Math.max(1, Math.min(20, Math.round(value) || 1));
}

function boot() {
  cacheElements();
  bindEvents();
  loadTopology('mesh', false);
  addLog('Network initialized', 'Mesh topology is ready. Select a route and dispatch a packet.', 'green');
}

boot();
