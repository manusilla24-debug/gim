'use strict';

/* ==========================================================================
   Registro de Fuerza
   Sin cuentas ni servidor: cada atleta tiene su registro en este navegador.
   ========================================================================== */

const THEME_KEY = 'gim.theme';

/* --- El ciclo de entrenamiento ------------------------------------------ */

const SPLIT = [
  {
    id: 'a', code: 'A', name: 'Pecho y tríceps', focus: 'Empuje',
    exercises: [
      { id: 'a1', name: 'Press de banca inclinado' },
      { id: 'a2', name: 'Aperturas en máquina' },
      { id: 'a3', name: 'Aperturas en polea' },
      { id: 'a4', name: 'Extensión de tríceps' },
      { id: 'a5', name: 'Fondos', tracksLoad: false }
    ]
  },
  {
    id: 'b', code: 'B', name: 'Espalda y bíceps', focus: 'Tracción',
    exercises: [
      { id: 'b1', name: 'Jalón al pecho' },
      {
        id: 'b2', name: 'Remo', legacyName: 'Remo 1', variantLabel: 'Tipo de remo 1', historyGroup: 'remos',
        variants: ['Remo en máquina de palanca', 'Remo en polea baja', 'Remo de arriba', 'Remo en T'],
        defaultVariant: 'Remo en máquina de palanca'
      },
      {
        id: 'b3', name: 'Remo', legacyName: 'Remo 2', variantLabel: 'Tipo de remo 2', historyGroup: 'remos',
        variants: ['Remo en máquina de palanca', 'Remo en polea baja', 'Remo de arriba', 'Remo en T'],
        defaultVariant: 'Remo en polea baja'
      },
      { id: 'b4', name: 'Curl de bíceps' },
      { id: 'b5', name: 'Curl de bíceps martillo' },
      { id: 'b6', name: 'Curl femoral sentado' }
    ]
  },
  {
    id: 'c', code: 'C', name: 'Hombro y abdomen', focus: 'Hombro · core',
    shortName: 'Hombro y abs',
    exercises: [
      { id: 'c1', name: 'Press militar' },
      { id: 'c2', name: 'Elevaciones laterales' },
      {
        id: 'c3', name: 'Extensión de hombro', legacyName: 'Extensión de hombro',
        variantLabel: 'Modalidad de extensión de hombro',
        variants: ['Extensión de hombro bilateral', 'Extensión de hombro unilateral'],
        defaultVariant: 'Extensión de hombro bilateral'
      },
      { id: 'c4', name: 'Abdominales', tracksLoad: false, tracksSetsOnly: true }
    ]
  },
  {
    id: 'd', code: 'D', name: 'Pierna', focus: 'Tren inferior',
    exercises: [
      { id: 'd1', name: 'Sentadilla libre' },
      { id: 'd2', name: 'Prensa' },
      { id: 'd3', name: 'Extensión de gemelos' },
      { id: 'd4', name: 'Curl femoral tumbado' }
    ]
  },
  {
    id: 'e', code: 'E', name: 'Entreno personalizado', focus: 'A tu medida',
    optional: true, exercises: []
  },
  {
    id: 'h', code: 'H', name: 'HYROX', focus: 'Preparación Hyrox',
    optional: true, exercises: [],
    catalogExercises: [
      { id: 'h0', name: 'Carrera en cinta', tracksDistance: true, tracksLoad: false, distanceUnit: 'km' },
      { id: 'h1', name: 'Skierg', legacyName: 'SkiErg', tracksDistance: true, tracksLoad: false, distanceUnit: 'm' },
      { id: 'h2', name: 'Sled push', legacyName: 'Sled Push · Empuje de trineo' },
      { id: 'h3', name: 'Sled pull', legacyName: 'Sled Pull · Arrastre de trineo' },
      { id: 'h4', name: 'Burpees broad jumps', legacyName: 'Burpee Broad Jumps · Burpees con salto', tracksLoad: false, hideLoad: true },
      { id: 'h5', name: 'Rowing', legacyName: 'Rowing · Remo en ergómetro', tracksDistance: true, tracksLoad: false, distanceUnit: 'm' },
      { id: 'h6', name: 'Farmer carry', legacyName: 'Farmers Carry · Paseo del granjero', tracksDistance: true, distanceUnit: 'm' },
      { id: 'h7', name: 'Sandbag lunge', legacyName: 'Sandbag Lunges · Zancadas con saco', tracksDistance: true, distanceUnit: 'm' },
      { id: 'h8', name: 'Wall balls', legacyName: 'Wall Balls · Lanzamientos de balón' }
    ]
  }
];

const ROUTINE_BY_ID = new Map(SPLIT.map(r => [r.id, r]));
const FONDOS = ROUTINE_BY_ID.get('a').exercises.find(exercise => exercise.id === 'a5');

/* --- Estado -------------------------------------------------------------
   Un registro por atleta. El almacén guarda la lista de atletas y, para cada
   uno, su propio ciclo, borrador e historial.
   ------------------------------------------------------------------------ */

function emptyLog() {
  return {
    activeId: SPLIT[0].id,
    nextId: SPLIT[0].id,
    draft: {},      // draft[rutina][ejercicio] = { load, sets, reps, note }
    extra: {},      // extra[rutina] = [{ id, name }]
    sessions: [],   // más reciente primero
    otherDays: [],  // fechas locales marcadas como Otros, sin sesiones ni detalles
    otherTrainingDays: [] // subconjunto que colorea el calendario de actividad
  };
}

function emptyStore() {
  return { version: 7, users: [], lastUserId: '', logs: {} };
}

let store = emptyStore();
let state = emptyLog();     // el registro del atleta activo
let currentUser = null;
let chartExercise = null;   // ejercicio seleccionado en Progresión
let historyOrder = 'newest'; // orden o bloque visible; no modifica los datos guardados
let tableVisible = false;
let comparisonRoutineId = SPLIT[0].id;
let comparisonSessionIds = ['', '', ''];
let comparisonNeedsDefaults = true;
let managing = false;       // el selector, en modo gestión
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let weekSelectedDay = new Date();

/* --- Utilidades --------------------------------------------------------- */

const nf1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const distanceFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
const nf0 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const dateLong = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dateShort = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit' });
const dateMid = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short' });
const timeShort = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const relative = new Intl.RelativeTimeFormat('es-ES', { numeric: 'auto' });

const kg = n => nf1.format(n) + ' kg';

function relativeDay(iso) {
  const then = new Date(iso);
  const a = new Date(then.getFullYear(), then.getMonth(), then.getDate());
  const now = new Date();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((a - b) / 86400000);
  if (Math.abs(days) < 7) return relative.format(days, 'day');
  if (Math.abs(days) < 31) return relative.format(Math.round(days / 7), 'week');
  return dateShort.format(then);
}

const pad2 = n => String(n).padStart(2, '0');

function el(tag, attrs, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    node.append(kid);
  }
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg(tag, attrs, ...kids) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const kid of kids.flat()) if (kid) node.append(kid);
  return node;
}

const $ = id => document.getElementById(id);

/* --- Persistencia ------------------------------------------------------- */

const STORE_KEY = 'gim.v3'; // version: 7 añade Otros como entrenamiento solo en actividad
const LEGACY_V2 = 'gim.v2';
const LEGACY_KEY = 'gymData';
const SESSION_KEY = 'gim.session';

let saveTimer = null;

function writeStore() {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function save(quiet) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      writeStore();
      if (!quiet) $('draftState').textContent = 'Guardado a las ' + timeShort.format(new Date());
    } catch (e) {
      $('draftState').textContent = 'No se pudo guardar: almacenamiento no disponible';
    }
  }, 180);
}

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try { writeStore(); } catch (e) { /* sin persistencia */ }
}

function normaliseLog(log) {
  const clean = Object.assign(emptyLog(), log || {});
  if (!ROUTINE_BY_ID.has(clean.activeId)) clean.activeId = SPLIT[0].id;
  if (!ROUTINE_BY_ID.has(clean.nextId)) clean.nextId = clean.activeId;
  if (!isDataObject(clean.draft)) clean.draft = {};
  if (!isDataObject(clean.extra)) clean.extra = {};
  if (!Array.isArray(clean.sessions)) clean.sessions = [];
  clean.otherDays = Array.isArray(clean.otherDays) ? [...new Set(clean.otherDays.filter(validDayKey))].sort() : [];
  clean.otherTrainingDays = Array.isArray(clean.otherTrainingDays)
    ? [...new Set(clean.otherTrainingDays.filter(day => clean.otherDays.includes(day)))].sort() : [];
  clean.sessions.forEach(session => {
    if (session.routineId === 'h' && session.name === 'HIROX') session.name = 'HYROX';
    session.note = typeof session.note === 'string' ? session.note.trim().slice(0, 2000) : '';
  });
  // Los nombres anteriores de H siguen asociados a los mismos ejercicios.
  const renameH = entry => {
    const source = ROUTINE_BY_ID.get('h').catalogExercises.find(item => item.legacyName === entry.name
      || item.name.toLowerCase() === entry.name);
    if (source) entry.name = source.name;
  };
  Object.values(clean.extra).filter(Array.isArray).forEach(rows => rows.forEach(renameH));
  clean.sessions.forEach(session => (Array.isArray(session.entries) ? session.entries : []).forEach(renameH));
  normaliseExerciseVariants(clean.sessions);
  clean.sessions.sort((a, b) => new Date(b.iso) - new Date(a.iso));
  return clean;
}

/* Las copias se comprueban completas antes de tocar el registro actual.
   Los campos opcionales de versiones anteriores conservan sus valores por defecto. */
function isDataObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function safeDataId(value) {
  return typeof value === 'string' && value.length > 0
    && !['__proto__', 'prototype', 'constructor'].includes(value);
}

function validDayKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00');
  return Number.isFinite(date.getTime()) && dateKey(date) === value;
}

function validRecordFields(row) {
  return isDataObject(row)
    && ['load', 'sets', 'reps', 'distance'].every(key => row[key] === undefined
      || typeof row[key] === 'string' || (typeof row[key] === 'number' && Number.isFinite(row[key])))
    && ['note', 'variant', 'equip', 'exerciseId'].every(key => row[key] === undefined || typeof row[key] === 'string');
}

function validLogCopy(log) {
  if (!isDataObject(log)) return false;
  if (log.otherDays !== undefined && (!Array.isArray(log.otherDays) || !log.otherDays.every(validDayKey))) return false;
  if (log.otherTrainingDays !== undefined && (!Array.isArray(log.otherTrainingDays)
    || !log.otherTrainingDays.every(day => validDayKey(day) && (log.otherDays || []).includes(day)))) return false;
  if (log.sessions !== undefined && (!Array.isArray(log.sessions) || !log.sessions.every(session =>
    isDataObject(session) && typeof session.iso === 'string' && Number.isFinite(Date.parse(session.iso))
    && ['id', 'routineId', 'code', 'name', 'note'].every(key => session[key] === undefined || typeof session[key] === 'string')
    && (session.volume === undefined || (typeof session.volume === 'number' && Number.isFinite(session.volume)))
    && Array.isArray(session.entries) && session.entries.every(entry => validRecordFields(entry) && typeof entry.name === 'string')
  ))) return false;
  if (log.draft !== undefined && (!isDataObject(log.draft) || !Object.entries(log.draft).every(([id, rows]) =>
    safeDataId(id) && isDataObject(rows) && Object.entries(rows).every(([key, row]) => safeDataId(key) && validRecordFields(row))
  ))) return false;
  if (log.extra !== undefined && (!isDataObject(log.extra) || !Object.entries(log.extra).every(([id, rows]) =>
    safeDataId(id) && Array.isArray(rows) && rows.every(row => isDataObject(row) && safeDataId(row.id) && typeof row.name === 'string'
      && ['equip', 'legacyName', 'variantLabel', 'defaultVariant'].every(key => row[key] === undefined || typeof row[key] === 'string')
      && ['tracksLoad', 'tracksSetsOnly', 'tracksDistance', 'custom'].every(key => row[key] === undefined || typeof row[key] === 'boolean')
      && (row.variants === undefined || (Array.isArray(row.variants) && row.variants.every(name => typeof name === 'string'))))
  ))) return false;
  return true;
}

function validStoreCopy(value) {
  if (!isDataObject(value) || !Array.isArray(value.users) || !isDataObject(value.logs)) return false;
  if (value.version !== undefined && ![3, 4, 5, 6, 7].includes(value.version)) return false;
  const ids = new Set();
  return value.users.every(user => {
    if (!isDataObject(user) || !safeDataId(user.id) || typeof user.name !== 'string' || ids.has(user.id)) return false;
    ids.add(user.id);
    return validLogCopy(value.logs[user.id]);
  });
}

/* Reclasifica el historial personal anterior a los selectores de variantes.
   Los IDs estables permiten que las sesiones nuevas se relacionen sin depender
   del texto visible; las fechas conservan la clasificación indicada por Manuel. */
function normaliseExerciseVariants(sessions) {
  const rowing = {
    '2026-09-04|Remo 1': ['b2', 'Remo de arriba'],
    '2026-09-04|Remo 2': ['b3', 'Remo en T'],
    '2026-09-10|Remo 1': ['b2', 'Remo en máquina de palanca'],
    '2026-09-17|Remo 1': ['b2', 'Remo en máquina de palanca'],
    '2026-09-17|Remo 2': ['b3', 'Remo en polea baja'],
    '2026-09-22|Remo 1': ['b2', 'Remo en máquina de palanca'],
    '2026-09-22|Remo 2': ['b3', 'Remo en polea baja'],
    '2026-09-27|Remo 1': ['b2', 'Remo en máquina de palanca'],
    '2026-09-27|Remo 2': ['b3', 'Remo en polea baja']
  };
  const unilateralShoulder = new Set(['2026-09-19', '2026-09-28']);
  const rowNames = new Set(['Remo en máquina de palanca', 'Remo en polea baja', 'Remo de arriba', 'Remo en T']);

  sessions.forEach(session => {
    const day = String(session.iso || '').slice(0, 10);
    (Array.isArray(session.entries) ? session.entries : []).forEach(entry => {
      const row = rowing[day + '|' + entry.name];
      if (row) {
        entry.exerciseId = row[0];
        entry.name = row[1];
      } else if (entry.name === 'Extensión de hombro') {
        entry.exerciseId = 'c3';
        entry.name = 'Extensión de hombro ' + (unilateralShoulder.has(day) ? 'unilateral' : 'bilateral');
      } else if (!entry.exerciseId && rowNames.has(entry.name)) {
        entry.exerciseId = entry.name === 'Remo en máquina de palanca' || entry.name === 'Remo de arriba' ? 'b2' : 'b3';
      } else if (!entry.exerciseId && /^Extensión de hombro (?:uni|bi)lateral$/.test(entry.name)) {
        entry.exerciseId = 'c3';
      }
    });
  });
}

