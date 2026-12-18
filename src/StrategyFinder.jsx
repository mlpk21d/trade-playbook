import React from 'react';
import {ChevronRight, RotateCcw} from 'lucide-react';
import {finderFields, initialFinder, evaluateScenario} from '../shared/strategy-finder.js';

export default function StrategyFinder({catalog,active,values,setValues}) {
  const result=evaluateScenario(values);
  const strategy=id=>catalog.data.find(item=>item.id===id);
  const change=(id,value)=>setValues(previous=>({...previous,[id]:value}));
  return <div hidden={!active} className="finder-panel">
    <section className="finder-form" aria-label="Interactive strategy selector">
      <div className="finder-heading"><h2>Interactive strategy selector</h2><button className="finder-reset" type="button" onClick={()=>setValues({...initialFinder})}><RotateCcw size={14}/> Reset</button></div>
      <div className="finder-fields">
        {finderFields.map(field=><label key={field.id} htmlFor={'finder-'+field.id}><span>{field.label}</span><select id={'finder-'+field.id} value={values[field.id]} onChange={event=>change(field.id,event.target.value)}>{field.options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>)}
      </div>
      <label className="finder-news"><input type="checkbox" checked={values.news} onChange={event=>change('news',event.target.checked)}/> Significant economic news approaching</label>
    </section>
    <section aria-live="polite" className="finder-results">
      <div className="finder-primary">
        <span className="finder-label">Potential strategy</span>
        <h2>{result.strategy}</h2>
        <p>{result.explanation}</p>
        {result.primary&&strategy(result.primary)&&<a className="finder-detail-link" href={'#strategies/'+result.primary}>View strategy <ChevronRight size={15}/></a>}
        {result.related&&strategy(result.related)&&<a className="finder-detail-link finder-related" href={'#strategies/'+result.related}>{strategy(result.related).title} <ChevronRight size={15}/></a>}
      </div>
      <div className="finder-summary">
        <div><span className="finder-label">Directional preference</span><strong>{result.direction}</strong></div>
        <div><span className="finder-label">Opening range preference</span><strong>{result.openingRange}</strong></div>
      </div>
      <div className="finder-result-section">
        <h3>Execution requirements</h3>
        <ul>{result.requirements.map(item=><li key={item}>{item}</li>)}</ul>
      </div>
      <p className="finder-caveat">A potential setup, not a live or validated trading signal.</p>
    </section>
  </div>;
}
