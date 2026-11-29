'use strict';

// Comprueba las transiciones y los enlaces anteriores con datos ficticios.
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const hosts = {};
let focused = '';
const location = { hash: '', pathname: '/' };
const context = vm.createContext({
  console, Intl, Date, Map, Set, setTimeout, clearTimeout, location,
  window: { scrollTo() {} },
  history: { replaceState(_, __, url) { location.hash = url.startsWith('#') ? url : ''; } },
  document: { getElementById(id) {
    return hosts[id] || (hosts[id] = {
      hidden: id !== 'inicio', attrs: {},
      setAttribute(key, value) { this.attrs[key] = value; },
      focus() { focused = id; }
    });
  } }
});
const read = file => readFileSync(path.join(__dirname, '..', file), 'utf8');
vm.runInContext(read('assets/coach-knowledge.js'), context);
vm.runInContext(read('assets/app.js').replace(/boot\(\);\s*$/, ''), context);
vm.runInContext('renderProgress = () => {}; renderCalendar = () => {};', context);
const views = ['inicio', 'registro', 'calendario', 'historial'];
for (const view of views) {
  vm.runInContext(`selectTab('${view}', true);`, context);
  assert.equal(focused, 'tab-' + view);
  for (const candidate of views) {
    assert.equal(hosts[candidate].hidden, candidate !== view);
    assert.equal(hosts['tab-' + candidate].attrs['aria-selected'], String(candidate === view));
    assert.equal(hosts['tab-' + candidate].tabIndex, candidate === view ? 0 : -1);
  }
  assert.equal(hosts.skipContent.attrs.href, '#' + view);
}
location.hash = '#progreso';
assert.equal(vm.runInContext('tabFromHash()', context), 'historial');
vm.runInContext("selectTab('progreso');", context);
assert.equal(hosts.historial.hidden, false);
assert.equal(location.hash, '#historial');
vm.runInContext("selectTab('desconocida');", context);
assert.equal(hosts.inicio.hidden, false);
assert.equal(location.hash, '');
console.log('Navegación: cuatro vistas, selección, foco, salto al contenido y enlaces anteriores OK.');