function newUserId() {
  return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

function load() {
  let raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { return; }

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      store = Object.assign(emptyStore(), parsed);
      store.version = 7;
      if (!Array.isArray(store.users)) store.users = [];
      store.users.forEach(user => { store.logs[user.id] = normaliseLog(store.logs[user.id]); });
      return;
    } catch (e) { /* almacén ilegible: se empieza de cero */ }
  }

  // Registros de versiones anteriores, cuando solo había un atleta.
  const inherited = readV2() || importLegacy();
  if (inherited) {
    const user = { id: newUserId(), name: 'Manuel', created: new Date().toISOString() };
    store = emptyStore();
    store.users.push(user);
    store.logs[user.id] = normaliseLog(inherited);
    store.lastUserId = user.id;
    saveNow();
  }
}

function readV2() {
  try {
    const raw = localStorage.getItem(LEGACY_V2);
    return raw ? normaliseLog(JSON.parse(raw)) : null;
  } catch (e) { return null; }
}

/* El registro original (clave "gymData") se convierte una sola vez.
   No se borra: queda como respaldo en el navegador. */
function importLegacy() {
  let raw = null;
  try { raw = localStorage.getItem(LEGACY_KEY); } catch (e) { return null; }
  if (!raw) return null;

  const ALIAS = {
    'press de banca inclinado (multipower)': 'Press de banca inclinado',
    'aperturas en maquina': 'Aperturas en máquina',
    'apertura en polea': 'Aperturas en polea',
    'extension de triceps': 'Extensión de tríceps',
    'fondos': 'Fondos',
    'jalon al pecho': 'Jalón al pecho',
    'remo 1': 'Remo 1',
    'remo 2': 'Remo 2',
    'curl de biceps en barra z': 'Curl de bíceps',
    'curl de biceps martillo': 'Curl de bíceps martillo',
    'press militar': 'Press militar',
    'elevaciones laterales': 'Elevaciones laterales',
    'extension de hombro con polea': 'Extensión de hombro',
    'abdominales': 'Abdominales'
  };
  const plain = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const rename = name => ALIAS[plain(name)] || String(name || '').trim();

  function parseScheme(text) {
    const m = String(text || '').match(/(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)/);
    if (m) return { reps: num(m[1]), sets: num(m[2]) };
    const single = String(text || '').match(/\d+/);
    return { reps: single ? Number(single[0]) : '', sets: '' };
  }

  try {
    const old = JSON.parse(raw);
    const log = emptyLog();

    for (const entry of (old.allHistory || []).slice().reverse()) {
      const routine = SPLIT.find(r => plain(r.name).replace(/&|y/g, '') === plain(entry.routine).replace(/&|y/g, ''))
        || SPLIT.find(r => plain(entry.routine).includes(plain(r.name).split(' ')[0]));
      const [d, m, y] = String(entry.date || '').split('/').map(Number);
      const [hh, mm] = String(entry.time || '00:00').split(':').map(Number);
      const when = (d && m && y) ? new Date(y, m - 1, d, hh || 0, mm || 0) : new Date();
      const entries = (entry.exercises || []).map(ex => {
        const scheme = parseScheme(ex.reps);
        return {
          name: rename(ex.name),
          load: num(ex.weight),
          sets: scheme.sets,
          reps: scheme.reps,
          note: String(ex.notes || '')
        };
      });
      log.sessions.unshift({
        id: 'legacy-' + when.getTime() + '-' + log.sessions.length,
        iso: when.toISOString(),
        routineId: routine ? routine.id : '',
        code: routine ? routine.code : '·',
        name: routine ? routine.name : String(entry.routine || 'Sesión'),
        entries,
        volume: volumeOf(entries)
      });
    }

    for (const [key, value] of Object.entries(old.workoutData || {})) {
      const [ri, ei] = key.split('-').map(Number);
      const routine = SPLIT[ri];
      const exercise = routine && routine.exercises[ei];
      if (!routine || !exercise) continue;
      const scheme = parseScheme(value.reps);
      if (!log.draft[routine.id]) log.draft[routine.id] = {};
      log.draft[routine.id][exercise.id] = {
        load: value.weight === undefined || value.weight === '' ? '' : String(value.weight),
        sets: scheme.sets === '' ? '' : String(scheme.sets),
        reps: scheme.reps === '' ? '' : String(scheme.reps),
        note: String(value.notes || '')
      };
    }

    const idx = Number(old.currentRoutineIndex) || 0;
    log.activeId = (SPLIT[idx] || SPLIT[0]).id;
    log.nextId = log.activeId;
    return log;
  } catch (e) {
    return null;
  }
}

/* --- Atletas ------------------------------------------------------------ */

function openUser(id) {
  const user = store.users.find(u => u.id === id);
  if (!user) return;
  currentUser = user;
  store.logs[id] = normaliseLog(store.logs[id]);
  state = store.logs[id];
  store.lastUserId = id;
  chartExercise = null;
  historyOrder = 'newest';
  weekSelectedDay = new Date();
  comparisonSessionIds = ['', '', ''];
  comparisonNeedsDefaults = true;
  try { sessionStorage.setItem(SESSION_KEY, id); } catch (e) { /* sin persistencia */ }
  saveNow();
  showApp();
}

function createUser(name) {
  const user = { id: newUserId(), name: name, created: new Date().toISOString() };
  store.users.push(user);
  store.logs[user.id] = emptyLog();
  saveNow();
  return user;
}

function leaveUser() {
  currentUser = null;
  try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* sin persistencia */ }
  showGate();
}

function num(value) {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(String(value).replace(',', '.'));
  return Number.isFinite(n) ? n : '';
}

function decimalText(value) {
  let clean = String(value || '').replace(/[^0-9.,]/g, '');
  const separator = clean.search(/[.,]/);
  if (separator >= 0) clean = clean.slice(0, separator + 1) + clean.slice(separator + 1).replace(/[.,]/g, '');
  return clean;
}

function draftOf(routineId, exerciseId) {
  const row = (state.draft[routineId] || {})[exerciseId];
  return row || { load: '', sets: '', reps: '', note: '' };
}

function volumeOf(entries) {
  return entries.reduce((total, e) => {
    const load = num(e.load), sets = num(e.sets), reps = num(e.reps);
    if (load > 0 && sets > 0 && reps > 0) return total + load * sets * reps;
    return total;
  }, 0);
}

function exercisesOf(routineId) {
  const routine = ROUTINE_BY_ID.get(routineId);
  const extra = (state.extra[routineId] || []).map(e => {
    const source = knownExercise(e.name.trim());
    return Object.assign({}, e, {
      custom: true, historyId: source ? source.id : e.id,
      equip: source ? source.equip : e.equip || '',
      tracksLoad: source ? source.tracksLoad : e.tracksLoad !== false,
      tracksSetsOnly: source ? source.tracksSetsOnly : e.tracksSetsOnly === true,
      tracksDistance: source ? source.tracksDistance : e.tracksDistance === true,
      distanceUnit: source ? source.distanceUnit : 'km',
      hideLoad: source ? source.hideLoad : false
    });
  });
  return routine.exercises.concat(extra);
}

function knownExercise(name) {
  return SPLIT.flatMap(routine => routine.exercises.concat(routine.catalogExercises || [])).find(exercise =>
    exercise.name === name || exercise.legacyName === name || (exercise.variants || []).includes(name));
}

/* Rutina completa y nombres creados por el atleta, sin mezclar otros perfiles. */
function personalExerciseGroups() {
  const seen = new Set();
  const addName = (names, value) => {
    const name = value.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    names.push(name);
  };
  const groups = SPLIT.map(routine => {
    const names = [];
    (routine.catalogExercises || routine.exercises).forEach(exercise => {
      (exercise.variants || [exercise.name]).forEach(name => addName(names, name));
    });
    return { routine, names };
  });
  const customNames = groups.find(item => item.routine.id === 'e').names;
  SPLIT.forEach(routine => exercisesOf(routine.id).filter(exercise => exercise.custom)
    .forEach(exercise => addName(customNames, exercise.name)));
  // Los nombres añadidos viven en E; los programados conservan su bloque.
  state.sessions.forEach(session => {
    session.entries.forEach(entry => addName(customNames, entry.name));
  });
  return groups;
}

function personalExerciseNames() {
  return personalExerciseGroups().flatMap(group => group.names);
}

/* Última carga registrada para un ejercicio, para saber por dónde seguir. */
function selectedExerciseName(exercise, values) {
  if (!exercise.variants) return exercise.name;
  return exercise.variants.includes(values && values.variant)
    ? values.variant
    : exercise.defaultVariant || exercise.variants[0];
}

/* Las variantes compartidas siguen al movimiento, no a su hueco en la rutina. */
function historyGroupOf(name, exerciseId) {
  const exercise = SPLIT.flatMap(routine => routine.exercises.concat(routine.catalogExercises || [])).find(item => item.id === exerciseId);
  return exercise && exercise.historyGroup && exercise.variants.includes(name) ? exercise.historyGroup : '';
}

function matchesHistoryEntry(entry, name, exerciseId, legacyName) {
  return entry.name.trim() === name.trim()
    || (!entry.exerciseId && legacyName && entry.name === legacyName);
}

function lastRecordOf(name, exerciseId, legacyName) {
  for (const session of state.sessions) {
    const hit = session.entries.find(e => matchesHistoryEntry(e, name, exerciseId, legacyName)
      && (num(e.distance) > 0 || num(e.load) > 0 || num(e.reps) > 0 || num(e.sets) > 0));
    if (hit) return { record: hit, iso: session.iso };
  }
  return null;
}

/* --- Carril: ciclo y resumen -------------------------------------------- */

/* Se prioriza el bloque menos reciente; los no registrados van primero.
   El orden de SPLIT solo desempata. No intervienen borradores ni días de Otros. */
function recommendedRoutine(sessions = state.sessions) {
  const routines = SPLIT.filter(routine => !routine.optional);
  const latest = new Map(routines.map(routine => [routine.id, -Infinity]));
  sessions.forEach(session => {
    if (!session || !latest.has(session.routineId)) return;
    const when = Date.parse(session.iso);
    if (Number.isFinite(when)) latest.set(session.routineId, Math.max(latest.get(session.routineId), when));
  });
  return routines.reduce((oldest, routine) => latest.get(routine.id) < latest.get(oldest.id) ? routine : oldest);
}

function renderSplit() {
  const list = $('splitList');
  const recommended = recommendedRoutine();
  list.replaceChildren(...SPLIT.map(routine => {
    const isActive = routine.id === state.activeId;
    // Solo se marca la recomendada cuando no es la que está abierta.
    const isNext = routine.id === recommended.id && !isActive;
    return el('li', { class: routine.optional ? 'split__custom' : '' },
      el('button', {
        class: 'split__btn',
        type: 'button',
        'aria-pressed': String(isActive),
        dataset: { routine: routine.id }
      },
        el('span', { class: 'split__code', text: routine.code, 'aria-hidden': 'true' }),
        el('span', { class: 'split__name' },
          routine.shortName || routine.name,
          el('span', { class: 'split__focus', text: routine.focus })
        ),
        isNext && state.sessions.length > 0
          ? el('span', { class: 'split__flag', text: 'Recomendada' })
          : null
      )
    );
  }));
}

/* --- Sesiones y diálogos ------------------------------------------------ */

function recentSessions() {
  return state.sessions.filter(session => session && Array.isArray(session.entries) && Number.isFinite(Date.parse(session.iso)))
    .slice().sort((a, b) => new Date(b.iso) - new Date(a.iso));
}

function openModal(dialog) {
  document.querySelectorAll('dialog[open]').forEach(open => {
    if (open !== dialog) open.close('cancel');
  });
  if (!dialog.open) dialog.showModal();
}

function applyRoutineAccent() {
  const routine = ROUTINE_BY_ID.get(state.activeId);
  if (routine) document.documentElement.dataset.routine = routine.id;
}

function renderStats() {
  const sessions = state.sessions;
  const last = sessions[0];
  const days = nf0.format(trainingDays().length);
  [['statSessions', 'statLast'], ['historyStatSessions', 'historyStatLast']].forEach(([countId, lastId]) => {
    const count = $(countId);
    const recent = $(lastId);
    count.textContent = days;
    if (last) {
      recent.replaceChildren(
        document.createTextNode(relativeDay(last.iso)),
        el('span', { class: 'stat__note', text: last.code + ' · ' + last.name })
      );
    } else {
      recent.textContent = 'Sin registrar';
    }
  });

  $('historyCount').textContent = sessions.length === 0
    ? 'Sin sesiones'
    : nf0.format(sessions.length) + (sessions.length === 1 ? ' sesión cerrada' : ' sesiones cerradas');
}

/* --- Inicio personal --------------------------------------------------- */

function bestLoads() {
  const best = new Map();
  for (const session of state.sessions) {
    for (const entry of session.entries) {
      const load = num(entry.load);
      if (!(load > 0)) continue;
      const current = best.get(entry.name);
      if (!current || load > current.load) best.set(entry.name, { name: entry.name, load, iso: session.iso });
    }
  }
  return [...best.values()].sort((a, b) => b.load - a.load);
}

/* Varios bloques cerrados en una misma fecha local cuentan como un entrenamiento. */
function trainingDays(sessions = state.sessions) {
  return [...new Set(sessions.map(session => dateKey(new Date(session.iso))))];
}

function currentStreak() {
  const keys = trainingDays().sort().reverse();
  if (!keys.length) return 0;
  let streak = 1;
  for (let index = 1; index < keys.length; index += 1) {
    const newer = new Date(keys[index - 1] + 'T12:00:00');
    const older = new Date(keys[index] + 'T12:00:00');
    const days = Math.round((newer - older) / 86400000);
    if (days > 7) break;
    streak += 1;
  }
  return streak;
}

