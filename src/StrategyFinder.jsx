import React from 'react';
import {ArrowUpRight, ChevronRight, Compass, SlidersHorizontal, CheckCircle2, Clock, AlertTriangle, RotateCcw} from 'lucide-react';
import {finderFields, initialFinder, evaluateScenario} from '../shared/strategy-finder.js';

const groups=[...new Set(finderFields.map(field=>field.group))];
const statuses={
  matched:{label:'Criteria matched',icon:CheckCircle2},
  waiting:{label:'Wait / developing',icon:Clock},
  blocked:{label:'Conflicting conditions',icon:AlertTriangle}
};

export default function StrategyFinder({catalog, active, values, setValues, result, setResult}) {
  const strategy=id=>catalog.data.find(item=>item.id===id);
  const generate=e=>{e.preventDefault();setResult(evaluateScenario(values));};
  const reset=()=>{setValues({...initialFinder});setResult(null);};
  const change=(id,value)=>{setValues(previous=>({...previous,[id]:value}));setResult(null);};
  const status=result&&statuses[result.status];
  const StatusIcon=status?.icon;
  const primary=result&&strategy(result.primary);
  const canFind=!catalog.loading&&!catalog.error;
  return <div hidden={!active} className="finder-panel">
    <div className="finder-layout">
      <form className="finder-form" onSubmit={generate}>
        <div className="finder-heading"><SlidersHorizontal size={20}/><div><h2>Market conditions</h2><p>Enter what you see on your chart.</p></div></div>
        {groups.map(group=><fieldset key={group} className="finder-fieldset"><legend>{group}</legend><div className="finder-fields">{finderFields.filter(field=>field.group===group).map(field=><label key={field.id} htmlFor={'finder-'+field.id}><span>{field.label}</span><select id={'finder-'+field.id} value={values[field.id]} onChange={e=>change(field.id,e.target.value)}>{field.options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>)}</div></fieldset>)}
        <div className="finder-actions"><button className="primary" type="submit" disabled={!canFind}>Find strategy <ArrowUpRight size={16}/></button><button className="secondary" type="button" onClick={reset}><RotateCcw size={15}/> Reset</button></div>
        {catalog.error&&<p className="finder-error" role="alert">{catalog.error}</p>}
      </form>
      <section aria-live="polite" className="finder-results">
        {!result?<div className="finder-empty"><div className="finder-empty-icon"><Compass size={27}/></div><h2>Strategy match</h2><p>Complete the market conditions and select Find strategy to see a matching setup, confirmation requirements and conflicting conditions.</p></div>:<>
          <div className="finder-result-heading"><span className={'finder-status '+result.status}><StatusIcon size={16}/>{status.label}</span><span className="finder-direction">{result.direction==='bullish'?'Bullish reaction':result.direction==='bearish'?'Bearish reaction':'Direction unconfirmed'}</span></div>
          <div className="finder-primary"><h2>{primary?.title||'No specific setup yet'}</h2><p>{result.reason}</p>
            {primary&&<a className="finder-detail-link" href={'#strategies/'+primary.id}>Review strategy <ChevronRight size={15}/></a>}
          </div>
          {result.blocked.length>0&&<div className="finder-result-section conflicts"><h3>Conflicting conditions</h3><ul>{result.blocked.map(item=><li key={item}>{item}</li>)}</ul></div>}
          {result.waiting.length>0&&<div className="finder-result-section"><h3>What is still missing</h3><ul>{result.waiting.map(item=><li key={item}>{item}</li>)}</ul></div>}
          {primary&&<div className="finder-result-section"><h3>Setup confirmation</h3><p>{primary.trigger}</p><h3>Invalidation</h3><p>{primary.invalidation}</p><h3>Target context</h3><p>{primary.target}</p></div>}
          {result.notes.length>0&&<div className="finder-result-section"><h3>Context notes</h3><ul>{result.notes.map(item=><li key={item}>{item}</li>)}</ul></div>}
          {result.alternatives.length>0&&<div className="finder-result-section"><h3>Related setups to review</h3><div className="scenario-links">{result.alternatives.map(id=>strategy(id)&&<a key={id} href={'#strategies/'+id}>{strategy(id).title}<ChevronRight size={16}/></a>)}</div></div>}
          <p className="finder-caveat">Manual, rule-based interpretation of the research; no live price verification or backtested trading signal.</p>
        </>}
      </section>
    </div>
  </div>;
}
