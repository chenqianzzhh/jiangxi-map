const state = {
  mode: 'county',
  search: '',
  selectedId: 'xingguo',
  activeCityId: 'ganzhou',
  hoveredId: null,
  data: null,
  error: '',
  mapGeo: null
};

const cityOrder = ['ganzhou', 'jian', 'pingxiang', 'fuzhou', 'yichun', 'shangrao'];

const cityMeta = {
  ganzhou: { name: '赣州市', accent: 'var(--ember)', fill: '#f7e3b4' },
  jian: { name: '吉安市', accent: 'var(--cyan)', fill: '#f5d9c7' },
  pingxiang: { name: '萍乡市', accent: 'var(--gold)', fill: '#dddbf9' },
  fuzhou: { name: '抚州市', accent: 'var(--green)', fill: '#d8eef7' },
  yichun: { name: '宜春市', accent: 'var(--gold)', fill: '#d9f0df' },
  shangrao: { name: '上饶市', accent: 'var(--purple)', fill: '#fae8cc' }
};

const countyMap = {
  xingguo: { names: ['兴国县'], adcodes: [360732], city: 'ganzhou' },
  ganxian: { names: ['赣县区', '赣县'], adcodes: [360704], city: 'ganzhou' },
  yudu: { names: ['于都县'], adcodes: [360731], city: 'ganzhou' },
  ruijin: { names: ['瑞金市'], adcodes: [360781], city: 'ganzhou' },
  ningdu: { names: ['宁都县'], adcodes: [360730], city: 'ganzhou' },
  xinfeng: { names: ['信丰县'], adcodes: [360722], city: 'ganzhou' },
  chongyi: { names: ['崇义县'], adcodes: [360725], city: 'ganzhou' },
  jinggangshan: { names: ['井冈山市'], adcodes: [360881], city: 'jian' },
  yongxin: { names: ['永新县'], adcodes: [360830], city: 'jian' },
  jianxian: { names: ['吉安县'], adcodes: [360821], city: 'jian' },
  jishui: { names: ['吉水县'], adcodes: [360822], city: 'jian' },
  wanan: { names: ['万安县'], adcodes: [360828], city: 'jian' },
  lianhua: { names: ['莲花县'], adcodes: [360321], city: 'pingxiang' },
  lean: { names: ['乐安县'], adcodes: [361025], city: 'fuzhou' },
  wanzai: { names: ['万载县'], adcodes: [360922], city: 'yichun' },
  yiyang: { names: ['弋阳县'], adcodes: [361126], city: 'shangrao' }
};

const dom = {
  searchInput: document.getElementById('searchInput'),
  countyLayer: document.getElementById('countyLayer'),
  cityList: document.getElementById('cityList'),
  cityPills: document.getElementById('cityPills'),
  hover: document.getElementById('hover'),
  hoverEyebrow: document.getElementById('hoverEyebrow'),
  hoverTitle: document.getElementById('hoverTitle'),
  hoverText: document.getElementById('hoverText'),
  hoverTags: document.getElementById('hoverTags'),
  panelEyebrow: document.getElementById('panelEyebrow'),
  panelTitle: document.getElementById('panelTitle'),
  panelDesc: document.getElementById('panelDesc'),
  panelList: document.getElementById('panelList'),
  metricPeople: document.getElementById('metricPeople'),
  metricCounties: document.getElementById('metricCounties'),
  metricCities: document.getElementById('metricCities'),
  statCounties: document.getElementById('statCounties'),
  statPeople: document.getElementById('statPeople'),
  statCities: document.getElementById('statCities'),
  countyMode: document.getElementById('countyMode'),
  cityMode: document.getElementById('cityMode'),
  resetBtn: document.getElementById('resetBtn'),
  map: document.getElementById('map')
};

function text(value) {
  return String(value || '').trim();
}