function renderHome() {
  renderWeek();
  const routine = recommendedRoutine();
  const previous = recentSessions().find(session => session.routineId === routine.id);
  const recent = state.sessions.slice(0, 4);
  const best = bestLoads().slice(0, 4);

  $('homeEyebrow').textContent = state.sessions.length ? 'Tu próximo entrenamiento' : 'Tu punto de partida';
  $('homeTitle').textContent = 'Bloque ' + routine.code + ' · ' + routine.name;
  $('homeCode').textContent = routine.code;
  $('homeSub').textContent = previous
    ? 'Es el bloque que llevas más tiempo sin entrenar: última sesión ' + relativeDay(previous.iso) + '. Puedes elegir cualquier otro.'
    : 'Todavía no has registrado este bloque, por eso tiene prioridad. Puedes elegir cualquier otro.';

  const days = trainingDays();
  const month = dateKey(new Date()).slice(0, 7);
  const thisMonth = days.filter(day => day.slice(0, 7) === month).length;
  const homeStat = (label, value, note) => el('div', { class: 'home-stat' },
    el('dt', { class: 'home-stat__label', text: label }),
    el('dd', { class: 'home-stat__value', text: value }),
    el('span', { class: 'home-stat__note', text: note })
  );
  $('homeStats').replaceChildren(
    homeStat('Entrenamientos', nf0.format(days.length), 'días en el historial'),
    homeStat('Este mes', nf0.format(thisMonth), thisMonth === 1 ? 'entrenamiento' : 'entrenamientos'),
    homeStat('Ritmo', nf0.format(currentStreak()), 'días sin pausas largas')
  );

  $('homeRecent').replaceChildren(recent.length
    ? el('ol', { class: 'home-list' }, recent.map(session => el('li', { class: 'home-list__item' },
        el('span', { class: 'home-list__code home-list__code--' + session.routineId, text: session.code }),
        el('span', { class: 'home-list__main' }, session.name,
          el('small', { text: dateShort.format(new Date(session.iso)) + ' · ' + session.entries.length + ' ejercicios' }))
      )))
    : el('div', { class: 'empty empty--compact' },
        el('p', { class: 'empty__title', text: 'Aún no hay referencias' }),
        el('p', { text: 'Tu primera sesión empezará a construir este resumen.' }))
  );

  $('homeBests').replaceChildren(best.length
    ? el('ol', { class: 'home-list' }, best.map((record, index) => el('li', { class: 'home-list__item' },
        el('span', { class: 'home-list__rank', text: pad2(index + 1) }),
        el('span', { class: 'home-list__main' }, record.name,
          el('small', { text: relativeDay(record.iso) })),
        el('strong', { text: kg(record.load) })
      )))
    : el('div', { class: 'empty empty--compact' },
        el('p', { class: 'empty__title', text: 'Tus marcas aparecerán aquí' }),
        el('p', { text: 'Se actualizan al cerrar cada entrenamiento.' }))
  );
  renderActivity();
}

let activityTimer = null;

function renderActivity() {
  const host = $('activityHeatmap');
  if (!host.clientWidth) return;
  const style = getComputedStyle(host);
  const cellSize = parseFloat(style.getPropertyValue('--activity-cell-size'));
  const gap = parseFloat(style.columnGap);
  const weeks = Math.max(1, Math.floor((host.clientWidth + gap) / (cellSize + gap)) - 1);
  const dayCount = weeks * 7;
  host.style.setProperty('--activity-weeks', weeks);
  $('activityPeriod').textContent = 'Últimas ' + weeks + ' semanas';
  const trainedDays = new Set();
  state.sessions.forEach(session => {
    const key = dateKey(new Date(session.iso));
    trainedDays.add(key);
  });
  state.otherTrainingDays.forEach(day => trainedDays.add(day));
  const end = new Date();
  end.setHours(12, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - dayCount + 1);
  const weekdays = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const cells = Array.from({ length: 7 }, (_, index) => el('span', {
    class: 'activity__day',
    text: weekdays[(start.getDay() + index) % 7],
    'aria-hidden': 'true'
  }));
  let trained = 0;
  for (let index = 0; index < dayCount; index += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    const active = trainedDays.has(dateKey(day));
    if (active) trained += 1;
    cells.push(el('span', {
      class: 'activity__cell' + (active ? ' activity__cell--active' : ''),
      title: dayLong.format(day) + (active ? ' · entrenado' : ' · descanso'),
      'aria-hidden': 'true'
    }));
  }
  host.replaceChildren(...cells);
  host.setAttribute('aria-label', trained + (trained === 1 ? ' día entrenado' : ' días entrenados')
    + ' durante las últimas ' + weeks + ' semanas. Las filas siguen los días de la semana; la última corresponde a hoy, '
    + new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(end) + '.');
  $('activityTotal').textContent = trained + (trained === 1 ? ' día activo' : ' días activos');
  const midnight = new Date(end);
  midnight.setHours(24, 0, 0, 0);
  clearTimeout(activityTimer);
  activityTimer = setTimeout(() => {
    if (currentUser) { renderActivity(); renderWeek(); }
  }, midnight.getTime() - Date.now());
}

/* --- Calendario -------------------------------------------------------- */

function weekStart(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return start;
}

function moveWeek(direction) {
  weekSelectedDay.setDate(weekSelectedDay.getDate() + direction * 7);
  renderWeek();
}

function renderWeek() {
  const start = weekStart(weekSelectedDay);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const today = dateKey(new Date());
  const selected = dateKey(weekSelectedDay);
  const byDay = sessionsByDay();
  const currentWeek = dateKey(start) === dateKey(weekStart(new Date()));
  $('weekTitle').textContent = currentWeek ? 'Esta semana' : 'Tu semana';
  $('weekRange').textContent = dateShort.format(start) + ' – ' + dateShort.format(end);
  $('weekToday').hidden = selected === today;
  const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  $('weekDays').replaceChildren(...weekdays.map((label, index) => {
    const day = new Date(start);
    day.setDate(day.getDate() + index);
    const key = dateKey(day);
    const records = byDay.get(key) || [];
    const other = state.otherDays.includes(key);
    const routines = calendarColors(records, other);
    return el('button', {
      class: 'week__day', type: 'button', 'aria-pressed': String(key === selected),
      'aria-current': key === today ? 'date' : null,
      'aria-label': dateLong.format(day) + (records.length ? ' · ' + records.length + ' sesiones completadas' : ' · Sin sesiones registradas') + (other ? ' · Otros' : ''),
      onclick: () => { weekSelectedDay = day; renderWeek(); $('weekDays').children[index].focus({ preventScroll: true }); }
    }, el('span', { class: 'week__weekday', text: label, 'aria-hidden': 'true' }),
    el('span', { class: 'week__number', 'aria-hidden': 'true' }, String(day.getDate()),
      routines.length ? calendarRing(routines, 'week__ring') : null));
  }));
  const records = byDay.get(selected) || [];
  const label = selected === today ? 'Hoy' : dayLong.format(weekSelectedDay);
  $('weekSessions').replaceChildren(records.length
    ? el('ul', { class: 'week__list' }, records.map(({ routine }) => el('li', {},
        el('button', { class: 'week__session', type: 'button', onclick: () => openHistoryDay(selected) },
          el('span', { class: 'week__check', text: '✓', 'aria-hidden': 'true' }),
          el('span', { class: 'home-list__main' }, el('small', { text: label }), 'Bloque ' + routine.code + ' · ' + routine.name),
          el('span', { class: 'week__badge', text: 'Completada' })))))
    : el('p', { class: 'week__empty', text: label + (state.otherDays.includes(selected) ? ' · Otros' : ' · Sin sesiones registradas') }));
}

function calendarColors(records, other) {
  const colors = [...new Set(records.map(record => record.routine.id))];
  if (other) colors.push('others');
  return colors;
}

function calendarRing(colors, className) {
  return svg('svg', { class: className, viewBox: '0 0 40 40', 'aria-hidden': 'true' },
    colors.map((id, index) => svg('circle', {
      class: 'activity-ring--' + id, cx: 20, cy: 20, r: 18, pathLength: 100,
      'stroke-dasharray': (100 / colors.length) + ' ' + (100 - 100 / colors.length),
      'stroke-dashoffset': -index * 100 / colors.length, transform: 'rotate(-90 20 20)'
    })));
}

/* Otros conserva su marca; entrenamiento solo afecta al calendario de actividad. */
function setOtherDay(key, marked, training = false) {
  if (!currentUser || !validDayKey(key) || key > dateKey(new Date())) return false;
  const previous = state.otherDays;
  const previousTraining = state.otherTrainingDays;
  state.otherDays = marked ? [...new Set(previous.concat(key))].sort() : previous.filter(day => day !== key);
  state.otherTrainingDays = marked && training === true
    ? [...new Set(previousTraining.concat(key))].sort() : previousTraining.filter(day => day !== key);
  try { writeStore(); }
  catch (e) {
    state.otherDays = previous;
    state.otherTrainingDays = previousTraining;
    toast('No se pudo guardar: almacenamiento no disponible');
    return false;
  }
  return true;
}

function updateOtherDay() {
  const key = $('otherDayDate').value;
  const marked = state.otherDays.includes(key);
  $('otherDayStatus').textContent = marked ? 'Este día está marcado en morado.' : 'Este día no está marcado.';
  $('otherDayTraining').value = state.otherTrainingDays.includes(key) ? 'yes' : 'no';
  $('saveOtherDay').textContent = marked ? 'Guardar cambios' : 'Marcar día';
  $('removeOtherDay').hidden = !marked;
}

function openOtherDay() {
  const today = dateKey(new Date());
  $('otherDayDate').value = today;
  $('otherDayDate').max = today;
  updateOtherDay();
  openModal($('otherDayDialog'));
}

const monthLong = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const dayLong = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

function dateKey(date) {
  return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
}

function sessionsByDay() {
  const days = new Map();
  for (const session of state.sessions) {
    const when = new Date(session.iso);
    if (Number.isNaN(when.getTime())) continue;
    const routine = ROUTINE_BY_ID.get(session.routineId)
      || SPLIT.find(item => item.code === session.code);
    if (!routine) continue;
    const key = dateKey(when);
    const records = days.get(key) || [];
    records.push({ routine, session });
    days.set(key, records);
  }
  return days;
}

function renderCalendar() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // lunes es la primera columna
  const totalDays = new Date(year, month + 1, 0).getDate();
  const today = dateKey(new Date());
  const byDay = sessionsByDay();

  $('calendarMonth').textContent = monthLong.format(first);
  const cells = [];
  const totalCells = Math.ceil((offset + totalDays) / 7) * 7;

  for (let index = 0; index < totalCells; index += 1) {
    const day = index - offset + 1;
    const date = new Date(year, month, day);
    const outsideMonth = day < 1 || day > totalDays;
    const key = dateKey(date);
    const records = byDay.get(key) || [];
    const other = state.otherDays.includes(key);
    const routineIds = calendarColors(records, other);
    const labels = records.map(record => 'Bloque ' + record.routine.code + ': ' + record.routine.name);
    if (other) labels.push('Otros');
    const classes = ['calendar__day'];
    if (outsideMonth) classes.push('calendar__day--outside');
    if (key === today) classes.push('calendar__day--today');
    if (routineIds.length) classes.push('calendar__day--marked');
    const description = labels.length ? ': ' + labels.join('; ') : ': sin entrenamiento registrado';
    const markers = routineIds.length ? el('span', {
      class: 'calendar__labels' + (routineIds.length > 2 ? ' calendar__labels--dense' : ''),
      'data-count': String(routineIds.length),
      'aria-hidden': 'true'
    }, routineIds.map(id => {
      const routine = ROUTINE_BY_ID.get(id);
      return el('span', {
        class: 'calendar__label calendar__label--' + id,
        title: routine ? 'Bloque ' + routine.code + ' · ' + routine.name : 'Otros'
      },
        el('span', { class: 'calendar__label-code', text: routine ? routine.code + ' · ' : 'O · ' }),
        el('span', { class: 'calendar__label-name', text: routine ? routine.name : 'Otros' })
      );
    })) : null;
    cells.push(el('li', { class: 'calendar__cell' },
      el('button', {
        class: classes.join(' '),
        type: 'button',
        onclick: event => openCalendarDay(key, event.currentTarget),
        'aria-haspopup': 'dialog',
        'aria-current': key === today ? 'date' : null,
        'aria-label': dayLong.format(date) + (outsideMonth ? (day < 1 ? ' · mes anterior' : ' · mes siguiente') : '')
          + description + '. Ver actividades del día'
      },
        el('span', { class: 'calendar__number', text: String(date.getDate()), 'aria-hidden': 'true' }),
        markers
      )
    ));
  }
  $('calendarGrid').replaceChildren(...cells);
}

let calendarDayTrigger = null;

function openCalendarDay(key, trigger) {
  if (!validDayKey(key)) return;
  const dialog = $('calendarDayDialog');
  const records = sessionsByDay().get(key) || [];
  const date = new Date(key + 'T12:00:00');
  const activities = records.map(({ routine, session }) => el('li', {},
    el('button', {
      class: 'day-activity day-activity--' + routine.id, type: 'button',
      onclick: () => dialog.close(session.id)
    },
      el('span', { class: 'day-activity__name', text: 'Bloque ' + routine.code + ' · ' + routine.name }),
      el('span', { class: 'day-activity__hint', text: timeShort.format(new Date(session.iso)) + ' · Ver en el historial' })
    )
  ));
  if (state.otherDays.includes(key)) activities.push(el('li', {},
    el('div', { class: 'day-activity day-activity--others' },
      el('span', { class: 'day-activity__name', text: 'Otros' })
    )
  ));
  $('calendarDayTitle').textContent = dateLong.format(date);
  $('calendarDayList').replaceChildren(...activities);
  $('calendarDayEmpty').hidden = activities.length > 0;
  calendarDayTrigger = trigger;
  dialog.returnValue = '';
  openModal(dialog);
}

let historyHighlightTimer = null;

function clearHistoryHighlight() {
  clearTimeout(historyHighlightTimer);
  historyHighlightTimer = null;
  document.querySelectorAll('.entry--highlight').forEach(entry => entry.classList.remove('entry--highlight'));
}

function openHistoryDay(key, sessionId) {
  historyOrder = 'newest';
  renderHistory();
  selectTab('historial');
  const entries = [...$('historyList').querySelectorAll('.entry')]
    .filter(entry => entry.dataset.day === key && (!sessionId || entry.dataset.sessionId === sessionId));
  if (!entries.length) return;
  entries.forEach(entry => entry.classList.add('entry--highlight'));
  entries[0].focus({ preventScroll: true });
  entries[0].scrollIntoView({ block: 'center', behavior: 'instant' });
  historyHighlightTimer = setTimeout(clearHistoryHighlight, 5000);
}

/* --- Panel de sesión ---------------------------------------------------- */

function renderSessionHead() {
  const routine = ROUTINE_BY_ID.get(state.activeId);
  $('routineTag').textContent = 'Bloque ' + routine.code + ' · ' + routine.focus;
  $('routineTitle').textContent = routine.name;
  $('bibNumber').textContent = pad2(new Set(trainingDays().concat(dateKey(new Date()))).size);

  const today = new Date();
  const time = $('todayDate');
  time.dateTime = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
  time.textContent = dateLong.format(today);

  const previous = state.sessions.find(s => s.routineId === routine.id);
  $('prevHint').textContent = previous
    ? ' · último bloque ' + routine.code + ' ' + relativeDay(previous.iso)
    : ' · primer bloque ' + routine.code;
}

