'use strict';

// Renderizado real con un DOM mínimo y fechas ficticias, sin dependencias.
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
function node(tag) {
  return {
    tag, children: [], attrs: {}, events: {},
    setAttribute(key, value) { this.attrs[key] = value; },
    addEventListener(key, value) { this.events[key] = value; },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; }
  };
}
const hosts = { calendarMonth: node('h3'), calendarGrid: node('ol'),
  calendarDayDialog: node('dialog'), calendarDayTitle: node('h2'),
  calendarDayList: node('ul'), calendarDayEmpty: node('p') };
hosts.calendarDayDialog.close = value => { hosts.calendarDayDialog.returnValue = value; };
const context = vm.createContext({
  console, Intl, Date, Map, Set, assert, setTimeout, clearTimeout,
  document: {
    getElementById: id => hosts[id], createElement: node,
    createElementNS: (_, tag) => node(tag)
  }
});
const read = file => readFileSync(path.join(__dirname, '..', file), 'utf8');
vm.runInContext(read('assets/app.js').replace(/boot\(\);\s*$/, ''), context);
vm.runInContext(`
  state = emptyLog();
  state.sessions = [{ id: 'session-a', iso: '2026-10-26T12:00:00', routineId: 'a' }];
  state.otherDays = ['2026-10-26', '2026-12-01'];
  let opened = '';
  openHistoryDay = key => { opened = key; };
  openModal = dialog => { dialog.open = true; };
  calendarMonth = new Date(2026, 10, 1);
  renderCalendar();
`, context);
const days = () => hosts.calendarGrid.children.map(cell => cell.children[0]);
assert.equal(days().length, 42);
assert.equal(days()[0].children[0].textContent, '26');
assert.match(days()[0].attrs['aria-label'], /octubre.*mes anterior/);
assert.match(days()[0].className, /calendar__day--outside/);
assert.equal(days()[0].tag, 'button');
assert.equal(days()[0].children[1].children.length, 2); // etiquetas de gimnasio + Otros
days()[0].events.click({ currentTarget: days()[0] });
assert.equal(vm.runInContext('opened', context), ''); // Abrir el día no cambia de vista.
assert.equal(hosts.calendarDayDialog.open, true);
assert.match(hosts.calendarDayTitle.textContent, /lunes.*26.*octubre.*2026/);
assert.equal(hosts.calendarDayList.children.length, 2);
const firstActivity = hosts.calendarDayList.children[0].children[0];
assert.equal(firstActivity.children[0].textContent, 'Bloque A · Pecho y tríceps');
firstActivity.events.click();
assert.equal(hosts.calendarDayDialog.returnValue, 'session-a');
assert.equal(hosts.calendarDayList.children[1].children[0].tag, 'div');
// Un día con solo Otros también abre su detalle, sin enlaces a sesiones.
days()[36].events.click({ currentTarget: days()[36] });
assert.equal(hosts.calendarDayList.children.length, 1);
assert.equal(hosts.calendarDayList.children[0].children[0].children[0].textContent, 'Otros');
days()[6].events.click({ currentTarget: days()[6] });
assert.equal(hosts.calendarDayList.children.length, 0);
assert.equal(hosts.calendarDayEmpty.hidden, false);
assert.equal(days()[6].children[0].textContent, '1');
assert.doesNotMatch(days()[6].className, /calendar__day--outside/);
assert.equal(days()[36].children[0].textContent, '1');
assert.match(days()[36].attrs['aria-label'], /diciembre.*mes siguiente.*Otros/);
assert.equal(days()[36].children[1].children.length, 1);
assert.equal(days()[41].children[0].textContent, '6');
vm.runInContext('calendarMonth = new Date(2027, 0, 1); renderCalendar();', context);
assert.equal(days()[0].children[0].textContent, '28');
assert.match(days()[0].attrs['aria-label'], /diciembre.*mes anterior/);
vm.runInContext('calendarMonth = new Date(2024, 1, 1); renderCalendar();', context);
assert.equal(days().filter(day => !day.className.includes('calendar__day--outside')).length, 29);
vm.runInContext('calendarMonth = new Date(2027, 1, 1); renderCalendar();', context);
assert.equal(days().length, 28); // mes completo de lunes a domingo: no añade semanas vacías
assert.equal(days().filter(day => day.className.includes('calendar__day--outside')).length, 0);
vm.runInContext(`
  state.sessions = [
    { iso: '2026-10-26T12:00:00', routineId: 'b' },
    { iso: '2026-10-26T13:00:00', routineId: 'd' },
    { iso: '2026-10-26T14:00:00', routineId: 'b' }
  ];
  calendarMonth = new Date(2026, 10, 1);
  renderCalendar();
`, context);
const labels = days()[0].children[1];
assert.equal(labels.children.length, 3); // el bloque B repetido no duplica etiqueta
assert.match(labels.className, /calendar__labels--dense/);
assert.deepEqual(labels.children.map(label => label.children.map(part => part.textContent).join('')), ['B · Espalda y bíceps', 'D · Pierna', 'O · Otros']);
assert.deepEqual(labels.children.map(label => label.children[0].textContent), ['B · ', 'D · ', 'O · ']);
assert.match(labels.children[0].className, /calendar__label--b/);
assert.match(labels.children[1].className, /calendar__label--d/);
assert.match(labels.children[2].className, /calendar__label--others/);
assert.match(days()[0].attrs['aria-label'], /Espalda y bíceps.*Pierna.*Otros/);
// La opción solo colorea actividad, con unión de días sin duplicar sesiones.
hosts.activityHeatmap = node('div');
hosts.activityHeatmap.clientWidth = 160;
hosts.activityHeatmap.style = { setProperty() {} };
hosts.activityPeriod = node('p');
hosts.activityTotal = node('p');
context.getComputedStyle = () => ({ getPropertyValue: () => '10', columnGap: '2' });
vm.runInContext(`
  state = emptyLog();
  const todayKey = dateKey(new Date());
  state.otherDays = [todayKey];
  renderActivity();
  assert.equal(document.getElementById('activityTotal').textContent, '0 días activos');
  state.otherTrainingDays = [todayKey];
  renderActivity();
  assert.equal(document.getElementById('activityTotal').textContent, '1 día activo');
  state.sessions = [{ iso: new Date().toISOString(), routineId: 'a' }];
  renderActivity();
  assert.equal(document.getElementById('activityTotal').textContent, '1 día activo');
  state.otherTrainingDays = [];
  renderActivity();
  assert.equal(document.getElementById('activityTotal').textContent, '1 día activo');
  clearTimeout(activityTimer);
`, context);
assert.equal(hosts.activityHeatmap.children.filter(cell => cell.className === 'activity__cell activity__cell--active').length, 1);
console.log('Calendario: casillas, etiquetas, historial y Otros con entrenamiento opcional OK.');
