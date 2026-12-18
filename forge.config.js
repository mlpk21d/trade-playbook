import {fileURLToPath} from 'node:url';
const icon=fileURLToPath(new URL('./electron/assets/icon',import.meta.url));
export default {
  packagerConfig:{
    asar:true,
    name:'Trade Playbook',
    executableName:'Trade Playbook',
    appBundleId:'com.trade-playbook.desktop',
    icon,
    // Explicitly omit development files and all local database/config data.
    ignore:[/^\/data(?:\/|$)/,/^\/.env(?:\.|$)/,/^\/out(?:\/|$)/,/^\/tests(?:\/|$)/,/^\/src(?:\/|$)/,/^\/scripts(?:\/|$)/,/^\/\.git(?:\/|$)/,/^\/\.codex(?:\/|$)/]
  },
  makers:[{
    name:'@electron-forge/maker-squirrel',
    config:{
      name:'trade_playbook',
      authors:'Trade Playbook',
      description:'Offline trading strategy reference and checklist',
      setupExe:'Trade Playbook Setup.exe',
      setupIcon:icon+'.ico',
      noMsi:true
    }
  }]
};