function renderLog() {
  const routineId = state.activeId;
  const rows = exercisesOf(routineId).map((exercise, index) => {
    const values = draftOf(routineId, exercise.id);
    const distanceOnly = exercise.tracksDistance === true;
    const tracksLoad = exercise.tracksLoad !== false;
    const setsOnly = exercise.tracksSetsOnly === true;
    const exerciseName = selectedExerciseName(exercise, values);
    const previous = lastRecordOf(exerciseName, exercise.id, exercise.legacyName);
    const inputId = suffix => 'f-' + routineId + '-' + exercise.id + '-' + suffix;
    const previousHint = previous
      ? el('span', { class: 'ex__last ex__last--record' },
          'Última: ',
          el('b', { text: previousLabel(previous.record, tracksLoad, setsOnly, distanceOnly) }),
          ' · ' + relativeDay(previous.iso))
      : el('span', { class: 'ex__last', text: 'Sin registro previo' });

    const nameBlock = exercise.custom
      ? el('div', { class: 'ex__name' },
          el('input', {
            id: inputId('name'),
            class: 'ex__nameinput', type: 'text', value: exercise.name,
            placeholder: 'Nombre del ejercicio', 'aria-label': 'Nombre del ejercicio',
            dataset: { field: 'name' }
          }),
          el('label', { class: 'ex__variant' },
            el('span', { class: 'sr', text: 'Elegir ya existente' }),
            el('select', {
              id: inputId('savedExercise'),
              'aria-label': 'Elegir ya existente',
              dataset: { field: 'savedExercise' }
            },
              el('option', { value: '', text: 'Elegir ya existente' }),
              personalExerciseGroups().filter(group => group.names.length).map(group =>
                el('optgroup', { label: 'Bloque ' + group.routine.code + ' · ' + group.routine.name },
                  group.names.map(name => el('option', {
                    value: name, text: name, selected: name === exercise.name ? true : null
                  }))
                ))
            )
          ),
          previousHint
        )
      : el('div', { class: 'ex__name' },
          el('span', { class: 'ex__title', text: exercise.name }),
          exercise.equip ? el('span', { class: 'ex__equip', text: exercise.equip }) : null,
          exercise.variants ? el('label', { class: 'ex__variant' },
            el('span', { class: 'sr', text: exercise.variantLabel }),
            el('select', {
              'aria-label': exercise.variantLabel,
              dataset: { field: 'variant' }
            }, exercise.variants.map(variant => el('option', {
              value: variant,
              text: variant.replace(exercise.name + ' ', ''),
              selected: variant === exerciseName ? true : null
            })))
          ) : null,
          previousHint
        );

    const distanceField = distanceOnly ? el('p', { class: 'field field--unit' },
      el('label', { class: 'field__label', for: inputId('distance'), text: 'Distancia' }),
      el('span', { class: 'field__box' },
        el('input', {
          id: inputId('distance'), class: 'input--decimal', type: 'text', inputmode: 'decimal',
          pattern: '[0-9]*[.,]?[0-9]*', autocomplete: 'off',
          value: values.distance || '', placeholder: '—', dataset: { field: 'distance' },
          'aria-label': 'Distancia (' + exercise.distanceUnit + ')'
        }),
        el('span', { class: 'field__unit', text: exercise.distanceUnit, 'aria-hidden': 'true' })
      )
    ) : null;
    const loadField = tracksLoad
      ? el('p', { class: 'field field--unit' },
          el('label', { class: 'field__label', for: inputId('load'), text: 'Carga' }),
          el('span', { class: 'field__box' },
            el('input', {
              id: inputId('load'), class: 'input--decimal', type: 'text', inputmode: 'decimal',
              pattern: '[0-9]*[.,]?[0-9]*', autocomplete: 'off',
              value: values.load, placeholder: '—', dataset: { field: 'load' }
            }),
            el('span', { class: 'field__unit', text: 'kg', 'aria-hidden': 'true' })
          )
        )
      : el('p', { class: 'field' },
          el('span', { class: 'field__label', text: 'Carga' }),
          el('span', { class: 'ex__last', text: 'Peso corporal' })
        );

    return el('li', {
      class: 'ex' + (distanceOnly ? ' ex--distance' : '') + (distanceOnly && tracksLoad ? ' ex--distance-load' : '')
        + (exercise.hideLoad ? ' ex--no-load' : '') + (setsOnly ? ' ex--sets-only' : '')
        + (isRowDone(values, tracksLoad, setsOnly, distanceOnly) ? ' ex--done' : ''),
      dataset: { ex: exercise.id }
    },
      el('span', { class: 'ex__num', text: pad2(index + 1), 'aria-hidden': 'true' }),
      nameBlock,
      el('div', { class: 'ex__fields' },
        distanceOnly ? (tracksLoad ? loadField : distanceField) : setsOnly || exercise.hideLoad ? null : loadField,
        el('p', { class: 'field' },
          el('label', { class: 'field__label', for: inputId('sets'), text: 'Series' }),
          el('input', {
            id: inputId('sets'), type: 'number', inputmode: 'numeric', step: '1', min: '0',
            value: values.sets, placeholder: '—', dataset: { field: 'sets' }
          })
        ),
        distanceOnly && tracksLoad ? distanceField : setsOnly || distanceOnly ? null : el('p', { class: 'field' },
          el('label', { class: 'field__label', for: inputId('reps'), text: 'Reps' }),
          el('input', {
            id: inputId('reps'), type: 'number', inputmode: 'numeric', step: '1', min: '0',
            value: values.reps, placeholder: '—', dataset: { field: 'reps' }
          })
        )
      ),
      el('p', { class: 'field ex__note' },
        el('label', { class: 'field__label', for: inputId('note'), text: setsOnly || distanceOnly ? 'Notas' : 'Nota' }),
        el('input', {
          id: inputId('note'), type: 'text', value: values.note,
          placeholder: exerciseName === FONDOS.name ? 'Reps por serie, p. ej. 10 10 10' : 'Sensaciones, ajustes…',
          dataset: { field: 'note' }
        })
      ),
      el('span', { class: 'ex__tools' },
        exercise.custom
          ? el('button', {
              class: 'iconbtn', type: 'button',
              dataset: { remove: exercise.id },
              title: 'Quitar del bloque'
            },
              el('span', { class: 'sr', text: 'Quitar ' + exercise.name }),
              iconTrash()
            )
          : null
      )
    );
  });

  $('logRows').replaceChildren(...(rows.length ? rows : [
    el('li', { class: 'empty' },
      el('p', { class: 'empty__title', text: 'Sin ejercicios todavía' }),
      el('p', { text: 'Pulsa «Añadir ejercicio» para escribir un nombre o elegir uno de tu historial.' })
    )
  ]));
}

function previousLabel(record, tracksLoad, setsOnly = false, distanceOnly = false) {
  if (distanceOnly || num(record.distance) > 0) {
    const parts = [];
    if (tracksLoad && num(record.load) > 0) parts.push(kg(num(record.load)));
    if (num(record.distance) > 0) {
      const unit = knownExercise(record.name)?.distanceUnit || 'km';
      parts.push(distanceFormat.format(num(record.distance)) + ' ' + unit);
    } else if (num(record.reps) > 0) {
      // Hasta actualizar la copia, los registros antiguos conservan sus reps.
      parts.push(num(record.reps) + ' reps');
    }
    if (num(record.sets) > 0) parts.push(num(record.sets) + ' series');
    return parts.join(' · ') || '—';
  }
  if (setsOnly && num(record.sets) > 0) return num(record.sets) + ' series';
  const parts = [];
  if (tracksLoad && num(record.load) > 0) parts.push(kg(num(record.load)));
  const sets = num(record.sets), reps = num(record.reps);
  if (sets > 0 && reps > 0) parts.push(sets + '×' + reps);
  else if (reps > 0) parts.push(reps + ' reps');
  return parts.join(' · ') || '—';
}

function isRowDone(values, tracksLoad, setsOnly = false, distanceOnly = false) {
  if (distanceOnly) return num(values.distance) > 0 && num(values.sets) > 0 && (!tracksLoad || num(values.load) > 0);
  const sets = num(values.sets), reps = num(values.reps);
  if (setsOnly) return sets > 0;
  if (!(sets > 0 && reps > 0)) return false;
  return tracksLoad ? num(values.load) > 0 : true;
}

function iconTrash() {
  return svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'aria-hidden': 'true', width: '16', height: '16' },
    svg('path', { d: 'M4 7h16M9.5 7V4.8h5V7M6.5 7l1 12.2h9l1-12.2M10.5 10.5v6M13.5 10.5v6' })
  );
}

/* --- Historial ---------------------------------------------------------- */

function iconCopy() {
  return svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', width: '16', height: '16' },
    svg('rect', { x: '8', y: '8', width: '12', height: '12', rx: '2' }),
    svg('path', { d: 'M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4' })
  );
}

/* Plantilla única: usa lo guardado en la sesión, incluidas variantes y extras. */
function sessionCopyText(session) {
  const when = new Date(session.iso);
  const lines = [
    'Registro de Fuerza',
    'Fecha: ' + dateLong.format(when) + ' · ' + timeShort.format(when),
    'Bloque ' + session.code + ' · ' + session.name,
    '',
    'Ejercicios'
  ];
  session.entries.forEach((entry, index) => {
    lines.push((index + 1) + '. ' + entry.name + ' — ' + historyEntryLabel(session, entry));
    if (entry.note) lines.push('   Nota: ' + entry.note);
  });
  if (!session.entries.length) lines.push('Sin ejercicios registrados.');
  if (session.note) lines.push('', 'Sensaciones del entrenamiento:', session.note);
  return lines.join('\n');
}

async function copySession(id) {
  const session = state.sessions.find(item => item.id === id);
  if (!session) return;
  try {
    await navigator.clipboard.writeText(sessionCopyText(session));
    toast('Rutina del ' + dateShort.format(new Date(session.iso)) + ' copiada');
  } catch (e) {
    toast('No se pudo copiar. Permite el acceso al portapapeles y vuelve a intentarlo.');
  }
}

function historySessions(sessions, order) {
  const routine = ROUTINE_BY_ID.get(order);
  const visible = routine ? sessions.filter(session => session.routineId === routine.id) : sessions.slice();
  const direction = order === 'oldest' ? 1 : -1;
  return visible.sort((a, b) => direction * (new Date(a.iso) - new Date(b.iso)));
}

function renderHistory() {
  clearHistoryHighlight();
  const host = $('historyList');
  const routine = ROUTINE_BY_ID.get(historyOrder);
  const sessions = historySessions(state.sessions, historyOrder);
  $('historyDescription').textContent = routine
    ? 'Bloque ' + routine.code + ' · ' + routine.name + ', de la más reciente a la más antigua.'
    : 'Todas las sesiones, de la ' + (historyOrder === 'oldest' ? 'más antigua a la más reciente.' : 'más reciente a la más antigua.');
  $('historyCount').textContent = routine
    ? nf0.format(sessions.length) + ' de ' + nf0.format(state.sessions.length) + ' sesiones'
    : state.sessions.length === 0 ? 'Sin sesiones' : nf0.format(state.sessions.length) + (state.sessions.length === 1 ? ' sesión' : ' sesiones');
  $('historySort').value = historyOrder;
  if (sessions.length === 0) {
    host.replaceChildren(el('div', { class: 'empty' },
      el('p', { class: 'empty__title', text: routine ? 'Todavía no hay sesiones del bloque ' + routine.code : 'Todavía no hay sesiones' }),
      el('p', { text: routine
        ? 'Elige otro bloque o una opción de fecha para ver el resto del historial.'
        : 'Rellena la sesión de hoy y ciérrala: quedará aquí con la carga, las series y las repeticiones de cada ejercicio.' })
    ));
    return;
  }

  const ledger = el('div', { class: 'ledger' }, sessions.map(session => {
    const when = new Date(session.iso);
    return el('article', { class: 'entry', tabindex: '-1', dataset: { day: dateKey(when), sessionId: session.id } },
      el('div', { class: 'entry__head' },
        el('span', { class: 'entry__code', text: session.code, 'aria-hidden': 'true' }),
        el('h3', { class: 'entry__name' },
          session.name,
          el('span', { class: 'entry__date', text: dateShort.format(when) + ' · ' + timeShort.format(when) })
        ),
        el('span', { class: 'entry__tools' },
          el('button', {
            class: 'iconbtn', type: 'button', dataset: { copySession: session.id },
            title: 'Copiar rutina'
          },
            el('span', { class: 'sr', text: 'Copiar la rutina del ' + dateShort.format(when) }),
            iconCopy()
          ),
          el('button', {
            class: 'iconbtn', type: 'button', dataset: { editSession: session.id },
            title: 'Editar sesión'
          },
            el('span', { class: 'sr', text: 'Editar la sesión del ' + dateShort.format(when) }),
            iconPencil()
          ),
          el('button', {
            class: 'iconbtn', type: 'button', dataset: { deleteSession: session.id },
            title: 'Eliminar sesión'
          },
            el('span', { class: 'sr', text: 'Eliminar la sesión del ' + dateShort.format(when) }),
            iconTrash()
          )
        )
      ),
      session.note ? el('div', { class: 'entry__session-note' },
        el('p', { class: 'field__label', text: 'Sensaciones del entrenamiento' }),
        el('p', { class: 'entry__session-text', text: session.note })
      ) : null,
      session.entries.length
        ? el('div', { class: 'entry__body' },
            el('div', { class: 'entry__list' }, session.entries.map(entry => el('div', { class: 'entry__item' },
              el('span', { class: 'entry__item-name' },
                entry.name,
                entry.note ? el('span', { class: 'entry__item-note', text: entry.note }) : null
              ),
              el('span', { class: 'entry__item-load', text: historyEntryLabel(session, entry) })
            )))
          )
        : null
    );
  }));

  host.replaceChildren(ledger);
}

/* --- Progresión: filtros, serie y fichas -------------------------------- */

const PROGRESS_LOAD = {
  label: 'Carga máxima', description: 'Carga máxima por sesión, en kilogramos',
  unit: 'kg', column: 'Carga (kg)', best: 'Mejor carga'
};
const PROGRESS_REPS = {
  label: 'Media de repeticiones por serie', description: 'Media de repeticiones por serie, a partir de las notas',
  unit: 'reps/serie', column: 'Media (reps/serie)', best: 'Mejor media'
};

const progressMetric = name => name === FONDOS.name ? PROGRESS_REPS : PROGRESS_LOAD;

function isFondosEntry(entry) {
  return entry.name.trim() === FONDOS.name;
}

function averageFondosReps(entry) {
  const sets = num(entry.sets);
  if (!Number.isSafeInteger(sets) || sets < 1 || typeof entry.note !== 'string') return null;
  const parts = entry.note.trim().split(/[\s,;/]+/);
  if (parts.length !== sets || !parts.every(part => /^\d+$/.test(part) && Number.isSafeInteger(Number(part)))) return null;
  return parts.reduce((sum, part) => sum + Number(part), 0) / sets;
}

function progressValue(entry) {
  if (isFondosEntry(entry)) return averageFondosReps(entry);
  const load = num(entry.load);
  return load > 0 ? load : null;
}

function progressScheme(row, metric) {
  if (!(row.sets > 0)) return '';
  if (metric === PROGRESS_REPS) return row.sets + (row.sets === 1 ? ' serie' : ' series');
  return row.reps > 0 ? row.sets + '×' + row.reps : '';
}

/* Nombres que aparecen en el historial con un valor de progresión. */
function trackedNames() {
  const seen = new Map();
  for (const session of state.sessions) {
    const recorded = new Set();
    for (const entry of session.entries) {
      const name = entry.name.trim();
      if (progressValue(entry) !== null) recorded.add(name);
    }
    recorded.forEach(name => seen.set(name, (seen.get(name) || 0) + 1));
  }
  return seen;
}

