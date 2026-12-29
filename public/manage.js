(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = window.catalogLabel;
  const {translate, withLanguage, onChange} = window.MutiaraI18n;
  const {api, ready} = window.MCC;
  const station = $('catalog-station');
  const search = $('catalog-search');
  const list = $('catalog-list');
  const status = $('catalog-status');
  const dialog = $('catalog-dialog');
  const form = $('catalog-form');
  const save = $('save-edit');
  const cancel = $('cancel-edit');
  const types = ['notices', 'pedestrian', 'businesses'];
  const copyKeys = {notices: 'addNotices', pedestrian: 'addPedestrian', businesses: 'addBusinesses'};
  let data, edit, busy = false;
  let kind = 'notices';

  // All editable content is inserted as text or a control value, never HTML.
  function element(tag, text, style) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (style) node.className = style;
    return node;
  }

  function stationOptions() {
    return data.stations.map(s => [s.id, window.MCC.stationLabel(s)]);
  }
  function options(select, values, selected) {
    select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
    if (values.some(([value]) => value === selected)) select.value = selected;
  }
  function publicLink(item) {
    const area = encodeURIComponent(item?.station || station.value);
    if (kind === 'notices') {
      const notice = item ? '&notice=' + encodeURIComponent(item.id) : '';
      return withLanguage('schedule.html?place=' + area + notice);
    }
    return withLanguage('access.html?area=' + area + (kind === 'businesses' ? '#business' : '#pedestrian'));
  }
  function nameOf(item) {
    return translate(item.title || item.name);
  }
  function renderList() {
    const query = search.value.trim().toLocaleLowerCase();
    const names = new Map(stationOptions());
    const rows = data[kind].filter(item => {
      if (station.value && item.station !== station.value) return false;
      if (!query) return true;
      return [names.get(item.station), ...Object.values(item).flat()]
        .some(value => [value, translate(value)].some(text => String(text).toLocaleLowerCase().includes(query)));
    });
    $('catalog-empty').hidden = rows.length !== 0;
    $('manage-heading').textContent = t(kind) + ' · ' + rows.length;
    $('public-view').href = publicLink();
    list.replaceChildren(...rows.map(item => {
      const row = element('li');
      const details = element('div');
      const info = [names.get(item.station), translate(item.road || item.place)];
      details.append(element('span', info.join('  /  '), 'catalog-place'));
      const heading = element('h3');
      const link = element('a', nameOf(item));
      link.href = publicLink(item);
      link.target = '_blank';
      link.rel = 'noopener';
      heading.append(link);
      details.append(heading);
      if (kind === 'notices') {
        const range = [item.start, item.end].map(value => value.replace('T', ' ')).join(' – ');
        details.append(element('p', translate(item.type) + '  ·  ' + range + ' MYT'));
      } else {
        details.append(element('p', translate(item.description || item.walk)));
      }
      const actions = element('div', null, 'record-actions');
      for (const action of ['edit', 'copy', 'delete']) {
        const button = element('button', t(action), 'button subtle action-' + action);
        button.type = 'button';
        button.setAttribute('aria-label', t(action) + ' · ' + nameOf(item));
        button.onclick = () => openEditor(action, item);
        actions.append(button);
      }
      row.append(details, actions);
      return row;
    }));
  }
  function changeKind(next) {
    kind = next;
    search.value = '';
    status.textContent = '';
    for (const button of $('catalog-types').children) {
      button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
    }
    $('add-item').textContent = '+ ' + t(copyKeys[kind]);
    renderList();
  }
  function render() {
    document.querySelectorAll('[data-copy]').forEach(node => node.textContent = t(node.dataset.copy));
    if (!data) return;
    if (data.user?.role !== 'admin') {
      $('manage-hint').textContent = t('denied');
      $('manage-sign-in').hidden = Boolean(data.user);
      return;
    }
    $('manage-panel').hidden = false;
    $('manage-hint').textContent = t('intro');
    $('public-view').textContent = t('public') + ' ↗';
    $('catalog-types').replaceChildren(...types.map(type => {
      const button = element('button', t(type));
      button.type = 'button';
      button.dataset.kind = type;
      button.onclick = () => changeKind(type);
      return button;
    }));
    options(station, [['', t('全部站点')], ...stationOptions()], station.value);
    changeKind(kind);
  }

  function buildFields(item) {
    const fields = $('editor-fields');
    function field(key, label, type, limit, wide = false, optional = false) {
      const wrapper = element('label', null, wide ? 'editor-wide' : '');
      const title = t(label) + (optional ? ' (' + t('optional') + ')' : '');
      wrapper.append(element('span', title));
      const control = element(type === 'select' || type === 'textarea' ? type : 'input');
      control.name = key;
      control.required = !optional;
      if (control.tagName === 'INPUT') control.type = type;
      if (limit) control.maxLength = limit;
      if (type === 'textarea') control.rows = key === 'route' ? 3 : 2;
      if (type === 'text' || type === 'textarea') {
        control.value = key === 'route' ? (item.route || []).map(translate).join('\n') : translate(item[key] || '');
        edit.display[key] = control.value;
      } else if (type === 'datetime-local') {
        control.value = item[key] || '';
      }
      wrapper.append(control);
      fields.append(wrapper);
      return control;
    }
    function select(key, label, choices, selected = item[key]) {
      const control = field(key, label, 'select');
      options(control, choices, selected);
      return control;
    }
    const area = select('station', 'station', [['', t('请选择站点')], ...stationOptions()], item.station || station.value);
    if (kind === 'notices') {
      const road = field('road', '受影响道路', 'select');
      function updateRoads() {
        const main = data.stations.find(s => s.id === area.value)?.road;
        const roads = data.roads.filter(r => r.station === area.value).map(r => r.name);
        const names = [...new Set([main, ...roads].filter(Boolean))];
        options(road, names.length ? names.map(name => [name, name]) : [['', t('请选择站点')]], item.road);
      }
      area.onchange = updateRoads;
      updateRoads();
      field('title', 'titleField', 'text', 160, true);
      select('type', 'type', ['Road Closure', 'Lane Reduction', 'Night Works'].map(v => [v, t(v)]));
      select('level', 'level', [['low', t('低度影响')], ['medium', t('中度影响')], ['high', t('高优先级')]]);
      field('start', 'start', 'datetime-local');
      field('end', 'end', 'datetime-local');
      select('period', 'period', [['day', t('day')], ['night', t('night')]]);
      field('people', 'people', 'text', 200);
      field('detail', 'detail', 'textarea', 800, true);
      field('route', 'route', 'textarea', 3009, true);
    } else if (kind === 'pedestrian') {
      field('place', '所在位置', 'text', 160);
      field('title', 'titleField', 'text', 160, true);
      field('description', 'description', 'textarea', 800, true);
      field('accessible', '无障碍 / 无台阶', 'text', 180, true);
      field('lighting', '照明', 'text', 180);
      field('marshal', '现场引导员', 'text', 180);
      field('original', '原受影响通道', 'text', 240, false, true);
      field('alternative', '替代路线', 'text', 400, false, true);
      field('distance', '步行距离', 'text', 80, false, true);
      field('period', '适用时段', 'text', 180, false, true);
    } else {
      field('place', '所在位置', 'text', 160);
      field('name', 'name', 'text', 120);
      field('kind', 'kind', 'text', 100);
      field('parking', '替代停车', 'text', 240, true);
      field('walk', '进店入口', 'textarea', 800, true);
    }
  }
  function openEditor(action, item = {}) {
    const removing = action === 'delete';
    edit = {action, item, display: {}};
    $('editor-fields').replaceChildren();
    $('editor-error').textContent = '';
    $('editor-title').textContent = action === 'add' ? t(copyKeys[kind]) : t(action) + ' · ' + t(kind);
    $('editor-hint').textContent = removing ? t('confirm') : kind === 'notices' ? t('times') : t('intro');
    save.textContent = t(removing ? 'delete' : action === 'edit' ? 'update' : 'publish');
    dialog.classList.toggle('removing', removing);
    if (removing) $('editor-fields').append(element('strong', nameOf(item)));
    else buildFields(item);
    dialog.showModal();
    (removing ? cancel : form.elements.namedItem('station')).focus();
    dialog.scrollTop = 0;
  }

  function payload() {
    const body = Object.fromEntries(new FormData(form));
    for (const [key, value] of Object.entries(body)) {
      const field = form.elements.namedItem(key);
      if (!value.trim() && (field.required || value.length)) {
        field.focus();
        throw new Error(t('visible'));
      }
      if (value === edit.display[key] && edit.item[key] !== undefined) body[key] = edit.item[key];
      else if (key === 'route') body.route = value.split('\n').map(v => v.trim()).filter(Boolean);
      else body[key] = value.trim();
    }
    if (body.end && body.end <= body.start) {
      form.elements.namedItem('end').focus();
      throw new Error(t('chronology'));
    }
    return body;
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    const {action, item} = edit;
    const method = action === 'delete' ? 'DELETE' : action === 'edit' ? 'PUT' : 'POST';
    const path = '/api/catalog/' + kind + (method === 'POST' ? '' : '/' + encodeURIComponent(item.id));
    const previous = save.textContent;
    $('editor-error').textContent = '';
    try {
      const request = method === 'DELETE' ? {method} : {method, body: payload()};
      busy = save.disabled = cancel.disabled = true;
      $('editor-fields').inert = true;
      save.textContent = t('working');
      const result = await api(path, request);
      if (method !== 'POST') data[kind] = data[kind].filter(row => row.id !== item.id);
      if (method !== 'DELETE') {
        data[kind].unshift(result.item);
        search.value = '';
        if (station.value) station.value = result.item.station;
      }
      dialog.close();
      renderList();
      status.textContent = t(method === 'DELETE' ? 'deleted' : 'saved') + ' · ' + nameOf(result.item || item);
      status.focus();
    } catch (error) {
      $('editor-error').textContent = error.message;
    } finally {
      busy = save.disabled = cancel.disabled = false;
      $('editor-fields').inert = false;
      save.textContent = previous;
    }
  };
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  cancel.onclick = () => dialog.close();
  $('add-item').onclick = () => openEditor('add');
  station.onchange = search.oninput = () => { status.textContent = ''; renderList(); };
  onChange(render);
  ready.then(result => { data = result; render(); }).catch(error => {
    $('manage-hint').textContent = error.message;
  });
})();
