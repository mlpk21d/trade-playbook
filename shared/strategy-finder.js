// Compact market-condition selector modeled on the original interactive reference.
// Manual observations suggest study candidates, not entry signals.
export const finderFields = [
  {id:'open',label:'Opening location',options:[['above','Above previous-day high (PDH)'],['below','Below previous-day low (PDL)'],['inside','Inside previous-day range'],['extended','Significantly extended gap']]},
  {id:'trend',label:'Higher-timeframe trend',options:[['bullish','Bullish'],['range','Ranging / sideways'],['bearish','Bearish']]},
  {id:'vwap',label:'Price vs. VWAP',options:[['above','Above VWAP'],['at','At / around VWAP'],['below','Below VWAP']]},
  {id:'action',label:'Current price action',options:[['retest','Breaking / retesting a key level'],['running','Running without a pullback'],['failed','Failed break / reclaim'],['choppy','Choppy / no clear structure']]}
];

export const initialFinder = {open:'inside',trend:'range',vwap:'at',action:'choppy',news:false};

export function evaluateScenario(input={}) {
  const f=Object.fromEntries(finderFields.map(field=>[field.id,field.options.some(([id])=>id===input[field.id])?input[field.id]:initialFinder[field.id]]));
  const news=input.news===true;
  const outside=f.open==='above'||f.open==='below';
  const openDirection=f.open==='above'?'bullish':f.open==='below'?'bearish':null;
  const trendDirection=f.trend==='range'?null:f.trend;
  const vwapDirection=f.vwap==='above'?'bullish':f.vwap==='below'?'bearish':null;
  const prefer15=f.open==='inside'||f.open==='extended'||f.trend==='range';
  const openingRange=prefer15?'15-5-1 opening range':'5-minute opening range';
  let primary=null, related=null, strategy='', direction='Neutral — wait for direction', explanation='', candidateDirection=null;
  const requirements=[];

  if(f.action==='choppy') {
    strategy='No trade — wait for clear structure';
    related='box';
    explanation='Chop alone is not a setup. The Box is a reference only if price reaches and reacts at a defined range edge.';
    requirements.push('Wait for a meaningful level, a decisive break or a genuine rejection.');
  } else if(f.action==='running'||(f.open==='extended'&&f.action!=='failed')) {
    primary='first-pullback';
    strategy='First pullback rule — wait';
    candidateDirection=trendDirection||openDirection;
    explanation='An extended move or gap is not a reason to chase the initial impulse.';
    requirements.push('Wait for the first controlled pullback to a meaningful level.');
  } else if(f.action==='failed') {
    primary=outside?'box':'reclaim';
    related='reversal';
    strategy=outside?'Failed breakout / reversal (The Box)':'Key-level reclaim / reversal';
    candidateDirection=openDirection==='bullish'?'bearish':openDirection==='bearish'?'bullish':null;
    explanation=f.open==='above'?'Study a failed PDH breakout back inside the prior range.':f.open==='below'?'Study a failed breakdown with a reclaim of PDL.':'Direction depends on which level failed: a failed PDH breakout or a PDL reclaim.';
    requirements.push('Verify the failed level, reclaim or rejection, and retest from the appropriate side.');
    requirements.push('Confirm that the original breakout has lost acceptance.');
  } else if(f.open==='inside') {
    primary='15-5-1';
    related=f.trend==='range'?'box':'order-block';
    strategy='15-5-1 opening range';
    candidateDirection=trendDirection;
    explanation='An inside-range open favors waiting for price acceptance beyond the opening range.';
    requirements.push('Mark the full 15-minute range and wait for a 5-minute close outside it.');
  } else if(outside) {
    primary=f.trend==='range'?'box':'prior-day';
    related=f.trend==='range'?'15-5-1':'order-block';
    strategy=f.trend==='range'?'The Box — range edge / acceptance':'Previous-day high / low break and retest';
    candidateDirection=f.trend==='range'?null:openDirection;
    explanation=f.trend==='range'?'A range context needs an actual reaction at the prior-day boundary before choosing continuation or rotation.':f.open==='above'?'Study a retest of PDH from above.':'Study a retest of PDL from below.';
    requirements.push(f.trend==='range'?'Wait for rejection at the edge or a decisive close and acceptance outside the range.':'Verify a 5-minute candle close beyond the prior-day level, then a retest.');
  }
  if(candidateDirection&&vwapDirection===candidateDirection&&(f.action==='failed'||!trendDirection||trendDirection===candidateDirection)) {
    direction=candidateDirection==='bullish'?'Bullish / long-side preference':'Bearish / short-side preference';
  } else if(candidateDirection) {
    direction='Neutral — directional confirmation needed';
    if(vwapDirection!==candidateDirection) requirements.push('Wait for VWAP to support the intended direction.');
    if(f.action!=='failed'&&trendDirection&&trendDirection!==candidateDirection) requirements.push('The opening direction conflicts with higher-timeframe structure; reassess before considering continuation.');
  } else if(f.action==='failed') {
    direction='Conditional — depends on which level failed';
    requirements.push('Establish the reclaim or rejection direction relative to VWAP.');
  }
  if(f.action!=='choppy') {
    requirements.push('Wait for a confirmed retest and directional 1-minute candle; no chase.');
  }
  if(news) requirements.unshift('Significant economic news is approaching — be selective and reassess after the release.');
  requirements.push('Verify structural invalidation and sufficient room to the next level (2R in the break-and-retest research).');
  return {primary,related,strategy,direction,openingRange,explanation,requirements:[...new Set(requirements)],news};
}