function renderExerciseFilter() {
  const select = $('exerciseFilter');
  const counts = trackedNames();
  const placed = new Set();
  const groups = personalExerciseGroups().map(({ routine, names }) => {
    const options = names.filter(name => name.trim() && !placed.has(name)).map(name => {
        placed.add(name);
        const n = counts.get(name) || 0;
        return el('option', {
          value: name,
          text: name + (n ? ' (' + n + ')' : ' — sin datos'),
          disabled: n === 0 ? true : null
        });
      });
    return el('optgroup', { label: 'Bloque ' + routine.code + ' · ' + routine.name }, options);
  });

  const orphans = [...counts.keys()].filter(name => !placed.has(name));
  if (orphans.length) {
    groups.push(el('optgroup', { label: 'Fuera del ciclo actual' },
      orphans.map(name => el('option', { value: name, text: name + ' (' + counts.get(name) + ')' }))));
  }

  const withData = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  if (!withData.length) {
    select.replaceChildren(el('option', { text: 'Todavía sin ejercicios registrados' }));
    select.disabled = true;
    chartExercise = null;
    return;
  }

  select.replaceChildren(...groups);
  select.disabled = false;
  if (!chartExercise || !counts.has(chartExercise)) {
    const initialExercise = ROUTINE_BY_ID.get('a').exercises.find(exercise => exercise.id === 'a1').name;
    chartExercise = counts.has(initialExercise) ? initialExercise : withData[0][0];
  }
  select.value = chartExercise;
}

function seriesFor(name, limit) {
  const rows = [];
  for (const session of state.sessions) {
    let best = null;
    for (const entry of session.entries) {
      if (entry.name.trim() !== name.trim()) continue;
      const value = progressValue(entry);
      if (value === null) continue;
      if (!best || value > best.value) best = { entry, value };
    }
    if (best) {
      const { entry, value } = best;
      rows.push({
        iso: session.iso,
        value,
        sets: num(entry.sets),
        reps: num(entry.reps),
        note: typeof entry.note === 'string' ? entry.note.trim() : '',
        code: session.code
      });
    }
  }
  rows.reverse();
  return limit > 0 ? rows.slice(-limit) : rows;
}

function renderProgress() {
  renderExerciseFilter();
  const limit = Number($('rangeFilter').value) || 0;
  const name = chartExercise;
  const rows = name ? seriesFor(name, limit) : [];
  const metric = progressMetric(name);

  $('chartTitle').textContent = name || 'Carga máxima';
  $('chartSub').textContent = name
    ? metric.description + (limit ? ' · últimas ' + limit + ' sesiones con registro' : ' · historial completo')
    : 'Kilogramos por sesión';

  const toggle = $('toggleTable');
  toggle.hidden = rows.length === 0;
  if (!rows.length && tableVisible) {
    tableVisible = false;
    $('chartTable').hidden = true;
    toggle.setAttribute('aria-pressed', 'false');
    toggle.textContent = 'Ver tabla';
  }

  drawChart(rows, name);
  renderChartTable(rows, name, metric);
  renderTiles(rows, name, metric);
  renderComparison();
}

function renderTiles(rows, name, metric) {
  const host = $('progressTiles');
  if (!rows.length) { host.replaceChildren(); host.hidden = true; return; }
  host.hidden = false;

  const best = rows.reduce((a, b) => (b.value > a.value ? b : a), rows[0]);
  const last = rows[rows.length - 1];
  const first = rows[0];
  const delta = last.value - first.value;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const word = delta > 0 ? 'Subiendo' : delta < 0 ? 'Bajando' : 'Estable';
  const arrow = delta > 0 ? '▲' : delta < 0 ? '▼' : '■';

  const tile = (label, value, unit, note) => el('div', { class: 'tile' },
    el('dt', { class: 'tile__label', text: label }),
    el('dd', {},
      el('span', { class: 'tile__value' }, value, unit ? el('small', { text: ' ' + unit }) : null),
      el('span', { class: 'tile__note', text: note })
    )
  );

  host.replaceChildren(
    tile(metric.best, nf1.format(best.value), metric.unit, 'Bloque ' + best.code + ' · ' + dateShort.format(new Date(best.iso))),
    tile('Última', nf1.format(last.value), metric.unit, [progressScheme(last, metric), relativeDay(last.iso)].filter(Boolean).join(' · ')),
    el('div', { class: 'tile' },
      el('dt', { class: 'tile__label', text: 'Variación' }),
      el('dd', {},
        el('span', { class: 'tile__value' },
          el('span', { class: 'delta delta--' + direction },
            el('span', { 'aria-hidden': 'true', text: arrow }),
            (delta > 0 ? '+' : '') + nf1.format(delta),
            el('small', { text: ' ' + metric.unit })
          )
        ),
        el('span', { class: 'tile__note', text: word + ' · ' + rows.length + (rows.length === 1 ? ' registro' : ' registros') + ' de ' + name })
      )
    )
  );
}

function renderChartTable(rows, name, metric) {
  const host = $('chartTable');
  if (!rows.length) { host.replaceChildren(); return; }
  host.replaceChildren(el('table', {},
    el('caption', { text: metric.label + ' por sesión · ' + name }),
    el('thead', {}, el('tr', {},
      el('th', { scope: 'col', text: 'Fecha' }),
      el('th', { scope: 'col', text: 'Bloque' }),
      el('th', { scope: 'col', text: metric.column }),
      el('th', { scope: 'col', class: 'chart-table__note', text: 'Notas' })
    )),
    el('tbody', {}, rows.slice().reverse().map(row => el('tr', {},
      el('td', { text: dateShort.format(new Date(row.iso)) }),
      el('td', { text: row.code }),
      el('td', { text: nf1.format(row.value) }),
      el('td', { class: 'chart-table__note', text: row.note || 'Sin notas' })
    )))
  ));
}

/* --- El gráfico: una serie, dibujada a mano en SVG ---------------------- */

const CHART = { height: 268, top: 26, right: 58, bottom: 34, left: 48 };
let chartRows = [];
let chartName = '';
let activeIndex = -1;

function niceScale(min, max, count) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { ticks: [0, 1], lo: 0, hi: 1 };
  if (min === max) { min = Math.max(0, min - 5); max = max + 5; }
  const rough = (max - min) / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalised = rough / magnitude;
  const step = (normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 2.5 ? 2.5 : normalised <= 5 ? 5 : 10) * magnitude;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 1000; v += step) ticks.push(Number(v.toFixed(4)));
  return { ticks, lo, hi };
}

function drawChart(rows, name) {
  chartRows = rows;
  chartName = name || '';
  activeIndex = -1;
  paintChart();
}

function paintChart() {
  const host = $('chart');
  const rows = chartRows;
  const metric = progressMetric(chartName);

  if (!rows.length) {
    host.replaceChildren(el('div', { class: 'empty' },
      el('p', { class: 'empty__title', text: 'Sin datos de progresión' }),
      el('p', { text: 'Cierra una sesión con una carga registrada o con las repeticiones por serie de Fondos anotadas en Notas.' })
    ));
    return;
  }

  const width = Math.max(320, host.clientWidth || 640);
  const height = CHART.height;
  const right = metric === PROGRESS_REPS ? 94 : CHART.right;
  const plotW = width - CHART.left - right;
  const plotH = height - CHART.top - CHART.bottom;

  const values = rows.map(r => r.value);
  const scale = niceScale(Math.min(...values), Math.max(...values), 4);
  const x = i => CHART.left + (rows.length === 1 ? plotW / 2 : (plotW * i) / (rows.length - 1));
  const y = v => CHART.top + plotH - ((v - scale.lo) / (scale.hi - scale.lo || 1)) * plotH;

  const frame = svg('svg', {
    viewBox: '0 0 ' + width + ' ' + height,
    width: width,
    height: height,
    role: 'img',
    tabindex: '0',
    'aria-label': chartSummary()
  });

  // Retícula y escala vertical
  for (const tick of scale.ticks) {
    frame.append(svg('line', { class: 'grid', x1: CHART.left, x2: width - right, y1: y(tick), y2: y(tick) }));
    frame.append(svg('text', {
      class: 'axis-label', x: CHART.left - 10, y: y(tick) + 4, 'text-anchor': 'end',
      text: nf1.format(tick)
    }));
  }

  // Escala horizontal: una etiqueta cada n sesiones, para que no se solapen
  const step = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor(plotW / 74))));
  rows.forEach((row, i) => {
    if (i % step !== 0 && i !== rows.length - 1) return;
    frame.append(svg('text', {
      class: 'axis-label', x: x(i), y: height - CHART.bottom + 20, 'text-anchor': 'middle',
      text: dateMid.format(new Date(row.iso)).replace('.', '')
    }));
  });

  // Relleno y línea
  if (rows.length > 1) {
    const line = rows.map((r, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(r.value)).join(' ');
    frame.append(svg('path', {
      class: 'area',
      d: line + ' L' + x(rows.length - 1) + ' ' + (CHART.top + plotH) + ' L' + x(0) + ' ' + (CHART.top + plotH) + ' Z'
    }));
    frame.append(svg('path', { class: 'line', d: line }));
  }

  rows.forEach((row, i) => {
    frame.append(svg('circle', { class: 'dot', cx: x(i), cy: y(row.value), r: 4 }));
  });

  // Etiquetas directas: el último valor y el máximo, si no coinciden
  const lastIndex = rows.length - 1;
  const maxIndex = values.indexOf(Math.max(...values));
  frame.append(svg('text', {
    class: 'value-label', x: x(lastIndex) + 10, y: y(rows[lastIndex].value) + 4, 'text-anchor': 'start',
    text: nf1.format(rows[lastIndex].value) + ' ' + metric.unit
  }));
  // El máximo solo se rotula si aporta algo: ni repetido ni pegado al último.
  if (maxIndex !== lastIndex
      && values[maxIndex] !== values[lastIndex]
      && Math.abs(x(maxIndex) - x(lastIndex)) > 56) {
    frame.append(svg('text', {
      class: 'value-label', x: x(maxIndex), y: y(rows[maxIndex].value) - 12, 'text-anchor': 'middle',
      text: nf1.format(rows[maxIndex].value) + ' ' + metric.unit
    }));
  }

  // Capa de interacción: la vertical busca la sesión más cercana
  const crosshair = svg('line', { class: 'crosshair', x1: 0, x2: 0, y1: CHART.top, y2: CHART.top + plotH, opacity: '0' });
  const marker = svg('circle', { class: 'dot dot--active', cx: 0, cy: 0, r: 6, opacity: '0' });
  frame.append(crosshair, marker);

  const hit = svg('rect', {
    class: 'hit', x: CHART.left - 12, y: CHART.top, width: plotW + 24, height: plotH, fill: 'transparent'
  });
  frame.append(hit);

  const tip = el('div', { class: 'chart__tip', hidden: true });
  host.replaceChildren(frame, tip);

  function show(index) {
    if (index < 0 || index >= rows.length) return;
    activeIndex = index;
    const row = rows[index];
    const px = x(index), py = y(row.value);
    crosshair.setAttribute('x1', px);
    crosshair.setAttribute('x2', px);
    crosshair.setAttribute('opacity', '1');
    marker.setAttribute('cx', px);
    marker.setAttribute('cy', py);
    marker.setAttribute('opacity', '1');

    tip.replaceChildren(
      el('p', { class: 'chart__tip-value' }, nf1.format(row.value), el('span', { text: ' ' + metric.unit })),
      el('p', { class: 'chart__tip-date', text: [dateShort.format(new Date(row.iso)), progressScheme(row, metric)].filter(Boolean).join(' · ') }),
      el('p', { class: 'chart__tip-series' }, el('span', { class: 'chart__tip-key' }), chartName)
    );
    tip.hidden = false;
    const ratio = host.clientWidth / width;
    tip.style.left = Math.min(Math.max(px * ratio, 76), host.clientWidth - 76) + 'px';
    tip.style.top = (py * ratio - 14) + 'px';
  }

  function hide() {
    activeIndex = -1;
    crosshair.setAttribute('opacity', '0');
    marker.setAttribute('opacity', '0');
    tip.hidden = true;
  }

  function nearest(clientX) {
    const box = frame.getBoundingClientRect();
    const local = ((clientX - box.left) / box.width) * width;
    let best = 0, bestDistance = Infinity;
    rows.forEach((row, i) => {
      const distance = Math.abs(x(i) - local);
      if (distance < bestDistance) { bestDistance = distance; best = i; }
    });
    return best;
  }

  hit.addEventListener('pointermove', event => show(nearest(event.clientX)));
  hit.addEventListener('pointerdown', event => show(nearest(event.clientX)));
  hit.addEventListener('pointerleave', hide);
  frame.addEventListener('blur', hide);
  frame.addEventListener('focus', () => show(activeIndex < 0 ? rows.length - 1 : activeIndex));
  frame.addEventListener('keydown', event => {
    const keys = { ArrowLeft: -1, ArrowRight: 1 };
    if (event.key in keys) {
      event.preventDefault();
      show(Math.min(rows.length - 1, Math.max(0, (activeIndex < 0 ? rows.length - 1 : activeIndex) + keys[event.key])));
    } else if (event.key === 'Home') { event.preventDefault(); show(0); }
    else if (event.key === 'End') { event.preventDefault(); show(rows.length - 1); }
    else if (event.key === 'Escape') hide();
  });
}

function chartSummary() {
  if (!chartRows.length) return 'Sin datos';
  const values = chartRows.map(r => r.value);
  const metric = progressMetric(chartName);
  const format = value => nf1.format(value) + ' ' + metric.unit;
  return metric.label + ' de ' + chartName + ' en ' + chartRows.length + ' sesiones: de '
    + format(values[0]) + ' a ' + format(values[values.length - 1])
    + ', máximo ' + format(Math.max(...values)) + '. La tabla equivalente está bajo el botón «Ver tabla».';
}

/* --- Comparación de sesiones ------------------------------------------- */

const COMPARISON = { height: 268, top: 26, right: 24, bottom: 38, left: 48 };
let comparisonRows = [];
let comparisonSessions = [];

function comparisonSessionsFor(routineId) {
  return state.sessions.filter(session => session.routineId === routineId);
}

function comparisonSessionLabel(session) {
  return dateShort.format(new Date(session.iso)) + ' · ' + timeShort.format(new Date(session.iso));
}

function syncComparisonFilters() {
  const sessions = comparisonSessionsFor(comparisonRoutineId);
  const valid = new Set(sessions.map(session => session.id));
  comparisonSessionIds = comparisonSessionIds.map((id, index) => {
    if (valid.has(id)) return id;
    return comparisonNeedsDefaults && sessions[index] ? sessions[index].id : '';
  });
  comparisonNeedsDefaults = false;

  for (let index = 0; index < 3; index += 1) {
    const select = $('comparisonSession' + (index + 1));
    const options = [el('option', { value: '', text: sessions.length ? 'No comparar' : 'Sin sesiones en este bloque' })];
    sessions.forEach(session => options.push(el('option', {
      value: session.id,
      text: comparisonSessionLabel(session)
    })));
    select.replaceChildren(...options);
    select.value = comparisonSessionIds[index];
    select.disabled = sessions.length === 0;
  }
}