function normalize(value) {
  return text(value).replace(/\s+/g, '').replace(/[，。；、]/g, '');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function records() {
  return state.data?.records || [];
}

function tagList(record) {
  if (!record) return [];
  if (Array.isArray(record.tags)) return record.tags.filter(Boolean);
  return text(record.tags).split(/[|,，、]/).map((item) => item.trim()).filter(Boolean);
}

function recordHaystack(record) {
  return [
    record.name,
    record.rank,
    record.hometown,
    record.currentCounty,
    record.city,
    record.countyKey,
    record.mapLabel,
    record.mainIdentity,
    record.startPoint,
    record.keyword,
    record.shortStory,
    record.longStory,
    ...(tagList(record))
  ].map(normalize).join(' ');
}

function cityIdByName(cityName) {
  const hit = Object.entries(cityMeta).find(([, meta]) => normalize(meta.name) === normalize(cityName));
  return hit ? hit[0] : 'ganzhou';
}

function countyRecords(def) {
  const meta = countyMap[def.id] || { names: [def.name], adcodes: [] };
  const names = meta.names || [def.name];
  const adcodes = meta.adcodes || [];
  const q = normalize(state.search);
  let matched = records().filter((record) => {
    const values = [record.countyKey, record.mapLabel, record.currentCounty, record.hometown].map(normalize);
    const adcodeMatch = adcodes.includes(Number(record.adcode || record.countyAdcode || record.geoAdcode));
    return adcodeMatch || names.some((name) => values.some((item) => item && (item === normalize(name) || item.includes(normalize(name)) || normalize(name).includes(item))));
  });

  if (state.mode === 'city') {
    matched = matched.filter((record) => normalize(record.city) === normalize(cityMeta[def.city].name));
  }

  if (q) {
    matched = matched.filter((record) => recordHaystack(record).includes(q));
  }

  return matched;
}

function cityRecords(cityId) {
  const q = normalize(state.search);
  return records().filter((record) => normalize(record.city) === normalize(cityMeta[cityId].name) && (!q || recordHaystack(record).includes(q)));
}

function visibleDefs() {
  const defs = Object.entries(countyMap).map(([id, names]) => ({
    id,
    name: names.names[0],
    city: names.city || guessCityFromCounty(names.names[0])
  }));
  const q = normalize(state.search);
  if (!q) return defs;
  return defs.filter((def) => countyRecords(def).length > 0);
}

function guessCityFromCounty(name) {
  const rec = records().find((item) => {
    const values = [item.countyKey, item.mapLabel, item.currentCounty, item.hometown].map(normalize);
    return values.some((itemValue) => itemValue && itemValue.includes(normalize(name))) || normalize(item.city || '').includes(normalize(name));
  });
  return rec ? cityIdByName(rec.city) : 'ganzhou';
}

function selectedDef() {
  return visibleDefs().find((def) => def.id === state.selectedId) || visibleDefs()[0] || { id: 'xingguo', name: '兴国县', city: 'ganzhou' };
}

function selectedRecords(def) {
  return countyRecords(def);
}

function currentViewRecords() {
  if (state.mode === 'city') return uniqByName(cityRecords(state.activeCityId));
  return uniqByName(visibleDefs().flatMap((def) => countyRecords(def)));
}

function uniqByName(list) {
  const seen = new Set();
  return list.filter((record) => {
    const key = normalize(record?.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

function computeBounds(features) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const visit = (coord) => {
    const x = coord[0];
    const y = coord[1];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  const walk = (node) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === 'number') {
      visit(node);
      return;
    }
    node.forEach(walk);
  };
  features.forEach((feature) => walk(feature.geometry?.coordinates));
  return { minX, minY, maxX, maxY };
}

function projectFactory(bounds) {
  const width = 960;
  const height = 1080;
  const pad = 24;
  const scale = Math.min((width - pad * 2) / (bounds.maxX - bounds.minX), (height - pad * 2) / (bounds.maxY - bounds.minY));
  return ([x, y]) => [
    (x - bounds.minX) * scale + pad,
    (bounds.maxY - y) * scale + pad
  ];
}

function formatPath(geometry, project) {
  if (!geometry) return '';
  const ringToPath = (ring) => ring.map((point, index) => {
    const [x, y] = project(point);
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(' ') + ' Z';
  if (geometry.type === 'Polygon') return geometry.coordinates.map(ringToPath).join(' ');
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.map((poly) => poly.map(ringToPath).join(' ')).join(' ');
  return '';
}

function centroidFromGeometry(geometry, project) {
  const points = [];
  const walk = (node) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === 'number') {
      points.push(node);
      return;
    }
    node.forEach(walk);
  };
  walk(geometry?.coordinates);
  if (!points.length) return null;
  const sum = points.reduce((acc, point) => {
    acc.x += point[0];
    acc.y += point[1];
    return acc;
  }, { x: 0, y: 0 });
  return project([sum.x / points.length, sum.y / points.length]);
}

function countyLabelPosition(feature, project) {
  const centroid = feature.properties?.centroid || feature.properties?.center;
  if (Array.isArray(centroid)) return project(centroid);
  return centroidFromGeometry(feature.geometry, project);
}

function featureMapFromGeo() {
  const map = new Map();
  for (const feature of state.mapGeo?.features || []) {
    const name = feature.properties?.name;
    const adcode = feature.properties?.adcode;
    if (name) map.set(normalize(name), feature);
    if (adcode != null) map.set(String(adcode), feature);
  }
  return map;
}

function countyFeatureByDef(def, featureMap) {
  const meta = countyMap[def.id] || { names: [def.name], adcodes: [] };
  for (const code of (meta.adcodes || [])) {
    const hit = featureMap.get(String(code));
    if (hit) return hit;
  }
  for (const name of (meta.names || [def.name])) {
    const hit = featureMap.get(normalize(name));
    if (hit) return hit;
  }
  return null;
}

function defForFeature(feature) {
  const adcode = Number(feature.properties?.adcode);
  return visibleDefs().find((def) => {
    const meta = countyMap[def.id] || {};
    return (meta.adcodes || []).includes(adcode);
  }) || null;
}

function renderMap() {
  const features = state.mapGeo?.features || [];
  const bounds = computeBounds(features);
  const project = projectFactory(bounds);
  const q = normalize(state.search);

  const paths = [];
  const labels = [];

  features.forEach((feature) => {
    const def = defForFeature(feature);
    const recs = def ? countyRecords(def) : [];
    const selected = def && def.id === state.selectedId ? 'is-selected' : '';
    const dim = def && state.mode === 'city' && def.city !== state.activeCityId ? 'is-dim' : '';
    const muted = q && (!def || !recs.length) ? 'is-muted' : '';
    const base = def ? 'is-linked' : 'is-base';
    const fill = def ? cityMeta[def.city]?.fill || '#f2e2b8' : '#203042';
    const d = formatPath(feature.geometry, project);
    const labelPos = countyLabelPosition(feature, project);
    const dataAttrs = def ? `data-id="${def.id}" data-city="${def.city}"` : '';
    const accent = def ? cityMeta[def.city].accent : 'rgba(255,255,255,.18)';
    paths.push(`<path class="county ${base} ${selected} ${dim} ${muted}" d="${d}" ${dataAttrs} style="--glow:${accent};--fill:${fill}" aria-label="${escapeHtml(feature.properties?.name || '')}，${recs.length}条人物数据"></path>`);
    if (def && labelPos) {
      labels.push(`<g class="county-label ${selected} ${dim} ${muted}" data-id="${def.id}" data-city="${def.city}" role="button" tabindex="0" aria-label="${escapeHtml(def.name)}，${recs.length}条人物数据"><circle cx="${labelPos[0].toFixed(2)}" cy="${labelPos[1].toFixed(2)}" r="5.5" fill="#9edcff" opacity="0.88"></circle><text x="${labelPos[0].toFixed(2)}" y="${(labelPos[1] + 4).toFixed(2)}" text-anchor="middle">${escapeHtml(def.name)}</text></g>`);
    }
  });

  dom.countyLayer.innerHTML = `<svg class="map-svg" viewBox="0 0 960 1080" role="img" aria-label="江西省县级真实底图"><defs><filter id="glow"><feGaussianBlur stdDeviation="4" result="blur"></feGaussianBlur><feMerge><feMergeNode in="blur"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter></defs><g class="map-boundary">${paths.join('')}</g><g class="map-labels">${labels.join('')}</g></svg>`;

  dom.countyLayer.querySelectorAll('path.county.is-linked, .county-label').forEach((targetEl) => {
    const id = targetEl.dataset.id;
    const defs = visibleDefs();
    const def = defs.find((item) => item.id === id);
    if (!def) return;
    targetEl.addEventListener('pointerenter', (event) => showHover(def, event));
    targetEl.addEventListener('pointermove', (event) => showHover(def, event));
    targetEl.addEventListener('pointerleave', hideHover);
    targetEl.addEventListener('click', () => {
      state.selectedId = id;
      state.activeCityId = def.city;
      state.mode = 'county';
      render();
    });
    targetEl.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      state.selectedId = id;
      state.activeCityId = def.city;
      state.mode = 'county';
      render();
    });
  });

  const defs = visibleDefs();
  dom.statCounties.textContent = String(defs.filter((def) => countyRecords(def).length > 0).length);
  dom.statPeople.textContent = String(currentViewRecords().length);
  dom.statCities.textContent = String(uniq(records().map((record) => record.city)).length);
}

function showHover(def, event) {
  const recs = selectedRecords(def);
  const rec = recs[0];
  if (!rec) return hideHover();
  const rect = dom.map.getBoundingClientRect();
  const x = Math.min((event.clientX - rect.left) + 18, rect.width - 340);
  const y = Math.min((event.clientY - rect.top) + 18, rect.height - 220);
  dom.hover.style.left = x + 'px';
  dom.hover.style.top = y + 'px';
  dom.hover.classList.add('show');
  dom.hoverEyebrow.textContent = cityMeta[def.city].name + ' / 县域预览';
  dom.hoverTitle.textContent = rec.name + ' · ' + rec.rank;
  dom.hoverText.textContent = rec.shortStory;
  dom.hoverTags.innerHTML = tagList(rec).slice(0, 4).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
  state.hoveredId = def.id;
}

function hideHover() {
  dom.hover.classList.remove('show');
  state.hoveredId = null;
}

function renderCityPills() {
  dom.cityPills.innerHTML = cityOrder.map((cityId) => {
    const count = cityRecords(cityId).length;
    const active = cityId === state.activeCityId ? 'aria-pressed="true"' : 'aria-pressed="false"';
    return `<button type="button" class="chip" data-city="${cityId}" ${active} style="--glow:${cityMeta[cityId].accent}">${cityMeta[cityId].name} · ${count}人</button>`;
  }).join('');

  dom.cityPills.querySelectorAll('.chip').forEach((button) => {
    button.addEventListener('click', () => {
      state.mode = 'city';
      state.activeCityId = button.dataset.city;
      const first = visibleDefs().find((def) => def.city === state.activeCityId);
      if (first) state.selectedId = first.id;
      render();
    });
  });
}

function renderCityList() {
  dom.cityList.innerHTML = cityOrder.map((cityId) => {
    const count = cityRecords(cityId).length;
    const active = cityId === state.activeCityId ? 'aria-pressed="true"' : 'aria-pressed="false"';
    return `<button type="button" class="chip" data-city="${cityId}" ${active}>${cityMeta[cityId].name} · ${count}人</button>`;
  }).join('');

  dom.cityList.querySelectorAll('.chip').forEach((button) => {
    button.addEventListener('click', () => {
      state.mode = 'city';
      state.activeCityId = button.dataset.city;
      const first = visibleDefs().find((def) => def.city === state.activeCityId);
      if (first) state.selectedId = first.id;
      render();
    });
  });
}

function renderPanel() {
  const def = selectedDef();
  const recs = selectedRecords(def);
  const primary = recs[0];
  const q = normalize(state.search);
  const cityId = state.mode === 'city' ? state.activeCityId : def.city;
  const cityLabel = cityMeta[cityId].name;
  const cityViewRecs = cityRecords(cityId);
  const countyCount = state.mode === 'city' ? uniq(visibleDefs().filter((item) => item.city === cityId).map((item) => item.id)).length : 1;

  dom.panelEyebrow.textContent = state.mode === 'city' ? '地市聚合 / 预留下钻' : '县域焦点';
  dom.panelTitle.textContent = state.mode === 'city' ? cityLabel + ' 数据聚合' : (primary ? primary.name : '江西红色将军分布地图');
  dom.panelDesc.textContent = state.mode === 'city' ? '当前是地市聚合模式。第一版先把同一地市的人物集中展示，后续可以继续拆出地市下钻页。' : (primary ? primary.longStory : '先看整体，再点县域。右侧面板会同步展示人物、军衔和主要事迹。');

  dom.metricPeople.textContent = String(state.mode === 'city' ? cityViewRecs.length : recs.length);
  dom.metricCounties.textContent = String(countyCount);
  dom.metricCities.textContent = String(uniq(records().map((record) => record.city)).length);

  if (state.mode === 'city') {
    const grouped = visibleDefs().filter((item) => item.city === cityId).map((item) => ({ def: item, recs: countyRecords(item) })).filter((item) => item.recs.length > 0);
    dom.panelList.innerHTML = `<div class="card"><div class="card-top"><div style="display:flex;gap:12px;align-items:flex-start;"><div class="avatar">${cityLabel.slice(0, 1)}</div><div><h4>${cityLabel}</h4><div class="meta">地市聚合视图 · ${cityViewRecs.length} 人</div></div></div><div class="rank">预留下钻</div></div><p style="margin-top:10px">当前地市下的人物会按县域继续聚合展示。点击某个县域后，页面会回到县级视图并锁定该县详情。</p></div>${grouped.length ? grouped.map((item) => `<div class="card"><div class="card-top"><div style="display:flex;gap:12px;align-items:flex-start;"><div class="avatar">${item.def.name.slice(0, 1)}</div><div><h4>${item.def.name}</h4><div class="meta">${cityLabel} · ${item.recs.length} 人</div></div></div><div class="rank">${item.recs[0].rank}</div></div><div class="person-list">${item.recs.map((record) => `<div class="person"><strong>${escapeHtml(record.name)}</strong><span>${escapeHtml(record.shortStory)}</span></div>`).join('')}</div></div>`).join('') : `<div class="empty">当前地市暂时没有匹配到人物数据，可能是县域口径还在整理中，或者搜索条件太严格。可以切回县级视图继续看。</div>`}`;
    return;
  }

  if (!recs.length) {
    dom.panelList.innerHTML = q ? `<div class="empty">没有找到匹配“${escapeHtml(state.search)}”的数据。可以换一个姓名、县名、军衔或关键词再试。</div>` : `<div class="empty">这个县域暂时没有直接命中的人物数据，说明县级口径还在继续整理中。你可以先看地市聚合，或者后续把这个县的别名补进数据表。</div>`;
    return;
  }

  const statusLabel = primary.status === '已完成' ? '已整理' : '待核验';
  const statusClass = primary.status === '已完成' ? 'is-good' : 'is-warn';
  const infoItems = [
    ['籍贯', primary.hometown || '待补充'],
    ['现属县市', primary.currentCounty || '待补充'],
    ['主要身份', primary.mainIdentity || '待补充'],
    ['革命起点', primary.startPoint || '待补充'],
    ['关键词', primary.keyword || '待补充'],
    ['资料状态', primary.status || '待补充']
  ];
  const countyPersons = recs.slice(0, 4);

  dom.panelList.innerHTML = `<div class="card"><div class="card-top"><div style="display:flex;gap:12px;align-items:flex-start;"><div class="avatar">${primary.name.slice(0, 1)}</div><div><h4>${escapeHtml(primary.name)}</h4><div class="meta">${escapeHtml(def.name)} · ${escapeHtml(cityLabel)}</div></div></div><div class="rank">${escapeHtml(primary.rank)}</div></div><div class="status-row"><span class="status-chip ${statusClass}">${statusLabel}</span><span class="status-chip">${escapeHtml(cityLabel)}</span><span class="status-chip">${escapeHtml(def.name)}</span></div><p style="margin-top:12px">${escapeHtml(primary.shortStory)}</p><div class="tag-row" style="margin-top:12px">${tagList(primary).slice(0, 4).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div></div><div class="card"><div class="eyebrow">基础信息</div><div class="info-grid">${infoItems.map(([label, value]) => `<div class="info-item"><strong>${label}</strong><span>${escapeHtml(value)}</span></div>`).join('')}</div>${primary.source ? `<div class="note-box">资料来源：${escapeHtml(primary.source)}</div>` : ''}</div><div class="card"><div class="eyebrow">县域内人物</div><div class="person-list">${countyPersons.map((record) => `<div class="person"><strong>${escapeHtml(record.name)} · ${escapeHtml(record.rank)}</strong><span>${escapeHtml(record.shortStory)}</span></div>`).join('')}</div>${recs.length > countyPersons.length ? `<div class="note-box">还有 ${recs.length - countyPersons.length} 位同县人物未展开显示，你可以继续搜索姓名或切换到地市聚合查看完整名单。</div>` : ''}</div><div class="card"><div class="eyebrow">详细说明</div><p style="margin-top:8px">${escapeHtml(primary.longStory || '待补充')}</p>${primary.conflictNote ? `<div class="note-box">冲突备注：${escapeHtml(primary.conflictNote)}</div>` : ''}${primary.status && primary.status !== '已完成' ? `<div class="note-box">当前条目状态为“${escapeHtml(primary.status)}”，建议在正式入库前继续核对史料来源与县级归属。</div>` : ''}</div>`;
}

function syncModeButtons() {
  dom.countyMode.setAttribute('aria-pressed', String(state.mode === 'county'));
  dom.cityMode.setAttribute('aria-pressed', String(state.mode === 'city'));
}

function render() {
  if (!state.data || !state.mapGeo) return;
  renderMap();
  renderCityPills();
  renderCityList();
  renderPanel();
  syncModeButtons();
}

function showLoading(message) {
  dom.panelList.innerHTML = `<div class="loading">${message}</div>`;
}

function parseGeoJson(text) {
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}

async function loadData() {
  showLoading('正在加载数据表，请稍候。');
  if (window.__JX_MAP_DATA__) {
    state.data = window.__JX_MAP_DATA__;
  } else {
    const response = await fetch('../江西将军地图数据表第一版.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('数据请求失败：' + response.status + ' ' + response.statusText);
    const text = await response.text();
    state.data = JSON.parse(text.slice(text.indexOf('{')));
  }

  const geoResponse = await fetch('./江西省_县级真实底图.geojson', { cache: 'no-store' });
  if (!geoResponse.ok) throw new Error('GeoJSON 请求失败：' + geoResponse.status + ' ' + geoResponse.statusText);
  state.mapGeo = parseGeoJson(await geoResponse.text());
  render();
}

dom.searchInput.addEventListener('input', () => {
  state.search = dom.searchInput.value;
  const matched = visibleDefs().find((def) => countyRecords(def).length > 0);
  if (matched) {
    state.selectedId = matched.id;
    state.activeCityId = matched.city;
  }
  render();
});

dom.countyMode.addEventListener('click', () => {
  state.mode = 'county';
  render();
});

dom.cityMode.addEventListener('click', () => {
  state.mode = 'city';
  render();
});

dom.resetBtn.addEventListener('click', () => {
  state.mode = 'county';
  state.search = '';
  state.selectedId = 'xingguo';
  state.activeCityId = 'ganzhou';
  dom.searchInput.value = '';
  render();
});

dom.map.addEventListener('pointerleave', hideHover);

loadData().catch((error) => {
  state.error = error.message || String(error);
  dom.panelList.innerHTML = `<div class="error">数据加载失败：${escapeHtml(state.error)}<br/>请确认 GeoJSON 文件与人物数据均已正确放在正式页面目录中。</div>`;
});

