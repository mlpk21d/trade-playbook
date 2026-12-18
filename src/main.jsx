import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity, BookOpen, CheckSquare, Compass, Search, ArrowUpRight, ChevronRight, Menu, X, Check, ExternalLink, CalendarDays} from 'lucide-react';
import './styles.css';
import StrategyFinder from './StrategyFinder.jsx';
import { initialFinder } from '../shared/strategy-finder.js';
import { parseRoute } from '../shared/routes.js';

const nav = [
  {id:'scenarios', label:'Market scenarios', icon:Compass},
  {id:'strategies', label:'Strategy library', icon:BookOpen},
  {id:'checklist', label:'Daily checklist', icon:CheckSquare}
];
const categories = ['All strategies','Continuation','Reversal','Entry trigger','Swing'];
const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function savedChecks() {
  try { return JSON.parse(localStorage.getItem('trade-playbook-checklist-'+today()) || '[]'); } catch { return []; }
}
function currentPage() {
  return parseRoute(location.hash);
}
async function getJson(url,signal) {
  const response = await fetch(url,{signal});
  if(!response.ok) throw new Error('Unable to load the playbook. Please try again.');
  return response.json();
}
function useData(url) {
  const [state,setState] = useState({data:[],loading:true,error:''});
  useEffect(()=>{
    const controller = new AbortController();
    setState(previous=>({...previous,loading:true,error:''}));
    getJson(url,controller.signal).then(data=>setState({data,loading:false,error:''})).catch(error=>{
      if(!controller.signal.aborted) setState({data:[],loading:false,error:error.message});
    });
    return ()=>controller.abort();
  },[url]);
  return state;
}
function App() {
  const [route,setRoute] = useState(currentPage);
  const [menu,setMenu] = useState(false);
  const [finderValues,setFinderValues] = useState({...initialFinder});
  const [finderResult,setFinderResult] = useState(null);
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All strategies');
  const [checked,setChecked] = useState(savedChecks);
  const [storageError,setStorageError] = useState(false);
  const catalog = useData('/api/strategies');
  const matches = useData('/api/strategies?'+new URLSearchParams({q:query,category:category==='All strategies'?'':category}));
  const scenarios = useData('/api/scenarios');
  const checklist = useData('/api/checklist');
  useEffect(()=>{
    const handler=()=>{setRoute(currentPage());setMenu(false);};
    window.addEventListener('hashchange',handler);
    return ()=>window.removeEventListener('hashchange',handler);
  },[]);
  const detail = catalog.data.find(s=>s.id===route.id);
  const count = checklist.data.filter(item=>checked.includes(item.id)).length;
  const total = checklist.data.length;
  function saveChecks(next) {
    setChecked(next);
    try {localStorage.setItem('trade-playbook-checklist-'+today(),JSON.stringify(next));setStorageError(false);}
    catch {setStorageError(true);}
  }
  const toggle = id=>saveChecks(checked.includes(id)?checked.filter(item=>item!==id):[...checked,id]);
  return <div className="app">
    <aside className={menu?'sidebar open':'sidebar'}>
      <a href="#scenarios" className="brand"><span className="brandmark"><Activity size={23}/></span><span>Trade Playbook<small>JDub strategy reference</small></span></a>
      <nav aria-label="Main navigation">
        {nav.map(({id,label,icon:Icon})=><a key={id} href={'#'+id} className={route.page===id?'nav active':'nav'} aria-current={route.page===id?'page':undefined}><Icon size={18}/>{label}<ChevronRight className="nav-arrow" size={15}/></a>)}
      </nav>
      <div className="sidebar-bottom"><div className="scope"><span className="status-dot"/> Educational reference</div><p>Source-based notes. No live market signals.</p></div>
    </aside>
    <div className="body">
      <header className="topbar"><button className="icon-button menu-button" aria-label={menu?'Close menu':'Open menu'} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button><span className="breadcrumb">Playbook <ChevronRight size={15}/> <strong>{nav.find(n=>n.id===route.page)?.label}</strong></span><span className="date"><CalendarDays size={16}/>{new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}).format(new Date())} ET</span></header>
      <main>
      {route.page==='strategies' && route.id ? <>
        <a className="back" href="#strategies">← Back to strategy library</a>
        {catalog.loading?<p role="status">Loading strategy…</p>:catalog.error?<p role="alert">{catalog.error}</p>:detail?<StrategyDetail strategy={detail}/>:<p>Strategy not found.</p>}
      </>:route.page==='strategies'?<>
        <div className="intro"><div><h1>Strategy library</h1><p>Review the setup, confirmation, and invalidation behind each strategy.</p></div><a className="primary" href="#checklist">Daily checklist <ArrowUpRight size={16}/></a></div>
        <section className="overview"><div><span className="eyebrow">Core approach</span><h2>Direction. Location. Execution.</h2><p>Start with higher-timeframe context, locate key levels, and study the lower-timeframe reaction.</p></div><div className="overview-art" aria-hidden="true"><Activity size={100}/></div></section>
        <div className="toolbar"><label className="search"><Search size={19}/><input placeholder="Search strategies, levels, timeframes…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button className="icon-button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={16}/></button>}</label><span className="result-count">{matches.loading?'Searching…':`${matches.data.length} strategies`}</span></div>
        <div className="tabs" aria-label="Filter strategies">{categories.map(c=><button key={c} className={category===c?'tab selected':'tab'} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        {matches.error?<p role="alert" className="message">{matches.error}</p>:matches.loading?<p role="status" className="message">Loading strategies…</p>:matches.data.length?<div className="cards">{matches.data.map(s=><a key={s.id} className="strategy-card" href={'#strategies/'+s.id}><div className="card-top"><span className={'pill '+s.category.toLowerCase().replace(' ','-')}>{s.category}</span><ArrowUpRight size={17}/></div><h2>{s.title}</h2><p>{s.summary}</p><div className="card-footer"><span>{s.timeframe}</span><span>View setup <ChevronRight size={14}/></span></div></a>)}</div>:<p className="message">No matching strategies. Try another search or category.</p>}
      </>:route.page==='checklist'?<>
        <div className="intro"><div><h1>Daily checklist</h1><p>Prepare for the session and review your process before an entry.</p></div><button className="secondary" onClick={()=>saveChecks([])} disabled={!checked.length}>Reset checklist</button></div>
        <section className="progress-card"><div><h2>Today's preparation</h2><p>{count} of {total} completed</p></div><div className="progress-track" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={total||1} aria-label="Checklist completion"><span style={{width:(total?count/total*100:0)+'%'}}/></div></section>
        {storageError&&<p role="alert">Browser storage is unavailable. Checklist changes will not survive a reload.</p>}
        {checklist.error?<p role="alert">{checklist.error}</p>:checklist.loading?<p role="status">Loading checklist…</p>:[...new Set(checklist.data.map(i=>i.group))].map(group=><section className="check-group" key={group}><h2>{group}</h2>{checklist.data.filter(item=>item.group===group).map(item=><label className={'check-row '+(checked.includes(item.id)?'done':'')} key={item.id}><input type="checkbox" checked={checked.includes(item.id)} onChange={()=>toggle(item.id)}/><span className="custom-check">{checked.includes(item.id)&&<Check size={15}/>}</span><span>{item.label}</span></label>)}</section>)}<p className="footnote">Progress is saved in this browser for the current New York calendar date.</p>
      </>:<>
        <div className="intro"><div><h1>Market scenarios</h1><p>Find relevant setups or review the market scenario reference.</p></div></div>
        <nav className="scenario-tabs" aria-label="Market scenarios views"><a className={route.id!=='reference'?'active':''} aria-current={route.id!=='reference'?'page':undefined} href="#scenarios">Strategy finder</a><a className={route.id==='reference'?'active':''} aria-current={route.id==='reference'?'page':undefined} href="#scenarios/reference">Scenario reference</a></nav>
        <StrategyFinder catalog={catalog} active={route.id!=='reference'} values={finderValues} setValues={setFinderValues} result={finderResult} setResult={setFinderResult}/>
        {route.id==='reference'&&<>
        {scenarios.error?<p role="alert">{scenarios.error}</p>:scenarios.loading?<p role="status">Loading scenarios…</p>:<div className="scenario-grid">{scenarios.data.map(s=><section className="scenario" key={s.id}><span className="eyebrow">{s.context}</span><h2>{s.title}</h2><p>{s.description}</p><div className="scenario-links">{s.strategies.map(id=><a key={id} href={'#strategies/'+id}>{catalog.data.find(r=>r.id===id)?.title||id}<ChevronRight size={16}/></a>)}</div></section>)}</div>}
        </>}
      </>}
      <footer>Research compiled from JDub Trades materials. Most stock examples are not validated for MNQ; performance claims are unverified. Educational reference, not live trading advice.</footer>
      </main>
    </div>
  </div>;
}
function StrategyDetail({strategy:s}) {
  return <><div className="detail-header"><span className={'pill '+s.category.toLowerCase().replace(' ','-')}>{s.category}</span><h1>{s.title}</h1><p>{s.summary}</p><div className="detail-time">{s.timeframe}</div></div><div className="detail-grid">{[['Market context',s.setup],['Entry confirmation',s.trigger],['Invalidation',s.invalidation],['Target context',s.target]].map(([title,body])=><section key={title} className="detail-card"><h2>{title}</h2><p>{body}</p></section>)}</div>{s.caveat&&<section className="warning"><h2>Research limitation</h2><p>{s.caveat}</p></section>}<a className="source" target="_blank" rel="noreferrer" href={s.source}>Watch source video <ExternalLink size={16}/><small>Research section {s.section}</small></a></>;
}
createRoot(document.getElementById('root')).render(<App/>);
