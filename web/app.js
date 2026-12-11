/* Perrillos TV — Web/PWA 1.0.0 */
(() => {
'use strict';

/* ---------------- i18n ---------------- */
const I18N = {
  es: {
    tagline: 'Buenas historias también ladran',
    welcome: 'Bienvenido', loginSubtitle: 'Conecta tu cuenta Xtream', loginSubtitleM3u: 'Conecta con tu lista M3U',
    m3uUrl: 'Enlace M3U', m3uNeedUrl: 'Pega el enlace M3U de tu panel.', m3uBadUrl: 'El enlace M3U no es válido.',
    server: 'Servidor', user: 'Usuario', pass: 'Contraseña', remember: 'Recordar cuenta',
    connect: 'Conectar', connecting: 'Conectando…', installApp: 'Instalar app', powered: 'Powered by CodeMaster',
    whoIsWatching: '¿Quién está viendo?', addProfile: 'Añadir perfil', changeAccount: 'Cambiar cuenta',
    editProfile: 'Editar perfil', name: 'Nombre', kidsMode: 'Modo niños', pinCode: 'PIN parental',
    save: 'Guardar', delete: 'Eliminar', cancel: 'Cancelar', close: 'Cerrar', change: 'Cambiar',
    navHome: 'Inicio', navLive: 'TV en vivo', navMovies: 'Películas', navSeries: 'Series',
    navSearch: 'Buscar', navSettings: 'Configuración',
    nothingHere: 'Aquí no hay nada todavía.', showMore: 'Mostrar más', all: 'Todos', favs: 'Favoritos',
    searchIdle: 'Escribe el nombre de una película, serie o canal.',
    searchChannels: 'Canales', searchMovies: 'Películas', searchSeries: 'Series',
    searchNoResults: 'Sin resultados para «{q}»',
    profileSection: 'Perfil', appSection: 'Aplicación', switchProfile: 'Cambiar', language: 'Idioma',
    clearCache: 'Borrar caché', logout: 'Cerrar sesión',
    play: 'Reproducir', favorite: 'Favorito', details: 'Detalles',
    continueWatching: 'Continuar viendo', favoritesRow: 'Tus favoritos',
    playbackError: 'No se pudo reproducir', errorAuth: 'Usuario o contraseña incorrectos.',
    liveHint: 'El panel rechazó el canal o el navegador lo bloqueó. Si todos fallan, usa la app Android o la versión con proxy.',
    staticLiveHint: 'Estás en la versión sin servidor (GitHub Pages). Para TV en vivo abre https://perrillos-tv-wa01.onrender.com en Safari/Chrome, o instala la app desde ahí.',
    errorCors: 'No se pudo conectar con el panel desde esta dirección. Abre https://perrillos-tv-wa01.onrender.com — esa versión incluye el servidor y no tiene bloqueos.',
    errorNetwork: 'Sin conexión con el servidor.', errorGeneric: 'Algo salió mal. Inténtalo de nuevo.',
    loading: 'Cargando…', liveLabel: 'EN VIVO', season: 'Temporada {n}', episode: 'T{n} E{m}',
    installTitle: 'Instalar Perrillos TV',
    installIosLead: 'Para tener la app con ícono en tu iPhone:',
    installIosStep1: 'Abre esta página en Safari.',
    installIosStep2: 'Toca el botón Compartir (cuadrado con flecha hacia arriba).',
    installIosStep3: 'Elige «Añadir a pantalla de inicio».',
    installIosStep4: 'Confirma con «Añadir». ¡Listo!',
    installAndroidLead: 'Instala la app desde tu navegador:',
    installAndroidStep1: 'Abre el menú del navegador (⋮).',
    installAndroidStep2: 'Toca «Instalar aplicación» o «Añadir a inicio».',
    installAndroidStep3: 'En algunos celulares aparece como «Añadir a pantalla principal».',
    installDesktopLead: 'Instálala desde Chrome o Edge en tu PC:',
    installNow: 'Instalar ahora', shareLink: 'Compartir enlace', copyLink: 'Copiar enlace', copied: 'Enlace copiado',
    installed: '¡Ya está instalada! Busca el ícono de Perrillos en tu pantalla de inicio.',
    pinPrompt: 'Escribe un PIN de 4 dígitos para este perfil:', pinInvalid: 'El PIN debe tener 4 dígitos.',
    pinWrong: 'PIN incorrecto', removePinConfirm: '¿Quitar el PIN de este perfil?', pinActive: 'Activado', pinNone: 'Sin PIN',
    removePin: 'Quitar PIN',
    profileBadge: 'NIÑOS'
  },
  en: {
    tagline: 'Good stories bark too',
    welcome: 'Welcome', loginSubtitle: 'Connect your Xtream account', loginSubtitleM3u: 'Connect with your M3U list',
    m3uUrl: 'M3U link', m3uNeedUrl: 'Paste your panel M3U link.', m3uBadUrl: 'The M3U link is not valid.',
    server: 'Server', user: 'Username', pass: 'Password', remember: 'Remember account',
    connect: 'Connect', connecting: 'Connecting…', installApp: 'Install app', powered: 'Powered by CodeMaster',
    whoIsWatching: 'Who is watching?', addProfile: 'Add profile', changeAccount: 'Change account',
    editProfile: 'Edit profile', name: 'Name', kidsMode: 'Kids mode', pinCode: 'Parental PIN',
    save: 'Save', delete: 'Delete', cancel: 'Cancel', close: 'Close', change: 'Change',
    navHome: 'Home', navLive: 'Live TV', navMovies: 'Movies', navSeries: 'Series',
    navSearch: 'Search', navSettings: 'Settings',
    nothingHere: 'Nothing here yet.', showMore: 'Show more', all: 'All', favs: 'Favorites',
    searchIdle: 'Type a movie, series or channel name.',
    searchChannels: 'Channels', searchMovies: 'Movies', searchSeries: 'Series',
    searchNoResults: 'No results for “{q}”',
    profileSection: 'Profile', appSection: 'App', switchProfile: 'Switch', language: 'Language',
    clearCache: 'Clear cache', logout: 'Sign out',
    play: 'Play', favorite: 'Favorite', details: 'Details',
    continueWatching: 'Continue watching', favoritesRow: 'Your favorites',
    playbackError: 'Playback failed', errorAuth: 'Wrong username or password.',
    liveHint: 'The panel rejected the channel or the browser blocked it. If all fail, use the Android app or the proxied version.',
    staticLiveHint: 'You are on the version without the server (GitHub Pages). For live TV open https://perrillos-tv-wa01.onrender.com in Safari/Chrome, or install the app from there.',
    errorCors: 'Could not reach the panel from this address. Open https://perrillos-tv-wa01.onrender.com — that version includes the server and has no blocks.',
    errorNetwork: 'Cannot reach the server.', errorGeneric: 'Something went wrong. Try again.',
    loading: 'Loading…', liveLabel: 'LIVE', season: 'Season {n}', episode: 'S{n} E{m}',
    installTitle: 'Install Perrillos TV',
    installIosLead: 'To get the app icon on your iPhone:',
    installIosStep1: 'Open this page in Safari.',
    installIosStep2: 'Tap the Share button (square with an arrow).',
    installIosStep3: 'Choose “Add to Home Screen”.',
    installIosStep4: 'Confirm with “Add”. Done!',
    installAndroidLead: 'Install the app from your browser:',
    installAndroidStep1: 'Open the browser menu (⋮).',
    installAndroidStep2: 'Tap “Install app” or “Add to Home screen”.',
    installAndroidStep3: 'On some phones it appears as “Add to Home screen”.',
    installDesktopLead: 'Install it from Chrome or Edge on your PC:',
    installNow: 'Install now', shareLink: 'Share link', copyLink: 'Copy link', copied: 'Link copied',
    installed: "It's already installed! Look for the Perrillos icon on your home screen.",
    pinPrompt: 'Enter a 4-digit PIN for this profile:', pinInvalid: 'PIN must have 4 digits.',
    pinWrong: 'Wrong PIN', removePinConfirm: 'Remove this profile PIN?', pinActive: 'On', pinNone: 'No PIN',
    removePin: 'Remove PIN',
    profileBadge: 'KIDS'
  },
  pt: {
    tagline: 'Boas histórias também latem',
    welcome: 'Bem-vindo', loginSubtitle: 'Conecte sua conta Xtream', loginSubtitleM3u: 'Conecte com sua lista M3U',
    m3uUrl: 'Link M3U', m3uNeedUrl: 'Cole o link M3U do painel.', m3uBadUrl: 'O link M3U não é válido.',
    server: 'Servidor', user: 'Usuário', pass: 'Senha', remember: 'Lembrar conta',
    connect: 'Conectar', connecting: 'Conectando…', installApp: 'Instalar app', powered: 'Powered by CodeMaster',
    whoIsWatching: 'Quem está assistindo?', addProfile: 'Adicionar perfil', changeAccount: 'Trocar conta',
    editProfile: 'Editar perfil', name: 'Nome', kidsMode: 'Modo infantil', pinCode: 'PIN dos pais',
    save: 'Salvar', delete: 'Excluir', cancel: 'Cancelar', close: 'Fechar', change: 'Alterar',
    navHome: 'Início', navLive: 'TV ao vivo', navMovies: 'Filmes', navSeries: 'Séries',
    navSearch: 'Pesquisar', navSettings: 'Configurações',
    nothingHere: 'Nada por aqui ainda.', showMore: 'Mostrar mais', all: 'Todos', favs: 'Favoritos',
    searchIdle: 'Digite o nome de um filme, série ou canal.',
    searchChannels: 'Canais', searchMovies: 'Filmes', searchSeries: 'Séries',
    searchNoResults: 'Sem resultados para “{q}”',
    profileSection: 'Perfil', appSection: 'Aplicativo', switchProfile: 'Trocar', language: 'Idioma',
    clearCache: 'Limpar cache', logout: 'Sair',
    play: 'Reproduzir', favorite: 'Favorito', details: 'Detalhes',
    continueWatching: 'Continuar assistindo', favoritesRow: 'Seus favoritos',
    playbackError: 'Falha na reprodução', errorAuth: 'Usuário ou senha incorretos.',
    liveHint: 'O painel recusou o canal ou o navegador bloqueou. Se todos falharem, use o app Android ou a versão com proxy.',
    staticLiveHint: 'Você está na versão sem servidor (GitHub Pages). Para TV ao vivo abra https://perrillos-tv-wa01.onrender.com no Safari/Chrome, ou instale o app por lá.',
    errorCors: 'Não foi possível falar com o painel por este endereço. Abra https://perrillos-tv-wa01.onrender.com — essa versão inclui o servidor e não tem bloqueios.',
    errorNetwork: 'Sem conexão com o servidor.', errorGeneric: 'Algo deu errado. Tente de novo.',
    loading: 'Carregando…', liveLabel: 'AO VIVO', season: 'Temporada {n}', episode: 'T{n} E{m}',
    installTitle: 'Instalar Perrillos TV',
    installIosLead: 'Para ter o app com ícone no iPhone:',
    installIosStep1: 'Abra esta página no Safari.',
    installIosStep2: 'Toque no botão Compartilhar (quadrado com seta).',
    installIosStep3: 'Escolha “Adicionar à Tela de Início”.',
    installIosStep4: 'Confirme com “Adicionar”. Pronto!',
    installAndroidLead: 'Instale o app pelo navegador:',
    installAndroidStep1: 'Abra o menu do navegador (⋮).',
    installAndroidStep2: 'Toque em “Instalar app” ou “Adicionar à tela inicial”.',
    installAndroidStep3: 'Em alguns celulares aparece como “Adicionar à tela inicial”.',
    installDesktopLead: 'Instale pelo Chrome ou Edge no seu PC:',
    installNow: 'Instalar agora', shareLink: 'Compartilhar link', copyLink: 'Copiar link', copied: 'Link copiado',
    installed: 'Já está instalado! Procure o ícone Perrillos na tela inicial.',
    pinPrompt: 'Digite um PIN de 4 dígitos para este perfil:', pinInvalid: 'O PIN deve ter 4 dígitos.',
    pinWrong: 'PIN incorreto', removePinConfirm: 'Remover o PIN deste perfil?', pinActive: 'Ativo', pinNone: 'Sem PIN',
    removePin: 'Remover PIN',
    profileBadge: 'INFANTIL'
  }
};

const t = (key, repl) => {
  let s = (I18N[state.settings.lang] || I18N.es)[key] || key;
  if (repl) for (const k in repl) s = s.replaceAll(`{${k}}`, repl[k]);
  return s;
};

/* ---------------- utils ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function closeModal(id) { const m = $('#' + id); if (m) m.hidden = true; }
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};

function esc(s) { return String(s ?? ''); }
function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0'), ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
function norm(v) {
  if (!v) return '';
  return v.toLowerCase().normalize('NFD').replace(/\p{Mn}+/gu, '');
}
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

/* ---------------- state ---------------- */
const state = {
  session: null,          // {server, user, pass} o {m3u}
  m3uMode: false,
  loginMode: 'xtream',
  hasProxy: false,
  accountKey: '',
  streamBase: null,
  liveBase: null,
  liveCfg: null,
  streamUa: 'vlc',
  profiles: [],
  profile: null,
  settings: store.get('settings', { lang: 'es' }),
  favs: new Set(),
  hist: {},
  lib: { ready: false, loading: null, liveCats: [], stdCats: [], live: [], movies: [], series: [], movieCats: [], seriesCats: [] },
  search: { ready: false, movieIdx: [], seriesIdx: [], channelIdx: [], job: null },
  view: 'home',
  movieFilter: 'all', seriesFilter: 'all', liveFilter: 'all',
  movieCount: 60, seriesCount: 60,
  detail: null,
  deferredInstall: null
};

const PROFILE_SLOTS = 3;

/* ---------------- kids filters (same rules as the Android app) ---------------- */
const kidsKeywords = ['kids','infantil','nino','nina','animacion','dibujo','cartoon','family','familiar','disney','nickelodeon','cartoon network','discovery kids','baby','preescolar','junior','teen','aventura','cuento','superheroe','marvel','pixar','dreamworks','anime'];
const blockedKeywords = ['adult','xxx','erotic','porn','sex','+18','18+','terror','horror','gore','violencia','violence','crimen','crime','narco','guerra','war','sangre','miedo','asesino','slasher','hentai','vicio','droga','drug'];

function isKidsCategory(name) {
  const text = norm(name);
  if (!text) return false;
  if (blockedKeywords.some(k => text.includes(k))) return false;
  return kidsKeywords.some(k => text.includes(k));
}
function isBlockedTitle(title) {
  const text = norm(title);
  if (!text) return false;
  return blockedKeywords.some(k => text.includes(k));
}
function allowedCats(cats, kids) { return kids ? cats.filter(c => isKidsCategory(c.category_name)) : cats; }
function filterByKids(items, cats, kids) {
  if (!kids) return items;
  const ids = new Set(allowedCats(cats, true).map(c => String(c.category_id)));
  return items.filter(it => ids.has(String(it.category_id)) && !isBlockedTitle(it.name));
}

/* ---------------- API ---------------- */
function apiUrl(params) {
  const q = new URLSearchParams({ username: state.session.user, password: state.session.pass, ...params });
  return `${state.session.server}/player_api.php?${q.toString()}`;
}
async function httpJson(url) {
  if (state.hasProxy) {
    const res = await fetch(`proxy?url=${encodeURIComponent(url)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}
function cacheGet(key, ttl) {
  const c = store.get(key, null);
  if (!c || !c.t) return null;
  if (Date.now() - c.t > ttl) return null;
  return c.v;
}
function cacheSet(key, v) { store.set(key, { t: Date.now(), v }); }

const LIST_TTL = 15 * 60 * 1000;
const DETAIL_TTL = 6 * 60 * 60 * 1000;

async function api(params, ttl = LIST_TTL) {
  const url = apiUrl(params);
  const key = 'cache:' + state.accountKey + ':' + hash(url);
  if (ttl > 0) {
    const cached = cacheGet(key, ttl);
    if (cached) return cached;
  }
  const data = await httpJson(url);
  if (ttl > 0) cacheSet(key, data);
  return data;
}

async function detectProxy() {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch('healthz', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok && (await res.text()).trim() === 'ok') { state.hasProxy = true; }
  } catch {}
}

/* ---------------- account / profiles ---------------- */
function setAccount(session) {
  state.session = session;
  state.m3uMode = !!session.m3u;
  state.accountKey = session.m3u ? hash('m3u|' + session.m3u) : hash(`${session.server}|${session.user}`);
  state.streamBase = store.get('streamBase:' + state.accountKey, null);
  state.liveBase = store.get('liveBase:' + state.accountKey, null);
  state.liveCfg = store.get('liveCfg:' + state.accountKey, null);
  state.streamUa = store.get('streamUa:' + state.accountKey, 'vlc');
  state.detailBase = store.get('detailBase:' + state.accountKey, null);
}
function loadProfiles() {
  const key = 'profiles:' + state.accountKey;
  state.profiles = store.get(key, null);
  if (!Array.isArray(state.profiles) || !state.profiles.length) {
    state.profiles = [{ id: 'p1', name: 'Perfil 1', kids: false, pin: '' }];
    store.set(key, state.profiles);
  }
}
function saveProfiles() { store.set('profiles:' + state.accountKey, state.profiles); }
function initProfileData() {
  const k = `${state.accountKey}:${state.profile.id}`;
  state.favs = new Set(store.get('fav:' + k, []));
  state.hist = store.get('hist:' + k, {});
  state.lib = { ready: false, loading: null, liveCats: [], stdCats: [], live: [], movies: [], series: [], movieCats: [], seriesCats: [] };
  state.search = { ready: false, movieIdx: [], seriesIdx: [], channelIdx: [], job: null };
  state.movieFilter = 'all'; state.seriesFilter = 'all'; state.liveFilter = 'all';
  state.movieCount = 60; state.seriesCount = 60;
  state.detail = null;
}
function persistFavs() { store.set(`fav:${state.accountKey}:${state.profile.id}`, Array.from(state.favs)); }
function persistHist() { store.set(`hist:${state.accountKey}:${state.profile.id}`, state.hist); }
function favKey(kind, id) { return `${kind}:${id}`; }

/* ---------------- login ---------------- */
function normalizeServer(input) {
  let s = input.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  s = s.replace(/\/+$/, '');
  try { new URL(s); return s; } catch { return null; }
}

function setLoginMode(mode) {
  state.loginMode = mode === 'm3u' ? 'm3u' : 'xtream';
  store.set('loginMode', state.loginMode);
  const m3u = state.loginMode === 'm3u';
  $('#tabXtream').classList.toggle('active', !m3u);
  $('#tabM3u').classList.toggle('active', m3u);
  $('#fieldServer').hidden = m3u;
  $('#fieldUser').hidden = m3u;
  $('#fieldPass').hidden = m3u;
  $('#fieldM3u').hidden = !m3u;
  $('#loginError').hidden = true;
  const sub = document.querySelector('.login-head p');
  if (sub) sub.textContent = m3u ? t('loginSubtitleM3u') : t('loginSubtitle');
}

async function doLoginM3u(err) {
  let url = $('#inM3u').value.trim();
  if (!url) { err.textContent = t('m3uNeedUrl'); err.hidden = false; return; }
  if (!/^https?:\/\//i.test(url)) url = 'http://' + url;
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) throw new Error('bad');
  } catch {
    err.textContent = t('m3uBadUrl');
    err.hidden = false;
    return;
  }
  const btn = $('#btnLogin');
  const label = btn.querySelector('span');
  const prev = label.textContent;
  btn.disabled = true;
  label.textContent = t('connecting');
  setAccount({ m3u: url });
  try {
    await getM3uText();
    store.set('lastLoginM3u', url);
    if ($('#inRemember').checked) store.set('session', { m3u: url, remember: true });
    else store.del('session');
    loadProfiles();
    showProfiles();
  } catch (e) {
    err.textContent = /HTTP 4|not m3u/.test(e.message || '') ? t('errorAuth')
      : (state.hasProxy ? t('errorNetwork') : t('errorCors'));
    err.hidden = false;
  } finally {
    btn.disabled = false;
    label.textContent = prev || t('connect');
  }
}

async function doLogin(ev) {
  ev.preventDefault();
  const err = $('#loginError');
  err.hidden = true;
  if (state.loginMode === 'm3u') { await doLoginM3u(err); return; }
  const server = normalizeServer($('#inServer').value);
  const user = $('#inUser').value.trim();
  const pass = $('#inPass').value;
  if (!server || !user || !pass) {
    err.textContent = t('errorGeneric') + ' ' + t('server') + ' / ' + t('user') + ' / ' + t('pass') + '.';
    err.hidden = false;
    return;
  }
  const btn = $('#btnLogin');
  btn.disabled = true;
  btn.querySelector('span').textContent = t('connecting');
  setAccount({ server, user, pass });
  try {
    const data = await httpJson(apiUrl({}));
    const info = data && data.user_info;
    if (!info || String(info.auth) !== '1') {
      err.textContent = t('errorAuth');
      err.hidden = false;
      return;
    }
    applyServerInfo(data);
    const remember = $('#inRemember').checked;
    store.set('lastLogin', { server, user });
    if (remember) store.set('session', { server, user, pass, remember: true });
    else store.del('session');
    loadProfiles();
    showProfiles();
  } catch (e) {
    err.textContent = /HTTP 4/.test(e.message || '') ? t('errorAuth')
      : (state.hasProxy ? t('errorNetwork') : t('errorCors'));
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = t('connect');
  }
}

/* ---------------- view switching ---------------- */
function hideAll() {
  ['login', 'profiles'].forEach(v => $('#view-' + v).hidden = true);
  $('#shell').hidden = true;
  ['home', 'live', 'movies', 'series', 'search', 'settings'].forEach(v => $('#view-' + v).hidden = true);
}
function showLogin() {
  hideAll();
  const last = store.get('lastLogin', null);
  if (last) { $('#inServer').value = last.server; $('#inUser').value = last.user; }
  const lastM3u = store.get('lastLoginM3u', null);
  if (lastM3u) $('#inM3u').value = lastM3u;
  setLoginMode(store.get('loginMode', 'xtream'));
  $('#view-login').hidden = false;
  history.replaceState(null, '', location.pathname);
  document.title = 'Perrillos TV';
}
function showProfiles() {
  hideAll();
  renderProfiles();
  $('#view-profiles').hidden = false;
  history.replaceState(null, '', location.pathname);
}
function applyI18n() {
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('#searchInput').placeholder = t('searchIdle');
}
function showView(name) {
  if (!state.profile) { showProfiles(); return; }
  hideAll();
  $('#shell').hidden = false;
  state.view = name;
  $('#view-' + name).hidden = false;
  $$('#tabbar .tab').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
  if (name === 'home') renderHome();
  if (name === 'live') renderLivePage();
  if (name === 'movies') renderMoviesPage();
  if (name === 'series') renderSeriesPage();
  if (name === 'search') { $('#searchInput').focus(); initSearch(); }
  if (name === 'settings') renderSettings();
}
function go(name) {
  if (location.hash === '#/' + name) { showView(name); return; }
  location.hash = '#/' + name;
}

/* ---------------- profiles UI ---------------- */
function renderProfiles() {
  const grid = $('#profilesGrid');
  grid.innerHTML = '';
  state.profiles.forEach(p => {
    const card = document.createElement('button');
    card.className = 'profile-card' + (p.kids ? ' kids' : '');
    card.innerHTML = `
      <div class="profile-avatar">${esc((p.name || '?').slice(0, 1).toUpperCase())}</div>
      <div class="profile-name"></div>
      ${p.kids ? `<span class="profile-badge">${t('profileBadge')}</span>` : ''}
      ${p.pin ? '<span class="profile-badge" style="color:var(--amber);border-color:rgba(255,194,75,.5)">PIN</span>' : ''}
      <span class="profile-edit" role="button" aria-label="edit"><svg class="ic"><use href="#i-settings"/></svg></span>`;
    card.querySelector('.profile-name').textContent = p.name;
    card.addEventListener('click', (ev) => {
      if (ev.target.closest('.profile-edit')) { openProfileEditor(p.id); return; }
      selectProfile(p);
    });
    grid.appendChild(card);
  });
  $('#btnAddProfile').hidden = state.profiles.length >= PROFILE_SLOTS;
}

let editingProfileId = null;
function openProfileEditor(id) {
  editingProfileId = id || null;
  const p = id ? state.profiles.find(x => x.id === id) : null;
  $('#profName').value = p ? p.name : '';
  $('#profKids').checked = p ? !!p.kids : false;
  $('#profPin').value = p ? (p.pin || '') : '';
  $('#profDelete').hidden = !p || state.profiles.length <= 1;
  $('#modalProfile').hidden = false;
  setTimeout(() => $('#profName').focus(), 60);
}
function saveProfileEditor() {
  const name = $('#profName').value.trim() || (t('profileSection') + ' ' + (state.profiles.length + 1));
  const kids = $('#profKids').checked;
  const pinRaw = $('#profPin').value.trim();
  if (pinRaw && !/^\d{4}$/.test(pinRaw)) { toast(t('pinInvalid')); return; }
  if (editingProfileId) {
    const p = state.profiles.find(x => x.id === editingProfileId);
    if (p) { p.name = name; p.kids = kids; p.pin = pinRaw; }
  } else {
    state.profiles.push({ id: 'p' + Date.now(), name, kids, pin: pinRaw });
  }
  saveProfiles();
  $('#modalProfile').hidden = true;
  renderProfiles();
  if (state.profile && state.profile.id === editingProfileId) {
    state.profile.kids = kids;
    resetLibs();
  }
}
function deleteProfileEditor() {
  if (!editingProfileId || state.profiles.length <= 1) return;
  state.profiles = state.profiles.filter(p => p.id !== editingProfileId);
  saveProfiles();
  $('#modalProfile').hidden = true;
  renderProfiles();
  if (state.profile && state.profile.id === editingProfileId) { state.profile = null; showProfiles(); }
}

/* PIN keypad */
let pinBuffer = '';
let pinMode = 'unlock';
let pinTarget = null;
function buildKeypad() {
  const kp = $('#keypad');
  if (kp.children.length) return;
  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];
  keys.forEach(k => {
    const b = document.createElement('button');
    b.textContent = k;
    if (!k || k === '⌫') b.className = 'ghostkey';
    b.addEventListener('click', () => handlePinKey(k));
    kp.appendChild(b);
  });
}
function handlePinKey(k) {
  if (k === '⌫') pinBuffer = pinBuffer.slice(0, -1);
  else if (k && pinBuffer.length < 4) pinBuffer += k;
  renderPinDots();
  if (pinBuffer.length < 4) return;
  if (pinMode === 'set') {
    savePin(pinBuffer);
    $('#modalPin').hidden = true;
    return;
  }
  if (pinTarget && pinBuffer === pinTarget.pin) {
    const cb = pinTarget.onOk;
    $('#modalPin').hidden = true;
    cb && cb();
  } else {
    setTimeout(() => { pinBuffer = ''; renderPinDots(); toast(t('pinWrong')); }, 120);
  }
}
function askPin(pin, title, onOk) {
  pinMode = 'unlock';
  pinTarget = { pin: String(pin), onOk };
  pinBuffer = '';
  $('#pinTitle').textContent = title;
  $('#pinRemove').hidden = true;
  renderPinDots();
  buildKeypad();
  $('#modalPin').hidden = false;
}
function openPinSetup() {
  pinMode = 'set';
  pinTarget = null;
  pinBuffer = '';
  $('#pinTitle').textContent = t('pinCode');
  $('#pinRemove').textContent = t('removePin');
  $('#pinRemove').hidden = !state.profile.pin;
  renderPinDots();
  buildKeypad();
  $('#modalPin').hidden = false;
}
function savePin(pin) {
  state.profile.pin = pin;
  const p = state.profiles.find(x => x.id === state.profile.id);
  if (p) p.pin = pin;
  saveProfiles();
  renderSettings();
  toast(t('pinActive'));
}
function clearPin() {
  state.profile.pin = '';
  const p = state.profiles.find(x => x.id === state.profile.id);
  if (p) p.pin = '';
  saveProfiles();
  renderSettings();
  toast(t('pinNone'));
  $('#modalPin').hidden = true;
}
function renderPinDots() {
  const wrap = $('#pinDots');
  wrap.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const d = document.createElement('span');
    d.className = 'dot' + (i < pinBuffer.length ? ' on' : '');
    wrap.appendChild(d);
  }
}
function selectProfile(p) {
  const activate = () => {
    state.profile = { id: p.id, name: p.name, kids: !!p.kids, pin: p.pin || '' };
    initProfileData();
    showView('home');
    history.replaceState(null, '', '#/home');
  };
  if (p.pin) askPin(p.pin, p.name, activate);
  else activate();
}

/* ---------------- library ---------------- */
function resetLibs() {
  state.lib = { ready: false, loading: null, liveCats: [], stdCats: [], live: [], movies: [], series: [], movieCats: [], seriesCats: [] };
  state.search = { ready: false, movieIdx: [], seriesIdx: [], channelIdx: [], job: null };
  if (state.view === 'home') renderHome();
  if (state.view === 'live') renderLivePage();
  if (state.view === 'movies') renderMoviesPage();
  if (state.view === 'series') renderSeriesPage();
}
const m3uCache = new Map();
async function getM3uText() {
  const url = state.session.m3u;
  const hit = m3uCache.get(url);
  if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.text;
  let res;
  try {
    res = await fetch(state.hasProxy ? `proxy?url=${encodeURIComponent(url)}` : url, { cache: 'no-store' });
  } catch {
    throw new Error('unreachable');
  }
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  if (!/^\s*#EXTM3U/.test(text)) throw new Error('not m3u');
  m3uCache.set(url, { t: Date.now(), text });
  return text;
}

function parseExtinfLine(line) {
  const bodyAll = line.slice(line.indexOf(':') + 1);
  let q = false, comma = -1;
  for (let i = 0; i < bodyAll.length; i++) {
    const ch = bodyAll[i];
    if (ch === '"') q = !q;
    else if (ch === ',' && !q) { comma = i; break; }
  }
  const head = comma >= 0 ? bodyAll.slice(0, comma) : bodyAll;
  const label = comma >= 0 ? bodyAll.slice(comma + 1).trim() : '';
  const attr = {};
  head.replace(/([\w-]+)="([^"]*)"/g, (m, k, v) => { attr[k.toLowerCase()] = v; return m; });
  return { name: (attr['tvg-name'] || label || '').trim(), logo: attr['tvg-logo'] || '', group: (attr['group-title'] || '').trim() };
}

function parseM3u(text) {
  const out = { live: [], movies: [], series: [] };
  const seen = { live: new Set(), movies: new Set(), series: new Set() };
  let info = null, num = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^#EXTINF/i.test(line)) { info = parseExtinfLine(line); continue; }
    if (line.startsWith('#')) continue;
    if (!/^https?:\/\//i.test(line)) { info = null; continue; }
    const url = line;
    const kind = /\/(movie|vod)\//i.test(url) ? 'movies' : /\/series\//i.test(url) ? 'series'
      : /\.(mp4|mkv|avi|webm)(\?|$)/i.test(url) && !/\/(live|series)\//i.test(url) ? 'movies' : 'live';
    const extMatch = url.match(/\.([a-z0-9]{2,5})(?:\?.*)?$/i);
    const ext = (extMatch ? extMatch[1] : (kind === 'live' ? 'm3u8' : 'mp4')).toLowerCase();
    const base = (url.split('?')[0].split('/').pop() || '').replace(/\.[a-z0-9]{2,5}$/i, '');
    num++;
    let id = base || String(num);
    if (seen[kind].has(id)) id = `${id}-${num}`;
    seen[kind].add(id);
    const group = (info && info.group) || 'General';
    const name = ((info && info.name) || base || ('Ítem ' + num)).trim();
    out[kind].push({
      id, name, group,
      poster: (info && info.logo) || '',
      catId: 'g:' + kind + ':' + group,
      url, ext,
      num: String(out[kind].length + 1)
    });
    info = null;
  }
  return out;
}

async function loadM3uLibs() {
  const text = await getM3uText();
  const parsed = parseM3u(text);
  const kids = !!state.profile.kids;
  const keep = (it) => !kids || (isKidsCategory(it.group) && !isBlockedTitle(it.name));
  const live = parsed.live.filter(keep);
  const movies = parsed.movies.filter(keep);
  const series = parsed.series.filter(keep);
  state.lib.live = live.map(it => ({ id: it.id, num: it.num, name: it.name, icon: it.poster, catId: it.catId, url: it.url, ext: it.ext }));
  state.lib.movies = movies.map(it => ({ id: it.id, name: it.name, poster: it.poster, rating: '', ext: it.ext, catId: it.catId, url: it.url }));
  state.lib.series = series.map(it => ({ id: it.id, name: it.name, poster: it.poster, plot: '', rating: '', catId: it.catId, url: it.url, ext: it.ext }));
  const catList = (items) => {
    const map = new Map();
    items.forEach(it => map.set(it.catId, it.group));
    return Array.from(map, ([id, name]) => ({ id, name }));
  };
  state.lib.liveCats = catList(live);
  state.lib.movieCats = catList(movies);
  state.lib.seriesCats = catList(series);
  state.lib.ready = true;
}

async function ensureLibs() {
  if (state.lib.ready) return;
  if (state.lib.loading) return state.lib.loading;
  state.lib.loading = (async () => {
    if (state.m3uMode) { await loadM3uLibs(); return; }
    const [lc, l, vc, v, sc, s] = await Promise.all([
      api({ action: 'get_live_categories' }),
      api({ action: 'get_live_streams' }),
      api({ action: 'get_vod_categories' }),
      api({ action: 'get_vod_streams' }),
      api({ action: 'get_series_categories' }),
      api({ action: 'get_series' })
    ]);
    const kids = !!state.profile.kids;
    const liveCats = allowedCats(lc || [], kids);
    const vodCats = allowedCats(vc || [], kids);
    const seriesCats = allowedCats(sc || [], kids);

    state.lib.live = filterByKids(l || [], lc || [], kids).map(x => {
      const id = String(x.stream_id ?? '').trim();
      return id ? { id, num: String(x.num ?? '').trim(), name: (x.name || ('Canal ' + (x.num || ''))).trim(), icon: x.stream_icon || '', catId: String(x.category_id ?? ''), direct: String(x.direct_source || '').trim() } : null;
    }).filter(Boolean);
    state.lib.movies = filterByKids(v || [], vc || [], kids).map(x => {
      const id = String(x.stream_id ?? '').trim();
      return id ? { id, name: x.name || '', poster: x.stream_icon || '', rating: x.rating || x.rating_5based || '', ext: x.container_extension || 'mp4', catId: String(x.category_id ?? '') } : null;
    }).filter(Boolean);
    state.lib.series = filterByKids(s || [], sc || [], kids).map(x => {
      const id = String(x.series_id ?? '').trim();
      return id ? { id, name: x.name || '', poster: x.cover || '', plot: x.plot || '', cast: x.cast || '', genre: x.genre || '', rating: x.rating || x.rating_5based || '', catId: String(x.category_id ?? '') } : null;
    }).filter(Boolean);

    const used = new Set(state.lib.live.map(x => x.catId));
    state.lib.liveCats = liveCats.filter(c => used.has(String(c.category_id)))
      .map(c => ({ id: String(c.category_id), name: c.category_name || '' }));
    state.lib.movieCats = vodCats.filter(c => state.lib.movies.some(m => m.catId === String(c.category_id)))
      .map(c => ({ id: String(c.category_id), name: c.category_name || '' }));
    state.lib.seriesCats = seriesCats.filter(c => state.lib.series.some(m => m.catId === String(c.category_id)))
      .map(c => ({ id: String(c.category_id), name: c.category_name || '' }));
    state.lib.ready = true;
  })().finally(() => { state.lib.loading = null; });
  return state.lib.loading;
}

/* ---------------- rendering helpers ---------------- */
function posterImg(src, cls) {
  const img = document.createElement('img');
  img.loading = 'lazy';
  img.alt = '';
  img.src = src || 'icons/icon-192.png';
  img.onerror = () => { img.onerror = null; img.src = 'icons/icon-192.png'; };
  if (cls) img.className = cls;
  return img;
}
function starBtn(on) {
  const b = document.createElement('span');
  b.className = 'fav' + (on ? ' on' : '');
  b.innerHTML = '<svg class="ic"><use href="#i-star"/></svg>';
  b.setAttribute('role', 'button');
  b.setAttribute('aria-label', t('favorite'));
  return b;
}
function progressBar(pct) {
  const d = document.createElement('span');
  d.className = 'prog';
  const i = document.createElement('i');
  i.style.width = Math.min(100, Math.max(0, pct)) + '%';
  d.appendChild(i);
  return d;
}
function pcard(item, onOpen) {
  const el = document.createElement('button');
  el.className = 'pcard';
  const img = posterImg(item.poster);
  el.appendChild(img);
  const name = document.createElement('span');
  name.className = 'pname';
  name.textContent = item.name;
  el.appendChild(name);
  if (item.progress) el.appendChild(progressBar(item.progress));
  if (item.kind) {
    const fk = favKey(item.kind, item.id);
    const b = starBtn(state.favs.has(fk));
    b.addEventListener('click', (ev) => { ev.stopPropagation(); toggleFav(fk); b.classList.toggle('on', state.favs.has(fk)); refreshRowsOnly(); });
    el.appendChild(b);
  }
  el.addEventListener('click', onOpen);
  return el;
}
function channelCard(ch, onOpen) {
  const el = document.createElement('button');
  el.className = 'chan-card';
  const num = document.createElement('span');
  num.className = 'chan-num';
  num.textContent = ch.num || '';
  el.appendChild(num);
  const img = document.createElement('img');
  img.className = 'chan-logo';
  img.loading = 'lazy';
  img.alt = '';
  img.src = ch.icon || 'icons/icon-192.png';
  img.onerror = () => { img.onerror = null; img.src = 'icons/icon-192.png'; };
  el.appendChild(img);
  const nm = document.createElement('span');
  nm.className = 'chan-name';
  nm.textContent = ch.name;
  el.appendChild(nm);
  const fk = favKey('live', ch.id);
  const b = starBtn(state.favs.has(fk));
  b.addEventListener('click', (ev) => { ev.stopPropagation(); toggleFav(fk); b.classList.toggle('on', state.favs.has(fk)); });
  el.appendChild(b);
  el.addEventListener('click', onOpen);
  return el;
}
function hscroll(titleKey, items, renderItem) {
  const sec = document.createElement('section');
  sec.className = 'row';
  const h = document.createElement('h2');
  h.className = 'row-title';
  h.textContent = titleKey;
  sec.appendChild(h);
  const sc = document.createElement('div');
  sc.className = 'hscroll';
  items.forEach(it => sc.appendChild(renderItem(it)));
  sec.appendChild(sc);
  return sec;
}
function toggleFav(fk) {
  if (state.favs.has(fk)) state.favs.delete(fk);
  else state.favs.add(fk);
  persistFavs();
}

/* ---------------- home ---------------- */
let homeBusy = false;
async function renderHome() {
  const heroWrap = $('#homeHero');
  const rows = $('#homeRows');
  if (!state.lib.ready) {
    heroWrap.innerHTML = '';
    rows.innerHTML = `<div class="empty">${t('loading')}</div>`;
    if (homeBusy) return;
    homeBusy = true;
    try { await ensureLibs(); } catch { rows.innerHTML = `<div class="empty">${t('errorGeneric')}</div>`; homeBusy = false; return; }
    homeBusy = false;
    if (state.view !== 'home') return;
  }
  renderHero();
  renderRows();
}
function renderHero() {
  const wrap = $('#homeHero');
  wrap.innerHTML = '';
  const candidates = state.lib.movies.filter(m => m.poster).slice(0, 12);
  const seriesCandidates = state.lib.series.filter(s => s.poster).slice(0, 8);
  const pool = candidates.length ? candidates : seriesCandidates;
  if (!pool.length) { wrap.style.display = 'none'; return; }
  wrap.style.display = '';
  const day = Math.floor(Date.now() / 86400000);
  const pick = pool[day % pool.length];
  const isMovie = pool === candidates;
  const bg = posterImg(pick.poster, 'hero-bg');
  wrap.appendChild(bg);
  const content = document.createElement('div');
  content.className = 'hero-content';
  const kicker = document.createElement('span');
  kicker.className = 'hero-kicker';
  kicker.textContent = isMovie ? t('navMovies').toUpperCase() : t('navSeries').toUpperCase();
  content.appendChild(kicker);
  const title = document.createElement('h1');
  title.className = 'hero-title';
  title.textContent = pick.name;
  content.appendChild(title);
  const meta = document.createElement('p');
  meta.className = 'hero-meta';
  const catName = (isMovie ? state.lib.movieCats : state.lib.seriesCats).find(c => c.id === pick.catId)?.name || '';
  meta.textContent = [catName, pick.rating ? '★ ' + pick.rating : ''].filter(Boolean).join('  ·  ');
  content.appendChild(meta);
  const actions = document.createElement('div');
  actions.className = 'hero-actions';
  const playBtn = document.createElement('button');
  playBtn.className = 'btn primary';
  playBtn.innerHTML = '<svg class="ic"><use href="#i-play"/></svg><span></span>';
  playBtn.querySelector('span').textContent = t('play');
  playBtn.addEventListener('click', () => isMovie ? playMovie(pick) : openSeries(pick));
  actions.appendChild(playBtn);
  const infoBtn = document.createElement('button');
  infoBtn.className = 'btn ghost';
  infoBtn.textContent = t('details');
  infoBtn.addEventListener('click', () => isMovie ? openMovie(pick) : openSeries(pick));
  actions.appendChild(infoBtn);
  content.appendChild(actions);
  wrap.appendChild(content);
}

function historyRow() {
  const seen = new Set();
  const items = Object.values(state.hist)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .filter(h => {
      const key = h.seriesId ? 's:' + h.seriesId : 'm:' + h.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return (h.position || 0) > 3 || h.seriesId;
    })
    .slice(0, 12);
  if (!items.length) return null;
  return items.map(h => ({
    id: h.id, name: h.seriesName || h.title, poster: h.seriesPoster || h.poster,
    progress: h.duration ? (h.position / h.duration) * 100 : 0,
    onOpen: () => {
      if (h.seriesId) openSeriesById(h.seriesId);
      else {
        const card = state.lib.movies.find(m => m.id === h.id) || { id: h.id, name: h.title, poster: h.poster, ext: h.ext || 'mp4' };
        playMovie(card);
      }
    }
  }));
}
function renderRows() {
  const wrap = $('#homeRows');
  wrap.innerHTML = '';
  const favCards = [];
  state.lib.movies.forEach(m => { if (state.favs.has(favKey('movie', m.id))) favCards.push({ ...m, kind: 'movie', onOpen: () => openMovie(m) }); });
  state.lib.series.forEach(s => { if (state.favs.has(favKey('series', s.id))) favCards.push({ ...s, kind: 'series', onOpen: () => openSeries(s) }); });
  const favLive = state.lib.live.filter(c => state.favs.has(favKey('live', c.id)));

  const hist = historyRow();
  if (hist) wrap.appendChild(hscroll(t('continueWatching'), hist, h => pcard(h, h.onOpen)));
  if (favCards.length) wrap.appendChild(hscroll(t('favoritesRow'), favCards, c => pcard(c, c.onOpen)));
  if (state.lib.movies.length) {
    wrap.appendChild(hscroll(t('navMovies'), state.lib.movies.slice(0, 20), m =>
      pcard({ ...m, kind: 'movie' }, () => openMovie(m))));
  }
  if (state.lib.series.length) {
    wrap.appendChild(hscroll(t('navSeries'), state.lib.series.slice(0, 20), s =>
      pcard({ ...s, kind: 'series' }, () => openSeries(s))));
  }
  if (state.lib.live.length) {
    const sec = document.createElement('section');
    sec.className = 'row';
    const h = document.createElement('h2');
    h.className = 'row-title';
    h.textContent = t('navLive');
    sec.appendChild(h);
    const sc = document.createElement('div');
    sc.className = 'hscroll';
    state.lib.live.slice(0, 24).forEach(ch => {
      const el = channelCard(ch, () => playLive(ch));
      el.style.width = '112px';
      el.style.flex = 'none';
      sc.appendChild(el);
    });
    sec.appendChild(sc);
    wrap.appendChild(sec);
  }
  if (!wrap.children.length) wrap.innerHTML = `<div class="empty">${t('nothingHere')}</div>`;
}
function refreshRowsOnly() { if (state.view === 'home' && state.lib.ready) renderRows(); }

/* ---------------- live ---------------- */
let liveBusy = false;
async function renderLivePage() {
  const wrap = $('#liveGrid');
  const chips = $('#liveChips');
  if (!state.lib.ready) {
    chips.innerHTML = '';
    wrap.innerHTML = `<div class="empty">${t('loading')}</div>`;
    if (liveBusy) return;
    liveBusy = true;
    try { await ensureLibs(); } catch { wrap.innerHTML = `<div class="empty">${t('errorGeneric')}</div>`; liveBusy = false; return; }
    liveBusy = false;
    if (state.view !== 'live') return;
  }
  renderChips(chips, 'live');
  wrap.innerHTML = '';
  const list = liveFiltered();
  if (!list.length) { $('#liveEmpty').hidden = false; return; }
  $('#liveEmpty').hidden = true;
  list.forEach(ch => wrap.appendChild(channelCard(ch, () => playLive(ch))));
}
function liveFiltered() {
  if (state.liveFilter === 'fav') return state.lib.live.filter(c => state.favs.has(favKey('live', c.id)));
  if (state.liveFilter !== 'all') return state.lib.live.filter(c => c.catId === state.liveFilter);
  return state.lib.live;
}
function renderChips(container, kind) {
  container.innerHTML = '';
  const cats = kind === 'live' ? state.lib.liveCats : kind === 'movies' ? state.lib.movieCats : state.lib.seriesCats;
  const sel = kind === 'live' ? state.liveFilter : kind === 'movies' ? state.movieFilter : state.seriesFilter;
  const make = (key, label, cls) => {
    const b = document.createElement('button');
    b.className = 'chip' + (sel === key ? ' active' : '') + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.addEventListener('click', () => {
      if (kind === 'live') { state.liveFilter = key; renderLivePage(); }
      if (kind === 'movies') { state.movieFilter = key; state.movieCount = 60; renderMoviesPage(); }
      if (kind === 'series') { state.seriesFilter = key; state.seriesCount = 60; renderSeriesPage(); }
    });
    container.appendChild(b);
  };
  make('all', t('all'));
  make('fav', t('favs'), 'favchip');
  cats.forEach(c => make(c.id, c.name));
}

/* ---------------- movies ---------------- */
let moviesBusy = false;
async function renderMoviesPage() {
  const grid = $('#movieGrid');
  const chips = $('#movieChips');
  if (!state.lib.ready) {
    chips.innerHTML = '';
    grid.innerHTML = `<div class="empty">${t('loading')}</div>`;
    if (moviesBusy) return;
    moviesBusy = true;
    try { await ensureLibs(); } catch { grid.innerHTML = `<div class="empty">${t('errorGeneric')}</div>`; moviesBusy = false; return; }
    moviesBusy = false;
    if (state.view !== 'movies') return;
  }
  renderChips(chips, 'movies');
  const list = movieFiltered();
  grid.innerHTML = '';
  $('#movieEmpty').hidden = list.length > 0;
  const slice = list.slice(0, state.movieCount);
  slice.forEach(m => grid.appendChild(pcard({ ...m, kind: 'movie' }, () => openMovie(m))));
  $('#movieMore').hidden = list.length <= state.movieCount;
}
function movieFiltered() {
  if (state.movieFilter === 'fav') return state.lib.movies.filter(m => state.favs.has(favKey('movie', m.id)));
  if (state.movieFilter !== 'all') return state.lib.movies.filter(m => m.catId === state.movieFilter);
  return state.lib.movies;
}

/* ---------------- series ---------------- */
let seriesBusy = false;
async function renderSeriesPage() {
  const grid = $('#seriesGrid');
  const chips = $('#seriesChips');
  if (!state.lib.ready) {
    chips.innerHTML = '';
    grid.innerHTML = `<div class="empty">${t('loading')}</div>`;
    if (seriesBusy) return;
    seriesBusy = true;
    try { await ensureLibs(); } catch { grid.innerHTML = `<div class="empty">${t('errorGeneric')}</div>`; seriesBusy = false; return; }
    seriesBusy = false;
    if (state.view !== 'series') return;
  }
  renderChips(chips, 'series');
  const list = seriesFiltered();
  grid.innerHTML = '';
  $('#seriesEmpty').hidden = list.length > 0;
  list.slice(0, state.seriesCount).forEach(s => grid.appendChild(pcard({ ...s, kind: 'series' }, () => openSeries(s))));
  $('#seriesMore').hidden = list.length <= state.seriesCount;
}
function seriesFiltered() {
  if (state.seriesFilter === 'fav') return state.lib.series.filter(s => state.favs.has(favKey('series', s.id)));
  if (state.seriesFilter !== 'all') return state.lib.series.filter(s => s.catId === state.seriesFilter);
  return state.lib.series;
}

/* ---------------- search ---------------- */
let searchTimer = null;
function initSearch() {
  if (state.search.ready) return;
  ensureLibs().then(() => {
    if (state.search.ready) return;
    state.search.movieIdx = state.lib.movies.map(m => ({ item: m, hay: norm(m.name + ' ' + (state.lib.movieCats.find(c => c.id === m.catId)?.name || '')) }));
    state.search.seriesIdx = state.lib.series.map(s => ({ item: s, hay: norm(s.name + ' ' + (state.lib.seriesCats.find(c => c.id === s.catId)?.name || '')) }));
    state.search.channelIdx = state.lib.live.map(c => ({ item: c, hay: norm(c.name + ' ' + c.num) }));
    state.search.ready = true;
    runSearch($('#searchInput').value);
  }).catch(() => {});
}
function onSearchInput() {
  const v = $('#searchInput').value;
  $('#searchClear').hidden = !v;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runSearch(v), 180);
}
function runSearch(raw) {
  const q = norm(raw).trim();
  const wrap = $('#searchResults');
  if (!q) {
    wrap.innerHTML = `<div class="empty">${t('searchIdle')}</div>`;
    return;
  }
  if (!state.search.ready) { wrap.innerHTML = `<div class="empty">${t('loading')}</div>`; return; }
  const movies = state.search.movieIdx.filter(x => x.hay.includes(q)).slice(0, 30).map(x => x.item);
  const series = state.search.seriesIdx.filter(x => x.hay.includes(q)).slice(0, 30).map(x => x.item);
  const channels = state.search.channelIdx.filter(x => x.hay.includes(q)).slice(0, 24).map(x => x.item);
  wrap.innerHTML = '';
  if (channels.length) {
    const sec = document.createElement('section');
    sec.className = 'row';
    const h = document.createElement('h2');
    h.className = 'row-title';
    h.textContent = t('searchChannels');
    sec.appendChild(h);
    const sc = document.createElement('div');
    sc.className = 'hscroll';
    channels.forEach(ch => {
      const el = channelCard(ch, () => playLive(ch));
      el.style.width = '112px';
      sc.appendChild(el);
    });
    sec.appendChild(sc);
    wrap.appendChild(sec);
  }
  if (movies.length) wrap.appendChild(hscroll(t('searchMovies'), movies, m => pcard({ ...m, kind: 'movie' }, () => openMovie(m))));
  if (series.length) wrap.appendChild(hscroll(t('searchSeries'), series, s => pcard({ ...s, kind: 'series' }, () => openSeries(s))));
  if (!channels.length && !movies.length && !series.length) {
    wrap.innerHTML = `<div class="empty"></div>`;
    wrap.firstChild.textContent = t('searchNoResults', { q: raw });
  }
}

/* ---------------- stream urls ---------------- */
const enc = encodeURIComponent;
function uaParam() { return state.streamUa && state.streamUa !== 'vlc' ? '&ua=' + state.streamUa : ''; }
function mediaBase() { return state.liveBase || state.streamBase || state.session.server; }
function liveUrl(ch) {
  const cfg = state.liveCfg;
  if (cfg) return `${cfg.origin}/live/${enc(cfg.user)}/${enc(cfg.pass)}/${enc(ch.id)}.${cfg.ext}`;
  return `${mediaBase()}/live/${enc(state.session.user)}/${enc(state.session.pass)}/${enc(ch.id)}.m3u8`;
}
function movieUrl(m) { return `${mediaBase()}/movie/${enc(state.session.user)}/${enc(state.session.pass)}/${enc(m.id)}.${m.ext || 'mp4'}`; }
function episodeUrl(ep) { return `${mediaBase()}/series/${enc(state.session.user)}/${enc(state.session.pass)}/${enc(ep.id)}.${ep.ext || 'mp4'}`; }

function applyServerInfo(data) {
  const si = data && (data.server_info || (data.user_info && data.user_info.server_info));
  if (!si || !si.url) return;
  const host = String(si.url).trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!host) return;
  let proto = String(si.server_protocol || '').toLowerCase();
  if (proto !== 'https' && proto !== 'http') proto = location.protocol === 'https:' ? 'https' : 'http';
  const port = String(si.https_port || si.port || '').trim();
  const def = proto === 'https' ? '443' : '80';
  const hasPort = /:\d+$/.test(host);
  const base = `${proto}://${host}${!hasPort && port && port !== def ? ':' + port : ''}`;
  if (state.streamBase !== base) {
    state.streamBase = base;
    state.liveBase = null;
    store.del('liveBase:' + state.accountKey);
  }
  store.set('streamBase:' + state.accountKey, base);
}

async function refreshServerInfo() {
  if (state.m3uMode || !state.session || !state.session.server) return;
  try { applyServerInfo(await httpJson(apiUrl({}))); } catch {}
}

function streamBases() {
  const out = [];
  const add = (b) => {
    b = String(b || '').replace(/\/+$/, '');
    if (b && !out.includes(b)) out.push(b);
  };
  add(state.streamBase);
  add(state.session.server);
  try {
    const proto = new URL(state.session.server).protocol;
    const host = new URL(state.session.server).hostname;
    add(`${proto === 'https:' ? 'http' : 'https'}://${host}`);
    for (const p of ['25461', '8080', '8880']) add(`http://${host}:${p}`);
  } catch {}
  return out;
}

async function probeUrl(u, ua) {
  try {
    const r = await fetch(`probe?url=${enc(u)}${ua && ua !== 'vlc' ? '&ua=' + ua : ''}`, { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

async function verifyStream(u) {
  const order = state.streamUa === 'web' ? ['web', 'vlc'] : ['vlc', 'web'];
  for (const ua of order) {
    const d = await probeUrl(u, ua);
    if (d && d.status && d.status < 400) {
      const ct = String(d.contentType || '').toLowerCase();
      if (/mpegurl|video/.test(ct) || /^#EXTM3U/.test(d.head || '')) {
        if (state.streamUa !== ua) { state.streamUa = ua; store.set('streamUa:' + state.accountKey, ua); }
        return true;
      }
    }
  }
  return false;
}

function liveCandidate(item, base, user, pass, ext) {
  return `${base}/live/${enc(user)}/${enc(pass)}/${enc(item.id)}.${ext}`;
}

function safeDecode(s) { try { return decodeURIComponent(s); } catch { return s; } }

// Descarga la lista M3U oficial del panel y lee la primera URL real de canal:
// asi conocemos host, puerto y extension verdaderos aunque la API este en otro sitio.
// Prueba varias variantes de get.php y acepta URLs con o sin extension (.m3u8/.ts).
async function discoverFromPlaylist() {
  if (!state.hasProxy) return null;
  const u = state.session.user, p = state.session.pass;
  const outs = ['m3u8', 'ts', ''];
  for (const base of streamBases()) {
    for (const out of outs) {
      const gp = `${base}/get.php?username=${enc(u)}&password=${enc(p)}&type=m3u_plus${out ? '&output=' + out : ''}`;
      let res;
      try { res = await fetch(`proxy?url=${enc(gp)}`, { cache: 'no-store' }); } catch { continue; }
      if (!res.ok || !res.body) { try { res.body && await res.body.cancel(); } catch {} continue; }
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (/text\/html/.test(ct)) { try { await res.body.cancel(); } catch {} continue; }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '', total = 0, found = null;
      try {
        while (!found && total < 900000) {
          const { value, done } = await reader.read();
          if (done) break;
          total += value.length;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop() || '';
          for (const line of lines) {
            const s = line.trim();
            if (!s || s.startsWith('#')) continue;
            const m = s.match(/^(https?:\/\/[^\s\/]+)\/live\/([^\s\/]+)\/([^\s\/]+)\/([^\/\s?#]+?)(?:\.(m3u8|ts))?(?:\?[^\s]*)?$/i);
            if (m) { found = m; break; }
          }
        }
      } catch {}
      try { await reader.cancel(); } catch {}
      if (found) {
        const cfg = { origin: found[1], user: safeDecode(found[2]), pass: safeDecode(found[3]), ext: (found[5] || 'm3u8').toLowerCase() };
        state.liveCfg = cfg;
        store.set('liveCfg:' + state.accountKey, cfg);
        return cfg;
      }
    }
  }
  return null;
}

// Origen real deducido de los direct_source que ya entrega la API del panel.
function cfgFromDirect() {
  for (const c of state.lib.live || []) {
    const m = (c.direct || '').match(/^(https?:\/\/[^\/]+)\/live\/([^\/]+)\/([^\/]+)\//);
    if (m) return { origin: m[1], user: safeDecode(m[2]), pass: safeDecode(m[3]), ext: 'm3u8' };
  }
  return null;
}

// Camino rapido (mismo que las apps que si funcionan): usar direct_source del
// panel o la URL estandar del canal y abrirla tal cual en el reproductor.
function resolveLiveUrl(item) {
  const s = state.session;
  if (item && item.direct) return item.direct;
  if (item && item.url) return item.url;
  const cfg = state.liveCfg;
  if (cfg) return liveCandidate(item, cfg.origin, cfg.user, cfg.pass, cfg.ext);
  if (state.liveBase) return liveCandidate(item, state.liveBase, s.user, s.pass, 'm3u8');
  return liveCandidate(item, s.server, s.user, s.pass, 'm3u8');
}

// Solo corre cuando fallaron el directo y el proxy: sondea puertos/UA y la
// lista M3U del panel para encontrar una URL que si responda.
async function probeLiveBest(item) {
  const s = state.session;
  if (!state.hasProxy || !s || !s.server) return '';
  if (state.liveCfg) {
    const cfg = state.liveCfg;
    const exts = [cfg.ext, 'm3u8', 'ts'].filter((v, i, a) => a.indexOf(v) === i);
    for (const ext of exts) {
      const u = liveCandidate(item, cfg.origin, cfg.user, cfg.pass, ext);
      if (await verifyStream(u)) return u;
    }
    state.liveCfg = null;
    store.del('liveCfg:' + state.accountKey);
  }
  if (state.liveBase) {
    const u = liveCandidate(item, state.liveBase, s.user, s.pass, 'm3u8');
    if (await verifyStream(u)) return u;
    state.liveBase = null;
    store.del('liveBase:' + state.accountKey);
  }
  const dc = cfgFromDirect();
  if (dc && !(state.liveCfg && state.liveCfg.origin === dc.origin)) {
    const u = liveCandidate(item, dc.origin, dc.user, dc.pass, 'm3u8');
    if (await verifyStream(u)) {
      state.liveCfg = dc;
      store.set('liveCfg:' + state.accountKey, dc);
      return u;
    }
  }
  const cfg = await discoverFromPlaylist();
  if (cfg) {
    const first = liveCandidate(item, cfg.origin, cfg.user, cfg.pass, cfg.ext);
    if (await verifyStream(first)) return first;
    const alt = liveCandidate(item, cfg.origin, cfg.user, cfg.pass, cfg.ext === 'm3u8' ? 'ts' : 'm3u8');
    if (await verifyStream(alt)) return alt;
    return first;
  }
  const checks = await Promise.all(streamBases().map(async (b) => {
    const u = liveCandidate(item, b, s.user, s.pass, 'm3u8');
    return (await verifyStream(u)) ? { b, u } : null;
  }));
  const hit = checks.find(Boolean);
  if (hit) {
    state.liveBase = hit.b;
    store.set('liveBase:' + state.accountKey, hit.b);
    return hit.u;
  }
  return '';
}

/* ---------------- details ---------------- */
const OPENERS = {};
async function openMovie(m) {
  state.detail = { kind: 'movie', movie: m };
  fillDetail({ title: m.name, poster: m.poster, backdrop: m.poster, meta: [m.rating ? '★ ' + m.rating : ''].filter(Boolean).join(' · '), plot: '', showFav: true, favOn: state.favs.has(favKey('movie', m.id)) });
  $('#detPlay').onclick = () => { closeModal('modalDetail'); playMovie(m); };
  $('#detFav').onclick = () => { toggleFav(favKey('movie', m.id)); $('#detFav').classList.toggle('on', state.favs.has(favKey('movie', m.id))); refreshRowsOnly(); };
  $('#detFav').classList.toggle('on', state.favs.has(favKey('movie', m.id)));
  $('#detEpisodes').innerHTML = '';
  $('#modalDetail').hidden = false;
  if (state.m3uMode) return;
  try {
    const info = await api({ action: 'get_vod_info', vod_id: m.id }, DETAIL_TTL);
    const d = info && info.info || {};
    if (state.detail && state.detail.movie === m) {
      const plot = $('#detPlot');
      plot.textContent = d.plot || d.description || '';
      plot.hidden = !plot.textContent;
      const md = info.movie_data || {};
      if (md.container_extension) m.ext = md.container_extension;
      const parts = [d.genre, d.releaseDate ? d.releaseDate.slice(0, 4) : '', d.duration, m.rating ? '★ ' + m.rating : ''].filter(Boolean);
      $('#detMeta').textContent = parts.join(' · ');
      const img = $('#detBackdrop');
      if (d.backdrop_path || d.movie_image) { img.src = d.backdrop_path || d.movie_image; }
    }
  } catch {}
}
async function openSeries(s) {
  state.detail = { kind: 'series', series: s, queue: null };
  fillDetail({ title: s.name, poster: s.poster, backdrop: s.poster, meta: [s.rating ? '★ ' + s.rating : ''].filter(Boolean).join(' · '), plot: s.plot || '', showFav: true, favOn: state.favs.has(favKey('series', s.id)) });
  $('#detPlay').onclick = () => {
    if (!state.detail || !state.detail.queue) { toast(t('loading')); return; }
    closeModal('modalDetail');
    openPlayer(state.detail.queue, 0, 'vod');
  };
  $('#detFav').onclick = () => { toggleFav(favKey('series', s.id)); $('#detFav').classList.toggle('on', state.favs.has(favKey('series', s.id))); refreshRowsOnly(); };
  $('#detFav').classList.toggle('on', state.favs.has(favKey('series', s.id)));
  $('#detEpisodes').innerHTML = '';
  $('#modalDetail').hidden = false;
  if (state.m3uMode) {
    $('#detPlay').onclick = () => { closeModal('modalDetail'); openPlayer([{ id: s.id, title: s.name, sub: '', poster: s.poster, ext: s.ext || 'mp4', url: s.url || '' }], 0, 'vod'); };
    return;
  }
  try {
    const info = await api({ action: 'get_series_info', series_id: s.id }, DETAIL_TTL);
    if (!state.detail || state.detail.series !== s) return;
    const di = info.info || {};
    if (!s.plot && di.plot) {
      s.plot = di.plot;
      const plot = $('#detPlot');
      plot.textContent = di.plot;
      plot.hidden = false;
    }
    if (di.genre || di.releaseDate) {
      const parts = [di.genre, di.releaseDate ? di.releaseDate.slice(0, 4) : '', s.rating ? '★ ' + s.rating : ''].filter(Boolean);
      $('#detMeta').textContent = parts.join(' · ');
    }
    if (di.backdrop_path) $('#detBackdrop').src = di.backdrop_path;
    const epsWrap = $('#detEpisodes');
    epsWrap.innerHTML = '';
    const episodesMap = info.episodes || {};
    const seasons = Object.keys(episodesMap).map(Number).sort((a, b) => a - b);
    const queue = [];
    seasons.forEach(season => {
      const list = (episodesMap[season] || []).slice().sort((a, b) => (Number(a.episode_num) || 0) - (Number(b.episode_num) || 0));
      const head = document.createElement('div');
      head.className = 'season-head';
      head.textContent = t('season', { n: season });
      epsWrap.appendChild(head);
      list.forEach(ep => {
        const entry = {
          id: String(ep.id),
          title: s.name,
          sub: `${t('episode', { n: season, m: ep.episode_num || '' })}${ep.title ? ' · ' + ep.title : ''}`,
          poster: ep.info?.movie_image || s.poster,
          seriesId: s.id, seriesName: s.name, seriesPoster: s.poster,
          season, episodeNum: ep.episode_num || '',
          ext: ep.container_extension || 'mp4'
        };
        queue.push(entry);
        const row = document.createElement('button');
        row.className = 'ep-row';
        row.innerHTML = `<span class="ep-num"></span><span class="ep-info"><span class="ep-title"></span><span class="ep-sub"></span></span><span class="ep-play"></span>`;
        row.querySelector('.ep-num').textContent = ep.episode_num || '·';
        row.querySelector('.ep-title').textContent = ep.title || t('episode', { n: season, m: ep.episode_num || '' });
        row.querySelector('.ep-sub').textContent = ep.info?.duration ? ep.info.duration : '';
        row.querySelector('.ep-play').textContent = t('play');
        row.addEventListener('click', () => {
          closeModal('modalDetail');
          openPlayer(queue, queue.indexOf(entry), 'vod');
        });
        epsWrap.appendChild(row);
      });
    });
    state.detail.queue = queue;
    if (!queue.length) epsWrap.innerHTML = `<div class="empty">${t('nothingHere')}</div>`;
  } catch {
    $('#detEpisodes').innerHTML = `<div class="empty">${t('errorGeneric')}</div>`;
  }
}
async function openSeriesById(id) {
  let s = state.lib.series.find(x => x.id === id);
  if (!s) {
    if (state.m3uMode) return;
    try {
      const data = await api({ action: 'get_series_info', series_id: id }, DETAIL_TTL);
      const n = Object.values(data.episodes || {})[0]?.[0] || {};
      s = { id, name: n.series_name || '', poster: data.info?.cover || '', plot: data.info?.plot || '', catId: '' };
    } catch { return; }
  }
  openSeries(s);
}
function fillDetail({ title, poster, backdrop, meta, plot, showFav, favOn }) {
  $('#detTitle').textContent = title;
  $('#detPoster').src = poster || 'icons/icon-192.png';
  $('#detPoster').onerror = () => { $('#detPoster').src = 'icons/icon-192.png'; };
  $('#detBackdrop').src = backdrop || poster || '';
  $('#detBackdrop').style.visibility = backdrop ? 'visible' : 'hidden';
  $('#detMeta').textContent = meta || '';
  $('#detPlot').textContent = plot || '';
  $('#detPlot').hidden = !plot;
  $('#detFav').hidden = !showFav;
  $('#detFav').classList.toggle('on', !!favOn);
}

/* ---------------- player ---------------- */
const P = {
  queue: [], index: 0, mode: 'vod', hls: null, hideTimer: null, seekDragging: false,
  currentKey: null, saveTick: 0, epgToken: 0,
  liveItem: null, phase: 'done', fallbackBusy: false, rawUrl: '', currentUrl: ''
};
const video = $('#video');
const playerUi = $('#playerUi');
function loadHlsLib() {
  return new Promise((resolve, reject) => {
    if (window.Hls) return resolve(window.Hls);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
    s.onload = () => resolve(window.Hls);
    s.onerror = () => reject(new Error('hls'));
    document.head.appendChild(s);
  });
}
function playerSpinner(show) { $('#pSpinner').hidden = !show; }
function playerError(msg) {
  $('#pErrorText').textContent = msg;
  $('#pError').hidden = false;
  playerSpinner(false);
}
function updatePlayIcons() {
  const icon = video.paused ? '#i-play' : '#i-pause';
  $('#pPlay').innerHTML = `<svg class="ic"><use href="${icon}"/></svg>`;
}
function showUi() {
  playerUi.classList.remove('hidden-ui');
  clearTimeout(P.hideTimer);
  if (!video.paused) P.hideTimer = setTimeout(() => playerUi.classList.add('hidden-ui'), 4500);
}
function toggleUi() {
  if (playerUi.classList.contains('hidden-ui')) showUi();
  else { clearTimeout(P.hideTimer); playerUi.classList.add('hidden-ui'); }
}

async function openPlayer(queue, index, mode) {
  P.queue = queue; P.index = index; P.mode = mode;
  P.saveTick = 0;
  const item = queue[index];
  $('#player').hidden = false;
  $('#pError').hidden = true;
  $('#pTitle').textContent = item.seriesName || item.title || item.name || '';
  $('#pSub').textContent = item.sub || '';
  const isLive = mode === 'live';
  $('#pProgressWrap').hidden = isLive;
  $('#pCur').hidden = isLive;
  $('#pDur').hidden = isLive;
  $('#pLiveTag').hidden = !isLive;
  $('#pPrev').hidden = queue.length < 2;
  $('#pNext').hidden = queue.length < 2;
  $('#pFwd10').hidden = isLive;
  $('#pBack10').hidden = isLive;
  showUi();
  updatePlayIcons();
  await attachSource(item, isLive);
  if (isLive) loadEpg(item);
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {}); } catch {}
}
function resolveItemUrl(item, isLive) {
  return isLive ? (item.url || liveUrl(item)) : (item.url || item.customUrl || movieOrEpUrl(item));
}
function secureStream(u) {
  return (location.protocol === 'https:' && u.startsWith('http://')) ? 'https://' + u.slice(7) : u;
}
function movieOrEpUrl(item) {
  if (item.seriesId) return episodeUrl(item);
  return movieUrl({ id: item.id, ext: item.ext });
}
function hlsPlaybackUrl(raw) {
  return state.hasProxy ? `hlsp?url=${enc(raw)}${uaParam()}` : secureStream(raw);
}
async function attachSource(item, isLive) {
  $('#pError').hidden = true;
  P.fallbackBusy = false;
  P.liveItem = isLive ? item : null;
  P.phase = isLive ? 'direct' : 'done';
  P.currentKey = isLive ? null : (item.seriesId ? `ep:${item.id}` : `movie:${item.id}`);
  if (isLive) {
    // Como las apps que si funcionan: abrir la URL directa del panel tal cual.
    const raw = resolveLiveUrl(item);
    await startPlayback(raw, secureStream(raw), true);
  } else {
    const raw = resolveItemUrl(item, false);
    await startPlayback(raw, hlsPlaybackUrl(raw), false);
  }
}
async function startPlayback(raw, playUrl, isLive) {
  playerSpinner(true);
  cleanupHls();
  video.pause();
  video.removeAttribute('src');
  video.load();
  P.rawUrl = raw;
  P.currentUrl = playUrl;
  if (isLive && !video.canPlayType('application/vnd.apple.mpegurl')) {
    try {
      const Hls = await loadHlsLib();
      if (Hls && Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: false, backBufferLength: 30, maxBufferLength: 20 });
        P.hls = hls;
        hls.on(Hls.Events.ERROR, (ev, data) => { if (data && data.fatal) liveFallback(); });
        hls.loadSource(playUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => showUi()); });
        return;
      }
    } catch {}
  }
  video.src = playUrl;
  video.play().catch(() => showUi());
}
// Cadena de respaldo solo cuando falla el camino directo.
async function liveFallback() {
  if (P.mode !== 'live' || P.phase === 'done' || P.fallbackBusy || $('#player').hidden) return;
  P.fallbackBusy = true;
  const item = P.liveItem;
  try {
    if (P.phase === 'direct') {
      P.phase = 'proxy';
      if (state.hasProxy) {
        await startPlayback(P.rawUrl, hlsPlaybackUrl(P.rawUrl), true);
        return;
      }
    }
    if (P.phase === 'proxy' && state.hasProxy) {
      P.phase = 'probe';
      playerSpinner(true);
      const best = await probeLiveBest(item);
      if (best && P.liveItem === item && !$('#player').hidden) {
        await startPlayback(best, hlsPlaybackUrl(best), true);
        return;
      }
    }
    P.phase = 'done';
    showLiveError();
  } finally {
    P.fallbackBusy = false;
  }
}
function showLiveError() {
  const code = (video.error && video.error.code) || 0;
  let host = '';
  try { host = new URL(P.currentUrl || '').host; } catch {}
  let msg = t('playbackError') + '. ' + (state.hasProxy ? t('liveHint') : t('staticLiveHint'));
  if (host) msg += ` [${host} · ${code || '?'}]`;
  playerError(msg);
  if (state.hasProxy && P.rawUrl) {
    fetch('probe?url=' + enc(P.rawUrl) + uaParam()).then(r => r.json()).then(d => {
      if (d && d.status) {
        const ct = (d.contentType || 'sin tipo').split(';')[0];
        $('#pErrorText').textContent += ` [HTTP ${d.status} · ${ct}]`;
      }
    }).catch(() => {});
  }
}
function cleanupHls() {
  if (P.hls) { try { P.hls.destroy(); } catch {} P.hls = null; }
}
function closePlayer() {
  try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch {}
  clearTimeout(P.hideTimer);
  P.epgToken++;
  P.liveItem = null;
  P.phase = 'done';
  P.fallbackBusy = false;
  persistPosition(true);
  video.pause();
  cleanupHls();
  video.removeAttribute('src');
  video.load();
  $('#player').hidden = true;
  $('#pError').hidden = true;
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
}
function playMovie(m) {
  const item = { id: m.id, title: m.name, sub: '', poster: m.poster, ext: m.ext || 'mp4', url: m.url || '' };
  return openPlayer([item], 0, 'vod');
}
function playLive(ch) {
  const list = liveFiltered().length ? liveFiltered() : state.lib.live;
  const idx = Math.max(0, list.findIndex(c => c.id === ch.id));
  const queue = list.map(c => ({ id: c.id, name: c.name, num: c.num, icon: c.icon, url: c.url, direct: c.direct }));
  openPlayer(queue, idx, 'live');
}
function seekBy(delta) {
  if (P.mode === 'live') return;
  const dur = video.duration;
  if (!isFinite(dur) || dur <= 0) return;
  video.currentTime = Math.min(dur - 0.5, Math.max(0, video.currentTime + delta));
  showUi();
}
function step(dir) {
  const next = P.index + dir;
  if (next < 0 || next >= P.queue.length) return;
  persistPosition(true);
  P.index = next;
  const item = P.queue[next];
  $('#pTitle').textContent = item.seriesName || item.title || item.name || '';
  $('#pSub').textContent = item.sub || '';
  if (P.mode === 'live') { loadEpg(item); }
  attachSource(item, P.mode === 'live');
  showUi();
}

/* progress & time */
video.addEventListener('timeupdate', () => {
  if (P.mode === 'live') return;
  const dur = video.duration;
  if (!isFinite(dur) || dur <= 0) return;
  if (!P.seekDragging) {
    $('#pRange').value = String(Math.round((video.currentTime / dur) * 1000));
    $('#pCur').textContent = fmtTime(video.currentTime);
  }
  $('#pDur').textContent = fmtTime(dur);
  P.saveTick++;
  if (P.saveTick % 20 === 0) persistPosition(false);
});
video.addEventListener('loadedmetadata', () => {
  if (P.mode !== 'live') {
    $('#pDur').textContent = fmtTime(video.duration);
    const h = P.currentKey && state.hist[P.currentKey];
    if (h && h.position > 5 && video.duration && h.position < video.duration - 10) {
      video.currentTime = h.position;
      toast(`▶ ${fmtTime(h.position)}`);
    }
  }
});
video.addEventListener('waiting', () => playerSpinner(true));
video.addEventListener('playing', () => { playerSpinner(false); updatePlayIcons(); showUi(); });
video.addEventListener('play', updatePlayIcons);
video.addEventListener('pause', () => { updatePlayIcons(); showUi(); persistPosition(false); });
video.addEventListener('ended', () => {
  if (P.mode === 'vod' && P.index < P.queue.length - 1) { step(1); return; }
  if (P.mode === 'vod' && P.currentKey && state.hist[P.currentKey]) {
    state.hist[P.currentKey].position = 0;
    persistHist();
  }
  if (P.mode === 'live') return;
  closePlayer();
});
video.addEventListener('error', () => {
  if ($('#player').hidden) return;
  if (P.mode === 'live') {
    if (!P.hls) liveFallback();
    return;
  }
  const item = P.queue[P.index];
  const ext = (item && item.ext || '').toLowerCase();
  const code = (video.error && video.error.code) || 0;
  let host = '';
  try { host = new URL(P.currentUrl || '').host; } catch {}
  let msg = t('playbackError') + '. ';
  if (['mkv','avi','wmv','mov','flv'].includes(ext)) msg += `Formato .${ext} no compatible con este navegador. Prueba la app Android de Perrillos TV.`;
  else msg += 'Revisa tu conexión o prueba otro contenido.';
  if (host) msg += ` [${host} · ${code || '?'}]`;
  playerError(msg);
  if (state.hasProxy && P.rawUrl) {
    fetch('probe?url=' + encodeURIComponent(P.rawUrl) + uaParam()).then(r => r.json()).then(d => {
      if (d && d.status) {
        const ct = (d.contentType || 'sin tipo').split(';')[0];
        $('#pErrorText').textContent += ` [HTTP ${d.status} · ${ct}]`;
      }
    }).catch(() => {});
  }
});
video.addEventListener('stalled', () => playerSpinner(true));

/* player controls */
$('#pBack').addEventListener('click', closePlayer);
$('#pErrorClose').addEventListener('click', () => { $('#pError').hidden = true; closePlayer(); });
$('#pPlay').addEventListener('click', () => { if (video.paused) video.play().catch(() => {}); else video.pause(); showUi(); });
$('#pFwd10').addEventListener('click', () => seekBy(10));
$('#pBack10').addEventListener('click', () => seekBy(-10));
$('#pPrev').addEventListener('click', () => step(-1));
$('#pNext').addEventListener('click', () => step(1));
$('#pFull').addEventListener('click', () => {
  try {
    if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  } catch {}
});
$('#pRange').addEventListener('input', () => {
  P.seekDragging = true;
  const dur = video.duration;
  if (isFinite(dur) && dur > 0) {
    $('#pCur').textContent = fmtTime(($('#pRange').value / 1000) * dur);
  }
});
$('#pRange').addEventListener('change', () => {
  const dur = video.duration;
  if (isFinite(dur) && dur > 0) video.currentTime = ($('#pRange').value / 1000) * dur;
  P.seekDragging = false;
});
video.addEventListener('click', toggleUi);

/* resume positions */
function persistPosition(final) {
  if (P.mode !== 'vod' || !P.currentKey) return;
  if (!isFinite(video.duration) || video.duration <= 0) return;
  const item = P.queue[P.index];
  const entry = state.hist[P.currentKey] || {};
  const updated = {
    ...entry,
    id: item.id,
    title: item.seriesName || item.title,
    seriesName: item.seriesName || '',
    seriesPoster: item.seriesPoster || '',
    poster: item.seriesPoster || item.poster || '',
    seriesId: item.seriesId || '',
    season: item.season || '',
    episodeNum: item.episodeNum || '',
    ext: item.ext || 'mp4',
    position: video.currentTime || 0,
    duration: video.duration,
    updatedAt: Date.now()
  };
  if (final && updated.position < 10) {
    updated.position = 0;
  }
  state.hist[P.currentKey] = updated;
  persistHist();
}

/* live EPG */
async function loadEpg(ch) {
  if (state.m3uMode || !state.session || !state.session.server) return;
  const token = ++P.epgToken;
  try {
    const data = await api({ action: 'get_short_epg', stream_id: ch.id, limit: 2 }, 2 * 60 * 1000);
    if (token !== P.epgToken) return;
    const listings = (data && data.epg_listings) || [];
    const listing = listings.find(x => String(x.now_playing) === '1') || listings[0];
    if (!listing) return;
    const title = decodeEpg(listing.title);
    const start = Number(listing.start_timestamp);
    const stop = Number(listing.stop_timestamp);
    let range = '';
    if (start && stop && stop > start) {
      const f = ts => new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      range = ` · ${f(start)} – ${f(stop)}`;
    }
    if (token !== P.epgToken) return;
    $('#pSub').textContent = (title || '') + range;
  } catch {}
}
function decodeEpg(v) {
  if (!v) return '';
  try {
    const bytes = Uint8Array.from(atob(v), c => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch { return v; }
}

/* ---------------- settings ---------------- */
function renderSettings() {
  $('#setProfileName').textContent = state.profile.name;
  $('#setProfileKids').textContent = '';
  $('#setKids').checked = !!state.profile.kids;
  $('#setPinState').textContent = state.profile.pin ? t('pinActive') : t('pinNone');
  $('#setLang').value = state.settings.lang;
  $('#setVersion').textContent = 'web 1.0.8';
}

/* ---------------- install ---------------- */
function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function isAndroid() {
  return /android/i.test(navigator.userAgent);
}
function shareUrl() { return location.href.split('#')[0]; }
async function copyLink() {
  const url = shareUrl();
  try { await navigator.clipboard.writeText(url); toast(t('copied')); }
  catch { window.prompt(t('copyLink'), url); }
}
function openInstall() {
  const body = $('#installBody');
  const actions = $('#installActions');
  body.innerHTML = '';
  actions.innerHTML = '';
  if (isStandalone()) {
    body.innerHTML = `<p>${t('installed')}</p>`;
  } else if (isIOS()) {
    body.innerHTML = `<p>${t('installIosLead')}</p><ol>
      <li>${t('installIosStep1')}</li>
      <li>${t('installIosStep2')}</li>
      <li>${t('installIosStep3')}</li>
      <li>${t('installIosStep4')}</li></ol>
      <p class="share-link">${shareUrl()}</p>`;
    const b1 = document.createElement('button');
    b1.className = 'btn ghost';
    b1.textContent = t('shareLink');
    b1.addEventListener('click', () => {
      if (navigator.share) navigator.share({ title: 'Perrillos TV', url: shareUrl() }).catch(() => {});
      else copyLink();
    });
    const b2 = document.createElement('button');
    b2.className = 'btn ghost';
    b2.textContent = t('copyLink');
    b2.addEventListener('click', copyLink);
    actions.append(b1, b2);
  } else {
    const lead = isAndroid() ? t('installAndroidLead') : t('installDesktopLead');
    body.innerHTML = `<p>${lead}</p><ol>
      <li>${t('installAndroidStep1')}</li>
      <li>${t('installAndroidStep2')}</li>
      ${isAndroid() ? `<li>${t('installAndroidStep3')}</li>` : ''}</ol>
      ${isAndroid() ? '' : `<p class="share-link">${shareUrl()}</p>`}`;
    if (state.deferredInstall) {
      const b = document.createElement('button');
      b.className = 'btn primary';
      b.textContent = t('installNow');
      b.addEventListener('click', async () => {
        state.deferredInstall.prompt();
        let outcome = '';
        try { outcome = (await state.deferredInstall.userChoice).outcome; } catch {}
        if (outcome === 'accepted') state.deferredInstall = null;
        $('#modalInstall').hidden = true;
      });
      actions.appendChild(b);
    }
    const b2 = document.createElement('button');
    b2.className = 'btn ghost';
    b2.textContent = t('copyLink');
    b2.addEventListener('click', copyLink);
    actions.appendChild(b2);
  }
  $('#modalInstall').hidden = false;
}

/* ---------------- wiring ---------------- */
function wire() {
  $('#loginForm').addEventListener('submit', doLogin);
  $('#tabXtream').addEventListener('click', () => setLoginMode('xtream'));
  $('#tabM3u').addEventListener('click', () => setLoginMode('m3u'));
  $('#btnInstallLogin').addEventListener('click', openInstall);
  $('#btnInstallSettings').addEventListener('click', openInstall);
  $('#btnLogoutProfiles').addEventListener('click', logout);
  $('#btnLogout').addEventListener('click', logout);
  $('#btnAddProfile').addEventListener('click', () => openProfileEditor(null));
  $('#profSave').addEventListener('click', saveProfileEditor);
  $('#profDelete').addEventListener('click', deleteProfileEditor);
  $('#pinCancel').addEventListener('click', () => { $('#modalPin').hidden = true; });

  $$('[data-close]').forEach(b => b.addEventListener('click', () => { $('#' + b.dataset.close).hidden = true; }));
  $$('.modal').forEach(m => m.addEventListener('click', ev => { if (ev.target === m) m.hidden = true; }));

  $$('#tabbar .tab').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
  $('#btnSearchTop').addEventListener('click', () => go('search'));
  $('#btnSettings').addEventListener('click', () => go('settings'));
  $('#searchInput').addEventListener('input', onSearchInput);
  $('#searchClear').addEventListener('click', () => { $('#searchInput').value = ''; onSearchInput(); $('#searchInput').focus(); });
  $('#movieMore').addEventListener('click', () => { state.movieCount += 60; renderMoviesPage(); });
  $('#seriesMore').addEventListener('click', () => { state.seriesCount += 60; renderSeriesPage(); });

  $('#btnSwitchProfile').addEventListener('click', showProfiles);
  $('#setKids').addEventListener('change', () => {
    const p = state.profiles.find(x => x.id === state.profile.id);
    if (p) { p.kids = $('#setKids').checked; saveProfiles(); }
    state.profile.kids = $('#setKids').checked;
    renderSettings();
    resetLibs();
    toast(state.profile.kids ? t('kidsMode') + ' ON' : t('kidsMode') + ' OFF');
  });
  $('#setLang').addEventListener('change', () => {
    state.settings.lang = $('#setLang').value;
    store.set('settings', state.settings);
    document.documentElement.lang = state.settings.lang;
    applyI18n();
    showView(state.view);
  });
  $('#btnSetPin').addEventListener('click', openPinSetup);
  $('#pinRemove').addEventListener('click', clearPin);
  $('#btnClearCache').addEventListener('click', async () => {
    Object.keys(localStorage).filter(k => k.startsWith('cache:')).forEach(k => store.del(k));
    resetLibs();
    try {
      if ('caches' in window) {
        const ks = await caches.keys();
        await Promise.all(ks.map(k => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
    } catch {}
    toast('OK');
    setTimeout(() => location.reload(), 500);
  });

  window.addEventListener('hashchange', () => {
    if (!state.profile) return;
    const name = (location.hash || '#/home').replace('#/', '') || 'home';
    const valid = ['home','live','movies','series','search','settings'];
    showView(valid.includes(name) ? name : 'home');
  });
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    state.deferredInstall = ev;
  });
  window.addEventListener('appinstalled', () => { state.deferredInstall = null; });
}

function logout() {
  store.del('session');
  state.session = null;
  state.m3uMode = false;
  state.profile = null;
  state.accountKey = '';
  showLogin();
}

/* ---------------- boot ---------------- */
async function boot() {
  document.documentElement.lang = state.settings.lang;
  applyI18n();
  wire();
  detectProxy().finally(() => {
    const saved = store.get('session', null);
    if (saved && saved.m3u) {
      setAccount(saved);
      loadProfiles();
      showProfiles();
    } else if (saved && saved.server && saved.user) {
      setAccount(saved);
      loadProfiles();
      showProfiles();
      refreshServerInfo();
    } else {
      showLogin();
    }
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js?v=10').catch(() => {});
  }
}

boot();
})();