function comparisonData(sessions) {
  // El nombre une registros de cualquier bloque; las variantes siguen separadas.
  const keyOf = entry => entry.name.trim();
  const references = new Map();
  const entriesBySession = sessions.map(session => {
    const entries = new Map();
    session.entries.forEach(entry => {
      const key = keyOf(entry, session);
      if (!references.has(key)) references.set(key, entry);
      const score = item => progressValue(item) ?? (isAbdominalEntry(session, item) ? num(item.sets) : num(item.distance) || num(item.reps));
      if (!entries.has(key) || score(entry) > score(entries.get(key))) entries.set(key, entry);
    });
    return entries;
  });
  return [...references].map(([key, reference]) => {
    return {
      name: reference.name,
      values: sessions.map((session, index) => {
        const entry = entriesBySession[index].get(key);
        if (!entry) return null;
        if (isFondosEntry(entry)) {
          const value = averageFondosReps(entry);
          return value === null ? null : { value, unit: PROGRESS_REPS.unit, sets: num(entry.sets) };
        }
        const load = num(entry.load);
        const reps = num(entry.reps);
        const distance = num(entry.distance);
        const distanceUnit = knownExercise(entry.name)?.distanceUnit || 'km';
        const setsOnly = isAbdominalEntry(session, entry) && num(entry.sets) > 0;
        return {
          value: setsOnly ? num(entry.sets) : (load > 0 ? load : distance > 0 ? distance : reps),
          unit: setsOnly ? 'series' : (load > 0 ? 'kg' : distance > 0 ? distanceUnit : 'reps'),
          load,
          sets: num(entry.sets),
          reps,
          distance,
          distanceUnit
        };
      })
    };
  });
}

function renderComparison() {
  if (!ROUTINE_BY_ID.has(comparisonRoutineId)) comparisonRoutineId = SPLIT[0].id;
  $('comparisonBlock').value = comparisonRoutineId;
  syncComparisonFilters();

  const byId = new Map(state.sessions.map(session => [session.id, session]));
  comparisonSessions = comparisonSessionIds.map(id => byId.get(id)).filter(Boolean);
  comparisonRows = comparisonData(comparisonSessions);
  const routine = ROUTINE_BY_ID.get(comparisonRoutineId);

  $('comparisonChartTitle').textContent = 'Comparación del bloque ' + routine.code;
  $('comparisonChartSub').textContent = comparisonSessions.length
    ? comparisonSessions.length + (comparisonSessions.length === 1 ? ' sesión elegida' : ' sesiones elegidas') + ' · peso por ejercicio'
    : 'Elige al menos una sesión para empezar a comparar.';

  renderComparisonLegend();
  paintComparisonChart();
  renderComparisonTable();
}

function renderComparisonLegend() {
  const host = $('comparisonLegend');
  host.dataset.routine = comparisonRoutineId;
  if (!comparisonSessions.length) { host.replaceChildren(); return; }
  host.replaceChildren(...comparisonSessions.map((session, index) => el('span', { class: 'comparison-legend__item' },
    el('i', { class: 'comparison-series comparison-series--' + (index + 1), 'aria-hidden': 'true' }),
    dateShort.format(new Date(session.iso))
  )));
}

function paintComparisonChart() {
  const host = $('comparisonChart');
  host.dataset.routine = comparisonRoutineId;
  const rows = comparisonRows;
  const loads = rows.flatMap(row => row.values.filter(item => item && item.load > 0).map(item => item.load));
  if (!comparisonSessions.length || !rows.length) {
    host.replaceChildren(el('div', { class: 'empty' },
      el('p', { class: 'empty__title', text: comparisonSessions.length ? 'Sin valores para comparar' : 'Sin sesiones elegidas' }),
      el('p', { text: comparisonSessions.length
        ? 'Las sesiones elegidas no tienen pesos registrados.'
        : 'Selecciona uno o más días en los desplegables superiores.' })
    ));
    return;
  }

  if (!loads.length) {
    host.replaceChildren(el('div', { class: 'empty' },
      el('p', { class: 'empty__title', text: 'Sin pesos para comparar' }),
      el('p', { text: 'Los ejercicios sin carga siguen disponibles en la tabla inferior.' })
    ));
    return;
  }

  const compact = (host.clientWidth || 720) < 520;
  const frameSize = compact
    ? { height: 210, top: 18, right: 10, bottom: 30, left: 36 }
    : COMPARISON;
  const width = Math.max(compact ? 280 : 560, host.clientWidth || 720);
  const height = frameSize.height;
  const plotW = width - frameSize.left - frameSize.right;
  const plotH = height - frameSize.top - frameSize.bottom;
  const scale = niceScale(Math.min(...loads), Math.max(...loads), 4);
  const x = index => frameSize.left + (rows.length === 1 ? plotW / 2 : (plotW * index) / (rows.length - 1));
  const y = value => frameSize.top + plotH - ((value - scale.lo) / (scale.hi - scale.lo || 1)) * plotH;

  const frame = svg('svg', {
    viewBox: '0 0 ' + width + ' ' + height,
    width,
    height,
    role: 'img',
    'aria-label': 'Comparación de pesos de ' + comparisonSessions.length + ' sesiones del bloque ' + ROUTINE_BY_ID.get(comparisonRoutineId).code + '. Cada punto representa un ejercicio en el orden de la sesión. La tabla equivalente aparece debajo.'
  });

  scale.ticks.forEach(tick => {
    frame.append(svg('line', { class: 'grid', x1: frameSize.left, x2: width - frameSize.right, y1: y(tick), y2: y(tick) }));
    frame.append(svg('text', { class: 'axis-label', x: frameSize.left - 7, y: y(tick) + 4, 'text-anchor': 'end', text: nf1.format(tick) }));
  });

  rows.forEach((row, index) => {
    frame.append(svg('text', {
      class: 'axis-label', x: x(index), y: height - frameSize.bottom + 18, 'text-anchor': 'middle',
      text: String(index + 1)
    }));
  });

  comparisonSessions.forEach((session, sessionIndex) => {
    const points = rows.map((row, rowIndex) => {
      const item = row.values[sessionIndex];
      return item && item.load > 0 ? { item, row, rowIndex } : null;
    }).filter(Boolean);
    if (points.length > 1) {
      frame.append(svg('path', {
        class: 'comparison-line comparison-line--' + (sessionIndex + 1),
        d: points.map((point, index) => (index ? 'L' : 'M') + x(point.rowIndex) + ' ' + y(point.item.load)).join(' ')
      }));
    }
    points.forEach(point => frame.append(svg('circle', {
      class: 'comparison-dot comparison-dot--' + (sessionIndex + 1),
      cx: x(point.rowIndex),
      cy: y(point.item.load),
      r: 4
    }, svg('title', { text: 'Ejercicio ' + (point.rowIndex + 1) + ' · ' + dateShort.format(new Date(session.iso)) + ': ' + nf1.format(point.item.load) + ' kg' }))));
  });
  host.replaceChildren(frame);
}

function comparisonCell(item) {
  if (!item) return '—';
  if (item.distance > 0) {
    const parts = [];
    if (item.load > 0) parts.push(kg(item.load));
    parts.push(distanceFormat.format(item.distance) + ' ' + item.distanceUnit);
    if (item.sets > 0) parts.push(item.sets + ' series');
    return parts.join(' · ');
  }
  if (item.unit === PROGRESS_REPS.unit) {
    return nf1.format(item.value) + ' ' + item.unit + ' · ' + progressScheme(item, PROGRESS_REPS);
  }
  if (item.load > 0) {
    return nf1.format(item.load) + ' kg' + (item.sets > 0 && item.reps > 0 ? ' · ' + item.sets + '×' + item.reps : '');
  }
  return item.reps > 0 ? item.reps + ' reps' + (item.sets > 0 ? ' · ' + item.sets + ' series' : '')
    : (item.sets > 0 ? item.sets + ' series' : '—');
}

function renderComparisonTable() {
  const host = $('comparisonTable');
  if (!comparisonSessions.length || !comparisonRows.length) { host.replaceChildren(); return; }
  host.replaceChildren(el('table', {},
    el('caption', { text: 'Detalle de las sesiones comparadas' }),
    el('thead', {}, el('tr', {},
      el('th', { scope: 'col', text: 'Ejercicio' }),
      comparisonSessions.map(session => el('th', { scope: 'col', text: dateShort.format(new Date(session.iso)) }))
    )),
    el('tbody', {}, comparisonRows.map(row => el('tr', {},
      el('th', { scope: 'row', text: row.name }),
      row.values.map(item => el('td', { text: comparisonCell(item) }))
    )))
  ));
}

/* --- Avisos y confirmaciones -------------------------------------------- */

let toastTimer = null;

function toast(message, highlight) {
  const node = $('toast');
  node.textContent = message;
  node.classList.toggle('toast--record', !!highlight);
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 2600);
}

function confirmAction(title, text, confirmLabel, withSessionNote = false) {
  const dialog = $('confirmDialog');
  $('dialogField').hidden = true;
  $('dialogSessionNoteField').hidden = !withSessionNote;
  $('dialogSessionNote').value = '';
  $('dialogTitle').textContent = title;
  $('dialogText').textContent = text;
  $('dialogConfirm').textContent = confirmLabel;
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      $('dialogSessionNoteField').hidden = true;
      resolve(dialog.returnValue === 'ok');
    }, { once: true });
    dialog.returnValue = 'cancel';
    openModal(dialog);
    $('dialogConfirm').focus();
  });
}

/* Igual que confirmAction, pero con un campo de texto. Devuelve null si se cancela. */
function promptAction(title, text, confirmLabel, value) {
  const dialog = $('confirmDialog');
  $('dialogSessionNoteField').hidden = true;
  const input = $('dialogInput');
  $('dialogTitle').textContent = title;
  $('dialogText').textContent = text;
  $('dialogConfirm').textContent = confirmLabel;
  $('dialogField').hidden = false;
  input.value = value || '';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      $('dialogField').hidden = true;
      resolve(dialog.returnValue === 'ok' ? input.value : null);
    }, { once: true });
    dialog.returnValue = 'cancel';
    openModal(dialog);
    input.focus();
    input.select();
  });
}

/* --- Acciones ----------------------------------------------------------- */

function selectRoutine(routineId) {
  if (!ROUTINE_BY_ID.has(routineId) || routineId === state.activeId) return;
  state.activeId = routineId;
  save(true);
  applyRoutineAccent();
  renderSplit();
  renderSessionHead();
  renderLog();
}

function updateDraft(exerciseId, field, value) {
  const routineId = state.activeId;
  if (!state.draft[routineId]) state.draft[routineId] = {};
  const row = state.draft[routineId][exerciseId] || { load: '', sets: '', reps: '', note: '' };
  row[field] = value;
  state.draft[routineId][exerciseId] = row;
  save();
}

async function changeDraftVariant(exerciseId, variant) {
  const log = state;
  const routineId = state.activeId;
  const exercise = exercisesOf(routineId).find(item => item.id === exerciseId);
  if (!exercise || !exercise.variants || !exercise.variants.includes(variant)) return;
  const values = draftOf(routineId, exerciseId);
  if (selectedExerciseName(exercise, values) === variant) return;
  const written = ['load', 'sets', 'reps', 'note'].some(field => String(values[field] ?? '').trim() !== '');
  if (written) {
    const ok = await confirmAction('Cambiar variante',
      'Se vacían la carga, las series, las repeticiones y la nota de este ejercicio para registrar «' + variant + '».',
      'Cambiar y vaciar');
    if (!ok) return;
  }
  if (state !== log || state.activeId !== routineId) return;
  if (!state.draft[routineId]) state.draft[routineId] = {};
  state.draft[routineId][exerciseId] = { load: '', sets: '', reps: '', note: '', variant };
  save();
}

function renameExtra(exerciseId, value) {
  const list = state.extra[state.activeId] || [];
  const found = list.find(e => e.id === exerciseId);
  if (found) { found.name = value; save(); }
}

function addExtraExercise() {
  const routineId = state.activeId;
  if (!state.extra[routineId]) state.extra[routineId] = [];
  const id = 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  state.extra[routineId].push({ id, name: '' });
  save(true);
  renderLog();
  const input = $('logRows').querySelector('[data-ex="' + id + '"] .ex__nameinput');
  if (input) input.focus();
}

async function removeExtraExercise(exerciseId) {
  const list = state.extra[state.activeId] || [];
  const found = list.find(e => e.id === exerciseId);
  const label = found && found.name ? '«' + found.name + '»' : 'este ejercicio';
  const ok = await confirmAction('Quitar ejercicio',
    'Se quita ' + label + ' del bloque y se borra lo que hayas anotado hoy. Las sesiones ya cerradas no se tocan.',
    'Quitar');
  if (!ok) return;
  state.extra[state.activeId] = list.filter(e => e.id !== exerciseId);
  if (state.draft[state.activeId]) delete state.draft[state.activeId][exerciseId];
  save(true);
  renderLog();
  toast('Ejercicio quitado del bloque');
}

async function completeSession() {
  const routine = ROUTINE_BY_ID.get(state.activeId);
  const entries = [];

  for (const exercise of exercisesOf(routine.id)) {
    const values = draftOf(routine.id, exercise.id);
    const load = num(values.load), sets = num(values.sets), reps = num(values.reps);
    const name = (selectedExerciseName(exercise, values) || '').trim();
    const setsOnly = exercise.tracksSetsOnly === true;
    const distanceOnly = exercise.tracksDistance === true;
    if (!name) continue;
    // En cualquier bloque, el título de un extra basta para guardarlo.
    const hasValues = num(values.distance) > 0 || sets > 0 || values.note || (!setsOnly && (load > 0 || reps > 0));
    if (!exercise.custom && !hasValues) continue;
    entries.push({
      exerciseId: exercise.historyId || exercise.id,
      name,
      equip: exercise.equip || '',
      load: setsOnly || exercise.tracksLoad === false ? '' : (load === '' ? '' : load),
      sets: sets === '' ? '' : sets,
      reps: distanceOnly || setsOnly ? '' : (reps === '' ? '' : reps),
      ...(distanceOnly ? { distance: num(values.distance) } : {}),
      note: String(values.note || '').trim()
    });
  }

  if (!entries.length) {
    toast('Anota al menos un ejercicio antes de cerrar');
    return;
  }

  const ok = await confirmAction('Terminar entrenamiento',
    'Se guardan ' + entries.length + (entries.length === 1 ? ' ejercicio' : ' ejercicios')
    + ' en el historial. Después se abrirá el bloque que todavía no has registrado o llevas más tiempo sin entrenar.',
    'Terminar entrenamiento', true);
  if (!ok) return;

  const records = entries.filter(entry => {
    const load = num(entry.load);
    if (!(load > 0)) return false;
    const previousBest = Math.max(0, ...state.sessions.flatMap(session =>
      session.entries.filter(item => item.name === entry.name).map(item => num(item.load) || 0)));
    return load > previousBest;
  });
  const now = new Date();
  state.sessions.unshift({
    id: 's' + now.getTime().toString(36),
    iso: now.toISOString(),
    routineId: routine.id,
    code: routine.code,
    name: routine.name,
    note: $('dialogSessionNote').value.trim().slice(0, 2000),
    entries,
    volume: volumeOf(entries)
  });

  delete state.draft[routine.id];
  const next = recommendedRoutine();
  state.nextId = next.id;
  state.activeId = next.id;

  save(true);
  renderAll();
  if (records.length) {
    toast('Nueva mejor marca · ' + records.map(record => record.name + ' ' + kg(num(record.load))).join(' · '), true);
  } else {
    toast('Entrenamiento terminado · recomendado: bloque ' + next.code + ' · ' + next.name);
  }
}

