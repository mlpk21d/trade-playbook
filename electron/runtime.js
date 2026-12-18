import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {join} from 'node:path';
import express from 'express';
import {createApp} from '../server/app.js';
import {openDatabase,migrateDatabase} from '../server/database.js';

export const DESKTOP_SCHEME='trade-playbook';
export const DESKTOP_URL='trade-playbook://app/';
const AUTH_HEADER='x-trade-playbook-desktop';
const CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'self'";
export const desktopDatabasePath=userData=>join(userData,'data','trade-playbook.sqlite');

export function isInternalUrl(value) {
  try {
    const url=new URL(value);
    return url.protocol===DESKTOP_SCHEME+':'&&url.hostname==='app'&&!url.port&&!url.username&&!url.password;
  } catch {return false;}
}

export function isAllowedExternalUrl(value) {
  try {
    const url=new URL(value);
    return url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&
      ['www.youtube.com','youtube.com','youtu.be'].includes(url.hostname);
  } catch {return false;}
}

export async function startDesktopBackend(userData) {
  const db=openDatabase(desktopDatabasePath(userData));
  const token=randomBytes(32).toString('hex');
  let server;
  try {
    migrateDatabase(db);
    const local=express();
    local.disable('x-powered-by');
    local.use((req,res,next)=>{
      if (req.headers[AUTH_HEADER]!==token) return res.status(403).end();
      if (!['GET','HEAD'].includes(req.method)) return res.status(405).end();
      res.set('Content-Security-Policy',CSP);
      res.set('X-Content-Type-Options','nosniff');
      next();
    });
    local.use(createApp(db));
    server=local.listen(0,'127.0.0.1');
    await once(server,'listening');
  } catch(error) {
    if(server?.listening) server.close();
    db.close();
    throw error;
  }
  const origin='http://127.0.0.1:'+server.address().port;
  let closing;
  return {
    origin,
    async handle(request) {
      if(!isInternalUrl(request.url)|| (request.initiatorOrigin&& !isInternalUrl(request.initiatorOrigin))) return new Response('Forbidden',{status:403});
      if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405});
      const url=new URL(request.url);
      // No renderer-provided headers or external URLs are forwarded. The private
      // origin and token never reach the renderer.
      try {
        const result=await fetch(origin+url.pathname+url.search,{method:request.method,headers:{[AUTH_HEADER]:token},redirect:'manual'});
        const headers=new Headers();
        for(const key of ['content-type','content-security-policy','x-content-type-options','cache-control']) {
          const value=result.headers.get(key); if(value)headers.set(key,value);
        }
        // Vite assets are bundled locally; buffer the small responses so Chromium
        // receives normal Response objects for the custom scheme.
        const body=request.method==='HEAD'||[204,205,304].includes(result.status)?null:await result.arrayBuffer();
        return new Response(body,{status:result.status,headers});
      } catch(error) {
        console.error('Desktop request failed:',error.message);
        return new Response('Local application unavailable',{status:503});
      }
    },
    close() {
      if(!closing) closing=new Promise((resolve,reject)=>{
        server.close(error=>{
          try {db.close();} catch(dbError) {reject(dbError);return;}
          if(error) reject(error); else resolve();
        });
        server.closeIdleConnections();
      });
      return closing;
    }
  };
}
