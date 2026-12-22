const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs');
const MAC = process.platform === 'darwin', WIN = process.platform === 'win32';
const RISE = 150;            // how far the scene reaches above the taskbar
const BUB = 84;
let scene, bubble, tray, hits = [], ignoring = true, lastSent = "", open = false, sceneBox;

if (!app.requestSingleInstanceLock()) app.quit();
const ready = () => app.isReady() && sceneBox;
app.on('second-instance', () => ready() && openScene());
app.on('activate', () => ready() && openScene());
app.on('window-all-closed', e => e.preventDefault && e.preventDefault());

const file = () => path.join(app.getPath('userData'), 'tinsel.json');
let prefs = { snow: true };
const load = () => { try { Object.assign(prefs, JSON.parse(fs.readFileSync(file(), 'utf8'))); } catch {} };
const save = () => { try { fs.writeFileSync(file(), JSON.stringify(prefs)); } catch {} };

function metrics() {
  const d = screen.getPrimaryDisplay(), b = d.bounds, w = d.workArea;
  let bar = b.y + b.height - (w.y + w.height);
  const docked = bar > 8;
  if (!docked) bar = 48;     // hidden or side taskbar: same scene, standing on the screen edge
  return { b, bar, docked, box: { x: b.x, y: b.y + b.height - bar - RISE, width: b.width, height: bar + RISE } };
}
const base = { frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
  fullscreenable: false, skipTaskbar: true, focusable: false, hasShadow: false, show: false, alwaysOnTop: true,
  enableLargerThanScreen: true, acceptFirstMouse: true, backgroundColor: '#00000000', ...(MAC ? { type: 'panel' } : {}),
  webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false } };

function pin(w) {
  w.setAlwaysOnTop(true, 'screen-saver');
  if (MAC) w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false, skipTransformProcessType: true });
}
function layout() {
  const m = metrics(); sceneBox = m.box;
  scene.setBounds(m.box);
  bubble.setBounds({ x: m.b.x + m.b.width - BUB - 10, y: m.b.y + m.b.height - (m.docked || !MAC ? m.bar : 0) - BUB - 6, width: BUB, height: BUB });
  scene.webContents.send('layout', { w: m.box.width, h: m.box.height, bar: m.bar, edge: m.docked && !MAC, docked: m.docked, mac: MAC, snow: prefs.snow });
}
function setIgnore(v) {
  if (v === ignoring) return; ignoring = v;
  scene.setIgnoreMouseEvents(v);
}
function track() {
  if (!open || !sceneBox) return;
  const p = screen.getCursorScreenPoint(), x = p.x - sceneBox.x, y = p.y - sceneBox.y;
  const near = y > -80 && x >= 0 && x <= sceneBox.width && y <= sceneBox.height;
  const key = near ? x + ',' + y : 'out';
  if (key !== lastSent) { lastSent = key; scene.webContents.send('cursor', near ? { x, y } : null); }
  setIgnore(!hits.some(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h));
}
function openScene() {
  if (!scene) return;
  open = true; bubble.hide(); layout(); scene.showInactive(); pin(scene);
  scene.webContents.send('open'); menu();
}
function closeScene() { if (open) scene.webContents.send('close'); }
function setSnow(v) { prefs.snow = v; save(); scene.webContents.send('snow', v); menu(); }

function template() {
  const login = app.getLoginItemSettings().openAtLogin;
  return [
    open ? { label: 'Hide decorations', click: closeScene } : { label: 'Show decorations', click: openScene },
    { label: 'Snow', type: 'checkbox', checked: prefs.snow, click: i => setSnow(i.checked) },
    { label: 'Open when I sign in', type: 'checkbox', checked: login, click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' }, { label: 'Quit Tinsel', click: () => app.exit(0) } ];
}
const menu = () => tray && tray.setContextMenu(Menu.buildFromTemplate(template()));

app.whenReady().then(() => {
  load();
  if (MAC && app.dock) app.dock.hide();
  scene = new BrowserWindow({ ...base, width: 800, height: 200 });
  bubble = new BrowserWindow({ ...base, width: BUB, height: BUB });
  scene.setIgnoreMouseEvents(true); pin(scene); pin(bubble);
  scene.loadFile(path.join(__dirname, 'scene.html'));
  bubble.loadFile(path.join(__dirname, 'bubble.html'));
  scene.webContents.once('did-finish-load', openScene);

  const icon = nativeImage.createFromPath(path.join(__dirname, 'tray.png'));
  tray = new Tray(icon.resize({ width: MAC ? 18 : 16 })); tray.setToolTip('Tinsel');
  tray.on('click', () => { if (!MAC) open ? closeScene() : openScene(); }); menu();

  ipcMain.on('hits', (_, h) => { hits = h; });
  ipcMain.on('snow', (_, v) => { prefs.snow = v; save(); menu(); });
  ipcMain.on('closed', () => {
    open = false; setIgnore(true); scene.hide(); bubble.showInactive(); pin(bubble);
    bubble.webContents.send('open'); menu();
  });
  ipcMain.on('restore', openScene);
  ipcMain.on('menu', () => Menu.buildFromTemplate(template()).popup({ window: bubble }));

  setInterval(track, 16);
  // Clicking the Windows taskbar lifts it above other windows, so step back in front.
  if (WIN) setInterval(() => { const w = open ? scene : bubble; if (w.isVisible()) w.moveTop(); }, 300);
  for (const e of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(e, () => setTimeout(layout, 250));
  powerMonitor.on('resume', () => setTimeout(layout, 800));
});