/* Rellena el bloque con lo que se hizo la última vez: en el gimnasio se parte
   de ahí y se ajusta, no de una hoja en blanco. */
async function repeatLast() {
  const routineId = state.activeId;
  const previous = state.sessions.find(s => s.routineId === routineId);
  if (!previous) {
    toast('Todavía no hay una sesión anterior de este bloque');
    return;
  }

  const current = state.draft[routineId] || {};
  const written = Object.values(current).some(row => row.distance || row.load || row.sets || row.reps || row.note);
  if (written) {
    const ok = await confirmAction('Copiar la última sesión',
      'Se sustituye lo anotado hoy en este bloque por los valores del '
      + dateShort.format(new Date(previous.iso)) + '.',
      'Copiar');
    if (!ok) return;
  }

  const unused = previous.entries.slice();
  const draft = {};
  for (const exercise of exercisesOf(routineId)) {
    let hitIndex = unused.findIndex(entry => entry.exerciseId === exercise.id);
    if (hitIndex < 0 && exercise.variants) hitIndex = unused.findIndex(entry => exercise.variants.includes(entry.name));
    if (hitIndex < 0) hitIndex = unused.findIndex(entry => entry.name === exercise.name || entry.name === exercise.legacyName);
    const hit = hitIndex >= 0 ? unused.splice(hitIndex, 1)[0] : null;
    if (!hit) continue;
    draft[exercise.id] = {
      ...(hit.distance !== undefined ? { distance: String(hit.distance) } : {}),
      load: hit.load === '' ? '' : String(hit.load),
      sets: hit.sets === '' ? '' : String(hit.sets),
      reps: hit.reps === '' ? '' : String(hit.reps),
      note: '',    // las notas son de aquel día, no de hoy
      variant: exercise.variants && exercise.variants.includes(hit.name) ? hit.name : (exercise.defaultVariant || '')
    };
  }

  state.draft[routineId] = draft;
  saveNow();
  renderLog();
  toast('Copiada la sesión del ' + dateShort.format(new Date(previous.iso)));
}

async function clearDraft() {
  const routine = ROUTINE_BY_ID.get(state.activeId);
  const ok = await confirmAction('Vaciar el bloque ' + routine.code,
    'Se borra lo anotado hoy en «' + routine.name + '». El historial no cambia.',
    'Vaciar');
  if (!ok) return;
  delete state.draft[routine.id];
  save(true);
  renderLog();
  toast('Bloque vaciado');
}

async function deleteSession(id) {
  const session = state.sessions.find(s => s.id === id);
  if (!session) return;
  const ok = await confirmAction('Eliminar sesión',
    'Se elimina la sesión de ' + session.name + ' del ' + dateShort.format(new Date(session.iso)) + '. No se puede deshacer.',
    'Eliminar');
  if (!ok) return;
  state.sessions = state.sessions.filter(s => s.id !== id);
  save(true);
  renderAll();
  toast('Sesión eliminada');
}

function editNumberField(label, field, value) {
  return el('label', { class: 'field' },
    el('span', { class: 'field__label', text: label }),
    el('input', {
      type: ['load', 'distance'].includes(field) ? 'text' : 'number', inputmode: ['load', 'distance'].includes(field) ? 'decimal' : 'numeric',
      class: ['load', 'distance'].includes(field) ? 'input--decimal' : null,
      pattern: ['load', 'distance'].includes(field) ? '[0-9]*[.,]?[0-9]*' : null,
      step: ['load', 'distance'].includes(field) ? null : '1', min: ['load', 'distance'].includes(field) ? null : '0', value,
      dataset: { editField: field }
    })
  );
}

function editSession(id) {
  const session = state.sessions.find(item => item.id === id);
  if (!session) return;
  const dialog = $('editSessionDialog');
  dialog.dataset.sessionId = id;
  $('editSessionText').textContent = session.name + ' · ' + dateShort.format(new Date(session.iso));
  $('editSessionNote').value = session.note || '';
  $('editSessionEntries').replaceChildren(...session.entries.map((entry, index) => {
    const setsOnly = isAbdominalEntry(session, entry);
    const exercise = knownExercise(entry.name);
    const distanceOnly = exercise?.tracksDistance === true;
    const tracksLoad = exercise?.tracksLoad !== false;
    return el('fieldset', { class: 'edit-session__entry', dataset: { editEntry: String(index) } },
      el('legend', { class: 'edit-session__name', text: entry.name }),
      el('div', { class: 'edit-session__fields' + ((distanceOnly && !tracksLoad) || exercise?.hideLoad ? ' edit-session__fields--distance' : '') },
        distanceOnly && !tracksLoad ? editNumberField('Distancia (' + exercise.distanceUnit + ')', 'distance', entry.distance || '')
          : setsOnly || exercise?.hideLoad ? null : editNumberField('Carga (kg)', 'load', entry.load),
        editNumberField('Series', 'sets', entry.sets),
        distanceOnly && tracksLoad ? editNumberField('Distancia (' + exercise.distanceUnit + ')', 'distance', entry.distance || '')
          : setsOnly || distanceOnly ? null : editNumberField('Repeticiones', 'reps', entry.reps),
        el('label', { class: 'field edit-session__note' },
          el('span', { class: 'field__label', text: 'Nota' }),
          el('input', { type: 'text', value: entry.note || '', dataset: { editField: 'note' } })
        )
      )
    );
  }));
  openModal(dialog);
  const first = dialog.querySelector('input');
  if (first) first.focus();
}

function saveEditedSession(event) {
  event.preventDefault();
  const dialog = $('editSessionDialog');
  const session = state.sessions.find(item => item.id === dialog.dataset.sessionId);
  if (!session) { dialog.close(); return; }
  session.note = $('editSessionNote').value.trim().slice(0, 2000);
  dialog.querySelectorAll('[data-edit-entry]').forEach(row => {
    const entry = session.entries[Number(row.dataset.editEntry)];
    if (!entry) return;
    row.querySelectorAll('[data-edit-field]').forEach(input => {
      const field = input.dataset.editField;
      entry[field] = field === 'note' ? input.value.trim() : num(input.value);
    });
    const exercise = knownExercise(entry.name);
    if (exercise?.tracksDistance && num(entry.distance) > 0) {
      entry.reps = '';
    }
    if (isAbdominalEntry(session, entry) || exercise?.tracksLoad === false) {
      entry.load = '';
    }
  });
  session.volume = volumeOf(session.entries);
  save(true);
  dialog.close();
  renderAll();
  toast('Sesión actualizada');
}

function exportData() {
  const payload = {
    app: 'registro-de-fuerza',
    version: store.version,
    exportedAt: new Date().toISOString(),
    store
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = el('a', {
    href: url,
    download: 'registro-fuerza-' + new Date().toISOString().slice(0, 10) + '.json'
  });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Copia descargada');
}

async function importData(file) {
  let payload;
  try {
    payload = JSON.parse(await file.text());
  } catch (e) {
    toast('El archivo no es una copia válida');
    return;
  }

  const incoming = payload && (payload.store || payload.state) ? (payload.store || payload.state) : payload;
  if (!incoming || typeof incoming !== 'object') {
    toast('El archivo no es una copia válida');
    return;
  }

  // Copia completa (todos los atletas)
  if (Array.isArray(incoming.users)) {
    if (!validStoreCopy(incoming)) { toast('El archivo no es una copia válida'); return; }
    const restored = Object.assign(emptyStore(), incoming, { version: 7, logs: {} });
    restored.users.forEach(user => { restored.logs[user.id] = normaliseLog(incoming.logs[user.id]); });
    const ok = await confirmAction('Restaurar copia',
      'La copia trae ' + incoming.users.length + (incoming.users.length === 1 ? ' atleta' : ' atletas')
      + ' y sustituye todo lo guardado en este dispositivo.',
      'Restaurar');
    if (!ok) return;
    // Si Safari no permite escribir, el registro anterior sigue intacto.
    try { localStorage.setItem(STORE_KEY, JSON.stringify(restored)); }
    catch (e) { toast('No se pudo restaurar: almacenamiento no disponible'); return; }
    clearTimeout(saveTimer);
    saveTimer = null;
    store = restored;
    leaveUser();
    toast('Copia restaurada');
    return;
  }

  // Copia antigua: un único registro, que entra en el atleta abierto
  if (Array.isArray(incoming.sessions)) {
    if (!validLogCopy(incoming)) { toast('El archivo no es una copia válida'); return; }
    if (!currentUser) { toast('Abre un atleta antes de restaurar'); return; }
    const ok = await confirmAction('Restaurar copia',
      'La copia trae ' + incoming.sessions.length + (incoming.sessions.length === 1 ? ' sesión' : ' sesiones')
      + ' y sustituye el registro de ' + currentUser.name + '.',
      'Restaurar');
    if (!ok) return;
    const restored = normaliseLog(incoming);
    const restoredStore = Object.assign({}, store, { logs: Object.assign({}, store.logs, { [currentUser.id]: restored }) });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(restoredStore)); }
    catch (e) { toast('No se pudo restaurar: almacenamiento no disponible'); return; }
    clearTimeout(saveTimer);
    saveTimer = null;
    state = restored;
    store = restoredStore;
    chartExercise = null;
    comparisonSessionIds = ['', '', ''];
    comparisonNeedsDefaults = true;
    renderAll();
    toast('Copia restaurada');
    return;
  }

  toast('El archivo no contiene sesiones');
}

/* --- Selector de atleta ------------------------------------------------- */

function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function summaryOf(userId) {
  const log = store.logs[userId];
  if (!log || !log.sessions.length) return 'Sin entrenamientos todavía';
  const count = trainingDays(log.sessions).length;
  return nf0.format(count) + (count === 1 ? ' entrenamiento · ' : ' entrenamientos · ') + relativeDay(log.sessions[0].iso);
}

function renderProfiles() {
  const list = $('profileList');
  list.replaceChildren(...store.users.map(user => {
    const card = el('li', { class: 'profiles__item' },
      el('button', {
        class: 'profile' + (managing ? ' profile--managing' : ''),
        type: 'button',
        dataset: { user: user.id },
        disabled: managing ? true : null
      },
        el('span', { class: 'profile__mark', text: initials(user.name), 'aria-hidden': 'true' }),
        el('span', { class: 'profile__body' },
          el('span', { class: 'profile__name', text: user.name }),
          el('span', { class: 'profile__meta', text: summaryOf(user.id) })
        ),
        store.users.length > 1 && user.id === store.lastUserId && !managing
          ? el('span', { class: 'profile__flag', text: 'Último' })
          : null
      )
    );

    if (managing) {
      card.append(el('span', { class: 'profile__tools' },
        el('button', { class: 'btn btn--quiet btn--compact', type: 'button', dataset: { rename: user.id }, text: 'Renombrar' })
      ));
    }
    return card;
  }));

  $('manageUsers').hidden = store.users.length === 0;
  $('manageUsers').setAttribute('aria-pressed', String(managing));
  $('manageUsers').textContent = managing ? 'Listo' : 'Gestionar';
}

function showGate() {
  managing = false;
  const empty = store.users.length === 0;
  $('gateTitle').textContent = empty ? 'Crea tu registro' : '¿Quién entrena?';
  $('gateSub').textContent = empty
    ? 'Escribe tu nombre para empezar. Después podrás añadir a quien quieras.'
    : 'Cada atleta lleva su propio registro en este dispositivo.';
  document.documentElement.dataset.view = 'gate';
  $('app').hidden = true;
  $('gate').hidden = false;
  renderProfiles();
  toggleNewUser(empty, !empty);
  if (!empty) {
    const first = $('profileList').querySelector('.profile');
    if (first) first.focus();
  }
}

function showApp() {
  document.documentElement.dataset.view = 'app';
  $('gate').hidden = true;
  $('app').hidden = false;
  $('athleteName').textContent = currentUser.name;
  renderAll();
  selectTab(tabFromHash(), false);
}

function toggleNewUser(open, focus) {
  const form = $('newUserForm');
  form.hidden = !open;
  $('addUser').hidden = open;
  // Sin nadie creado todavía no hay adónde volver.
  $('cancelNewUser').hidden = store.users.length === 0;
  $('newUserError').hidden = true;
  if (open) {
    $('newUserName').value = '';
    if (focus !== false) $('newUserName').focus();
  }
}

function submitNewUser(event) {
  event.preventDefault();
  const name = $('newUserName').value.trim().replace(/\s+/g, ' ');
  const error = $('newUserError');
  if (!name) {
    error.textContent = 'Escribe un nombre para el registro.';
    error.hidden = false;
    return;
  }
  if (store.users.some(u => u.name.toLowerCase() === name.toLowerCase())) {
    error.textContent = 'Ya hay un atleta con ese nombre.';
    error.hidden = false;
    return;
  }
  const user = createUser(name);
  toggleNewUser(false);
  openUser(user.id);
  toast('Registro creado para ' + user.name);
}

async function renameUser(id) {
  const user = store.users.find(u => u.id === id);
  if (!user) return;
  const name = await promptAction('Renombrar atleta', 'El registro y el historial se mantienen.', 'Guardar', user.name);
  if (name === null) return;
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) { toast('El nombre no puede quedar vacío'); return; }
  user.name = clean;
  saveNow();
  renderProfiles();
  if (currentUser && currentUser.id === id) $('athleteName').textContent = clean;
  toast('Atleta renombrado');
}

/* --- Pestañas ----------------------------------------------------------- */

const TABS = ['inicio', 'registro', 'calendario', 'historial'];
const VIEWS = TABS;

function tabFromHash() {
  const name = decodeURIComponent(location.hash.replace('#', ''));
  return name === 'progreso' ? 'historial' : VIEWS.includes(name) ? name : TABS[0];
}

function iconPencil() {
  return svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', width: '16', height: '16' },
    svg('path', { d: 'M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4' })
  );
}

function isAbdominalEntry(session, entry) {
  return entry.name.trim() === 'Abdominales';
}

