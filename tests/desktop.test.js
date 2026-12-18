import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {DESKTOP_URL,desktopDatabasePath,isInternalUrl,isAllowedExternalUrl,startDesktopBackend} from '../electron/runtime.js';

test('desktop URLs, scheme and external navigation are restricted',()=>{
  assert.ok(isInternalUrl(DESKTOP_URL));
  assert.ok(isInternalUrl(DESKTOP_URL+'api/strategies?q=VWAP'));
  for(const url of ['https://app/','trade-playbook://evil/','trade-playbook://app.evil/','trade-playbook://user@app/','trade-playbook://app:8080/','file:///tmp/file'])assert.equal(isInternalUrl(url),false,url);
  assert.ok(isAllowedExternalUrl('https://www.youtube.com/watch?v=test'));
  for(const url of ['http://youtube.com/','https://youtube.com.evil.example/','https://youtube.com@evil.example/','file:///tmp/file','https://www.youtube.com:444/','https://example.com/'])assert.equal(isAllowedExternalUrl(url),false,url);
});
test('desktop backend seeds SQLite in user data, exposes same API, rejects unauthenticated access and retains database across restarts',async()=>{
  const directory=mkdtempSync(tmpdir()+'/trade-playbook-desktop-');
  let backend;
  try {
    backend=await startDesktopBackend(directory);
    assert.ok(existsSync(desktopDatabasePath(directory)));
    assert.match(backend.origin,/^http:\/\/127\.0\.0\.1:[0-9]+$/);
    assert.equal((await fetch(backend.origin+'/api/strategies')).status,403);
    const result=await backend.handle(new Request(DESKTOP_URL+'api/strategies?q=VWAP&category=Continuation'));
    assert.equal(result.status,200);
    assert.ok((await result.json()).some(s=>s.id==='vwap'));
    assert.match(result.headers.get('content-security-policy'),/script-src 'self'/);
    assert.equal((await backend.handle(new Request(DESKTOP_URL+'api/health'))).status,200);
    assert.equal((await backend.handle(new Request(DESKTOP_URL+'api/missing'))).status,404);
    assert.equal((await backend.handle(new Request(DESKTOP_URL+'api/checklist',{method:'POST'}))).status,405);
    assert.equal((await backend.handle(new Request('https://evil.example/'))).status,403);
    assert.equal((await backend.handle({url:DESKTOP_URL+'api/health',method:'GET',initiatorOrigin:'https://evil.example'})).status,403);
    await backend.close(); backend=null;
    backend=await startDesktopBackend(directory);
    const rows=await (await backend.handle(new Request(DESKTOP_URL+'api/strategies'))).json();
    assert.equal(rows.length,16);
  } finally {
    if(backend)await backend.close();
    rmSync(directory,{recursive:true,force:true});
  }
});
