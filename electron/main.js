import {app,BrowserWindow,Menu,dialog,protocol,session,shell} from 'electron';
import squirrelStartup from 'electron-squirrel-startup';
import {fileURLToPath} from 'node:url';
import {DESKTOP_SCHEME,DESKTOP_URL,isInternalUrl,isAllowedExternalUrl,startDesktopBackend} from './runtime.js';

protocol.registerSchemesAsPrivileged([{scheme:DESKTOP_SCHEME,privileges:{standard:true,secure:true,supportFetchAPI:true}}]);

// Keep the storage directory independent of the installation folder/version.
app.setName('Trade Playbook');
if(process.platform==='win32')app.setAppUserModelId('com.squirrel.trade_playbook.Trade Playbook');
const icon=fileURLToPath(new URL('./assets/icon.png',import.meta.url));
let mainWindow,backend;
let quitting=false;

function openExternal(url) {
  if(isAllowedExternalUrl(url)) shell.openExternal(url).catch(error=>console.error('External link failed:',error.message));
}

function createWindow() {
  mainWindow=new BrowserWindow({
    title:'Trade Playbook',icon,width:1280,height:900,minWidth:640,minHeight:530,
    backgroundColor:'#0d141e',show:false,
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,devTools:!app.isPackaged}
  });
  const contents=mainWindow.webContents;
  contents.setWindowOpenHandler(({url})=>{openExternal(url);return {action:'deny'};});
  contents.on('will-navigate',(event,url)=>{
    if(!isInternalUrl(url)){event.preventDefault();openExternal(url);}
  });
  contents.on('will-redirect',(event,url)=>{if(!isInternalUrl(url))event.preventDefault();});
  contents.on('will-attach-webview',event=>event.preventDefault());
  mainWindow.once('ready-to-show',()=>mainWindow?.show());
  mainWindow.on('closed',()=>{mainWindow=null;});
  mainWindow.loadURL(DESKTOP_URL).catch(error=>{
    console.error('Unable to load desktop window:',error);
    dialog.showErrorBox('Trade Playbook','The local application could not be loaded. Restart Trade Playbook and try again.');
    app.quit();
  });
}

function installMenu() {
  const view=[{role:'reload'},{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}];
  if(!app.isPackaged)view.push({role:'toggleDevTools'});
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform==='darwin'?[{role:'appMenu'}]:[{label:'File',submenu:[{role:'quit'}]}]),
    {role:'editMenu'},{label:'View',submenu:view},{role:'windowMenu'}
  ]));
}

if(squirrelStartup||!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance',()=>{
    if(mainWindow){if(mainWindow.isMinimized()) mainWindow.restore();mainWindow.focus();}
  });
  app.whenReady().then(async()=>{
    session.defaultSession.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
    session.defaultSession.setPermissionCheckHandler(()=>false);
    backend=await startDesktopBackend(app.getPath('userData'));
    protocol.handle(DESKTOP_SCHEME,request=>backend.handle(request));
    installMenu();
    createWindow();
    app.on('activate',()=>{if(!mainWindow) createWindow();});
  }).catch(error=>{
    console.error('Desktop startup failed:',error);
    dialog.showErrorBox('Trade Playbook','Could not initialize the local database or backend. '+error.message);
    app.quit();
  });
  app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
  app.on('before-quit',event=>{
    if(!backend||quitting)return;
    event.preventDefault();
    quitting=true;
    backend.close().catch(error=>console.error('Desktop shutdown failed:',error)).finally(()=>app.quit());
  });
}