function historyEntryLabel(session, entry) {
  if (isAbdominalEntry(session, entry)) {
    const sets = num(entry.sets);
    if (sets > 0) return sets + ' series';
    const reps = num(entry.reps);
    return reps > 0 ? reps + ' reps' : '—';
  }
  return previousLabel(entry, num(entry.load) > 0, false, knownExercise(entry.name)?.tracksDistance === true);
}

function selectTab(name, focus) {
  if (name === 'progreso') name = 'historial';
  if (!VIEWS.includes(name)) name = TABS[0];
  const changed = $(name).hidden;
  const calendarOpen = name === 'calendario';
  TABS.forEach(id => {
    const tab = $('tab-' + id);
    const panel = $(id);
    const selected = id === name;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panel.hidden = !selected;
  });
  $('skipContent').setAttribute('href', '#' + name);
  if (focus) $('tab-' + name).focus();
  if (name === 'historial') renderProgress();
  if (changed) window.scrollTo({ top: 0, behavior: 'instant' });
  if (calendarOpen) renderCalendar();

  // El accesorio de la app instalada abre directamente una sección.
  const target = name === TABS[0] ? location.pathname : '#' + name;
  if (location.hash !== (name === TABS[0] ? '' : '#' + name)) {
    history.replaceState(null, '', target);
  }
}

/* --- Aplicación instalable ---------------------------------------------- */

let installPrompt = null;

function setupInstall() {
  const button = $('installApp');

  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    installPrompt = null;
    button.hidden = true;
    if (choice.outcome !== 'accepted') toast('Puedes instalarla más tarde desde el menú del navegador');
  });

  addEventListener('appinstalled', () => {
    installPrompt = null;
    button.hidden = true;
    toast('Instalada: ya la tienes junto al resto de aplicaciones');
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => { /* sin modo sin conexión */ });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) toast('Nueva versión disponible. Recarga para aplicarla; tu borrador se conserva.');
  });
}

/* --- Tema --------------------------------------------------------------- */

function currentTheme() {
  const stamped = document.documentElement.dataset.theme;
  if (stamped) return stamped;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncThemeButton() {
  const button = $('themeToggle');
  const dark = currentTheme() === 'dark';
  button.setAttribute('aria-pressed', String(dark));
  button.querySelector('.sr').textContent = dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* sin persistencia */ }
  syncThemeButton();
  if (!$('historial').hidden) {
    paintChart();
    paintComparisonChart();
  }
}

/* --- Arranque ----------------------------------------------------------- */

function renderAll() {
  applyRoutineAccent();
  renderSplit();
  renderSessionHead();
  renderLog();
  renderStats();
  renderHistory();
  renderCalendar();
  renderHome();
  if (!$('historial').hidden) renderProgress();
}

function bindEvents() {
  // Escala fija en web y PWA; conserva el desplazamiento y el teclado habitual.
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && ['+', '-', '=', '0'].includes(event.key)) event.preventDefault();
  }, { capture: true });
  document.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) event.preventDefault();
  }, { passive: false, capture: true });
  // Safari expone el pellizco mediante eventos propios.
  for (const type of ['gesturestart', 'gesturechange']) {
    document.addEventListener(type, event => event.preventDefault(), { passive: false, capture: true });
  }
  document.addEventListener('touchmove', event => {
    if (event.touches.length > 1) event.preventDefault();
  }, { passive: false, capture: true });

  $('closeCalendarDay').addEventListener('click', () => $('calendarDayDialog').close());
  $('calendarDayDialog').addEventListener('close', () => {
    const session = state.sessions.find(item => item.id === $('calendarDayDialog').returnValue);
    if (session) openHistoryDay(dateKey(new Date(session.iso)), session.id);
    else if (calendarDayTrigger && calendarDayTrigger.isConnected) calendarDayTrigger.focus();
    calendarDayTrigger = null;
  });
  $('addOtherDay').addEventListener('click', openOtherDay);
  $('otherDayDate').addEventListener('change', updateOtherDay);
  $('cancelOtherDay').addEventListener('click', () => $('otherDayDialog').close());
  $('otherDayDialog').addEventListener('close', () => $('addOtherDay').focus());
  $('removeOtherDay').addEventListener('click', () => {
    if (!setOtherDay($('otherDayDate').value, false)) return;
    renderCalendar();
    renderWeek();
    renderActivity();
    $('otherDayDialog').close();
    toast('Marca de Otros quitada');
  });
  $('otherDayForm').addEventListener('submit', event => {
    event.preventDefault();
    const key = $('otherDayDate').value;
    const marked = state.otherDays.includes(key);
    if (!setOtherDay(key, true, $('otherDayTraining').value === 'yes')) return;
    renderCalendar();
    renderWeek();
    renderActivity();
    $('otherDayDialog').close();
    toast(marked ? 'Marca de Otros actualizada' : 'Día marcado en Otros');
  });
  // Selector de atleta
  $('profileList').addEventListener('click', event => {
    const open = event.target.closest('[data-user]');
    if (open) { openUser(open.dataset.user); return; }
    const rename = event.target.closest('[data-rename]');
    if (rename) { renameUser(rename.dataset.rename); return; }
  });
  $('addUser').addEventListener('click', () => toggleNewUser(true));
  $('cancelNewUser').addEventListener('click', () => {
    toggleNewUser(false);
    $('addUser').focus();
  });
  $('newUserForm').addEventListener('submit', submitNewUser);
  $('newUserName').addEventListener('keydown', event => {
    if (event.key === 'Enter') submitNewUser(event);
  });
  $('manageUsers').addEventListener('click', () => {
    managing = !managing;
    renderProfiles();
  });
  $('switchUser').addEventListener('click', leaveUser);
  $('startTraining').addEventListener('click', () => {
    selectRoutine(recommendedRoutine().id);
    selectTab('registro', true);
  });

  $('splitList').addEventListener('click', event => {
    const button = event.target.closest('[data-routine]');
    if (button) selectRoutine(button.dataset.routine);
  });

  const rows = $('logRows');
  rows.addEventListener('input', event => {
    const field = event.target.dataset.field;
    const row = event.target.closest('[data-ex]');
    if (!field || !row || field === 'variant') return;
    if (field === 'savedExercise') return;
    if (field === 'name') {
      renameExtra(row.dataset.ex, event.target.value);
      const removeLabel = row.querySelector('[data-remove] .sr');
      if (removeLabel) removeLabel.textContent = 'Quitar ' + event.target.value;
    }
    else {
      if (['load', 'distance'].includes(field)) event.target.value = decimalText(event.target.value);
      updateDraft(row.dataset.ex, field, event.target.value);
    }
  });
  rows.addEventListener('change', async event => {
    const row = event.target.closest('[data-ex]');
    if (!row || !event.target.dataset.field) return;
    if (event.target.dataset.field === 'savedExercise') {
      if (!event.target.value) return;
      renameExtra(row.dataset.ex, event.target.value);
      const exerciseId = row.dataset.ex;
      renderLog();
      const target = $('logRows').querySelector('[data-ex="' + exerciseId + '"] [data-field="savedExercise"]');
      if (target) target.focus();
      return;
    }
    if (event.target.dataset.field === 'variant') {
      const exerciseId = row.dataset.ex;
      await changeDraftVariant(exerciseId, event.target.value);
      renderLog();
      const target = $('logRows').querySelector('[data-ex="' + exerciseId + '"] [data-field="variant"]');
      if (target) target.focus();
      return;
    }
    const inputs = row.querySelectorAll('input[data-field], select[data-field]');
    const values = {};
    inputs.forEach(input => { values[input.dataset.field] = input.value; });
    const tracksLoad = !!row.querySelector('[data-field="load"]');
    row.classList.toggle('ex--done', isRowDone(values, tracksLoad, row.classList.contains('ex--sets-only'), row.classList.contains('ex--distance')));
  });
  rows.addEventListener('click', event => {
    const button = event.target.closest('[data-remove]');
    if (button) removeExtraExercise(button.dataset.remove);
  });
  rows.addEventListener('focusout', event => {
    if (event.target.dataset.field !== 'name') return;
    const row = event.target.closest('[data-ex]');
    const exercise = exercisesOf(state.activeId).find(item => item.id === row.dataset.ex);
    const setsOnly = exercise.tracksSetsOnly === true;
    const tracksLoad = exercise.tracksLoad !== false;
    const distanceOnly = exercise.tracksDistance === true;
    const fieldsChanged = distanceOnly !== row.classList.contains('ex--distance') || setsOnly !== row.classList.contains('ex--sets-only')
      || (exercise.hideLoad === true) !== row.classList.contains('ex--no-load')
      || (distanceOnly && tracksLoad) !== row.classList.contains('ex--distance-load')
      || (distanceOnly && row.querySelector('[data-field="distance"]')?.getAttribute('aria-label') !== 'Distancia (' + exercise.distanceUnit + ')')
      || (!setsOnly && !distanceOnly && !exercise.hideLoad && tracksLoad !== !!row.querySelector('[data-field="load"]'));
    if (!fieldsChanged) {
      const previous = lastRecordOf(exercise.name.trim(), exercise.id);
      const hint = row.querySelector('.ex__last');
      hint.textContent = previous
        ? 'Última: ' + previousLabel(previous.record, tracksLoad, setsOnly, distanceOnly) + ' · ' + relativeDay(previous.iso)
        : 'Sin registro previo';
      hint.classList.toggle('ex__last--record', !!previous);
      row.querySelector('[data-field="savedExercise"]').value = personalExerciseNames().includes(exercise.name) ? exercise.name : '';
      return;
    }
    const nextId = event.relatedTarget && event.relatedTarget.id;
    renderLog();
    const next = (nextId && $(nextId)) || $('logRows').querySelector('[data-ex="' + exercise.id + '"] [data-field="sets"]');
    if (next) next.focus();
  });

  $('addExercise').addEventListener('click', addExtraExercise);
  $('repeatLast').addEventListener('click', repeatLast);
  $('completeSession').addEventListener('click', completeSession);
  $('saveDraft').addEventListener('click', () => { save(); toast('Registro guardado'); });
  $('clearDraft').addEventListener('click', clearDraft);

  $('weekPrevious').addEventListener('click', () => moveWeek(-1));
  $('weekNext').addEventListener('click', () => moveWeek(1));
  $('weekToday').addEventListener('click', () => {
    weekSelectedDay = new Date();
    renderWeek();
    $('weekDays').querySelector('[aria-pressed="true"]').focus();
  });
  let weekTouch = null;
  $('weekDays').addEventListener('touchstart', event => {
    const touch = event.touches[0];
    weekTouch = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  $('weekDays').addEventListener('touchend', event => {
    if (!weekTouch) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - weekTouch.x;
    const dy = touch.clientY - weekTouch.y;
    weekTouch = null;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) moveWeek(dx < 0 ? 1 : -1);
  }, { passive: true });
  $('weekDays').addEventListener('touchcancel', () => { weekTouch = null; });
  $('calendarPrevious').addEventListener('click', () => {
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  $('calendarNext').addEventListener('click', () => {
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
    renderCalendar();
  });

  $('historySort').addEventListener('change', event => {
    historyOrder = event.target.value;
    renderHistory();
  });

  $('historyList').addEventListener('click', event => {
    const copy = event.target.closest('[data-copy-session]');
    if (copy) { copySession(copy.dataset.copySession); return; }
    const edit = event.target.closest('[data-edit-session]');
    if (edit) { editSession(edit.dataset.editSession); return; }
    const button = event.target.closest('[data-delete-session]');
    if (button) deleteSession(button.dataset.deleteSession);
  });

  $('exerciseFilter').addEventListener('change', event => {
    chartExercise = event.target.value;
    renderProgress();
  });
  $('rangeFilter').addEventListener('change', renderProgress);
  $('comparisonBlock').addEventListener('change', event => {
    comparisonRoutineId = event.target.value;
    comparisonSessionIds = ['', '', ''];
    comparisonNeedsDefaults = true;
    renderComparison();
  });
  for (let index = 0; index < 3; index += 1) {
    $('comparisonSession' + (index + 1)).addEventListener('change', event => {
      comparisonSessionIds[index] = event.target.value;
      renderComparison();
    });
  }
  $('toggleTable').addEventListener('click', event => {
    tableVisible = !tableVisible;
    $('chartTable').hidden = !tableVisible;
    $('chart').hidden = false;
    event.currentTarget.setAttribute('aria-pressed', String(tableVisible));
    event.currentTarget.textContent = tableVisible ? 'Ocultar tabla' : 'Ver tabla';
  });

  TABS.forEach(id => {
    const tab = $('tab-' + id);
    tab.addEventListener('click', () => selectTab(id));
    tab.addEventListener('keydown', event => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1
        : (TABS.indexOf(id) + step + TABS.length) % TABS.length;
      selectTab(TABS[index], true);
    });
  });

  $('exportData').addEventListener('click', exportData);
  $('importData').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', event => {
    const file = event.target.files && event.target.files[0];
    if (file) importData(file);
    event.target.value = '';
  });

  $('confirmDialog').addEventListener('click', event => {
    const button = event.target.closest('[data-close]');
    if (button) $('confirmDialog').close(button.dataset.close);
  });
  $('dialogInput').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      $('confirmDialog').close('ok');
    }
  });
  $('editSessionForm').addEventListener('input', event => {
    if (['load', 'distance'].includes(event.target.dataset.editField)) event.target.value = decimalText(event.target.value);
  });
  $('editSessionForm').addEventListener('submit', saveEditedSession);
  $('cancelEditSession').addEventListener('click', () => $('editSessionDialog').close());
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close('cancel');
    });
  });

  addEventListener('hashchange', () => {
    if (currentUser) selectTab(tabFromHash());
  });

  $('themeToggle').addEventListener('click', () => {
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });

  let resizeTimer = null;
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (currentUser && !$('calendario').hidden) renderActivity();
      if (!$('historial').hidden) {
        paintChart();
        paintComparisonChart();
      }
    }, 120);
  });
  observer.observe($('activityHeatmap'));
  observer.observe($('chart'));
  observer.observe($('comparisonChart'));

  // Si el móvil se bloquea o se cierra la pestaña, no se pierde lo último.
  addEventListener('pagehide', () => { if (saveTimer) saveNow(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && saveTimer) saveNow();
    if (!document.hidden && currentUser) renderActivity();
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (document.documentElement.dataset.theme) return;
    syncThemeButton();
    if (!$('historial').hidden) {
      paintChart();
      paintComparisonChart();
    }
  });
}

function boot() {
  load();
  bindEvents();
  setupInstall();
  syncThemeButton();
  registerServiceWorker();

  let openId = null;
  try { openId = sessionStorage.getItem(SESSION_KEY); } catch (e) { /* sin persistencia */ }
  const user = openId ? store.users.find(u => u.id === openId) : null;

  if (user) {
    currentUser = user;
    store.logs[user.id] = normaliseLog(store.logs[user.id]);
    state = store.logs[user.id];
    showApp();
  } else {
    showGate();
  }
}

boot();
