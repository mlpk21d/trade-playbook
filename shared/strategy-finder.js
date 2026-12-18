// Deterministic study rules derived from the supplied JDub research and catalog.
// Manual observations only: no feed, execution, or probability estimates.
export const finderFields = [
  {group:'Market context', id:'daily', label:'Previous daily close', options:[['unknown','Not assessed'],['bullish','Closed above the preceding day’s high'],['bearish','Closed below the preceding day’s low'],['neutral','Inside range / swept and closed back inside']]},
  {group:'Market context', id:'trend', label:'Higher-timeframe structure (15m / 1h)', options:[['unknown','Not assessed'],['bullish','Trending higher'],['bearish','Trending lower'],['range','Ranging / choppy']]},
  {group:'Market context', id:'open', label:'Today’s open vs. previous-day range', options:[['unknown','Not assessed'],['above','Above previous-day high'],['below','Below previous-day low'],['inside','Inside previous-day range']]},
  {group:'Market context', id:'phase', label:'New York session (ET)', options:[['unknown','Select session'],['pre','Before 9:30'],['first5','9:30–9:35'],['first15','9:35–9:45'],['after15','9:45–10:00'],['mid','10:00–11:00'],['late','After 11:00']]},
  {group:'Price action', id:'direction', label:'Current reaction / potential direction', options:[['unknown','Not established'],['bullish','Bullish / buyers defending'],['bearish','Bearish / sellers defending']]},
  {group:'Price action', id:'vwap', label:'Price relative to VWAP', options:[['unknown','Not assessed'],['above','Above VWAP'],['below','Below VWAP'],['at','At / chopping through VWAP']]},
  {group:'Price action', id:'level', label:'Key level being tested', options:[['unknown','No clear level / not assessed'],['prior-day','Previous-day high or low'],['five-minute-or','5-minute opening range'],['15-5-1','15-minute opening range'],['opening-print','Opening print'],['order-block','Order block'],['first-pullback','First pullback to a broken level'],['vwap','VWAP / 9 EMA with key-level confluence'],['range-edge','Range boundary']]},
  {group:'Price action', id:'reaction', label:'Setup progression', options:[['unknown','No confirmed reaction yet'],['break','Breakout / breakdown, awaiting retest'],['retest','Retest, awaiting 1-minute confirmation'],['confirmed','Break, retest and 1-minute confirmation'],['failed','Failed break / rejection, awaiting confirmation'],['reversal','Failed break / rejection + confirmed retest'],['extended','Extended move / no pullback']]},
  {group:'Trade filters', id:'acceptance', label:'5-minute close beyond the relevant level', options:[['unknown','Not assessed / not applicable'],['yes','Yes, close confirmed in reaction direction'],['no','No — wick only / still inside']]},
  {group:'Trade filters', id:'news', label:'High-impact economic release', options:[['unknown','Not checked'],['clear','Checked — no release imminent'],['imminent','Imminent / release in progress']]},
  {group:'Trade filters', id:'risk', label:'Invalidation and room to target', options:[['unknown','Not assessed'],['defined','Stop defined; room for at least 2R'],['insufficient','Stop unclear or less than 2R available']]}
];
export const initialFinder = Object.fromEntries(finderFields.map(field=>[field.id,field.options[0][0]]));

const continuation = ['prior-day','five-minute-or','15-5-1','opening-print','order-block','first-pullback','vwap'];
const reversalLevels = ['prior-day','range-edge','vwap','opening-print','order-block','five-minute-or','15-5-1'];
const isDirectional = v=>v==='bullish'||v==='bearish';
const early = v=>v==='pre'||v==='first5'||v==='first15';

export function evaluateScenario(input = {}) {
  // Invalid or absent values are treated as unknown, never as confirmation.
  const f=Object.fromEntries(finderFields.map(field=>[field.id,field.options.some(([value])=>input[field.id]===value)?input[field.id]:field.options[0][0]]));
  const opposite = f.direction==='bullish'?'bearish':'bullish';
  const reversed = f.reaction==='failed'||f.reaction==='reversal';
  const ranging = f.trend==='range'||f.open==='inside';
  const overnightConflict=isDirectional(f.daily)&&((f.daily==='bullish'&&f.open==='below')||(f.daily==='bearish'&&f.open==='above'));
  const direction=isDirectional(f.direction)?f.direction:'neutral';
  let primary=null, alternatives=[], reason='';
  const waiting=[], blocked=[], notes=[];
  if (f.daily==='neutral') notes.push('The prior daily candle leaves the provisional daily bias neutral.');
  if (overnightConflict) notes.push('The opening location conflicts with the prior daily bias; do not infer direction from yesterday alone.');
  if (isDirectional(f.daily)&&isDirectional(f.direction)&&f.daily!==f.direction) notes.push('The current reaction opposes the provisional daily bias; higher-timeframe context needs particular care.');
  if (f.phase==='late') notes.push('After 11:00 ET is outside the usual trading window described in the research; a late-session setup needs separate review.');
  if (f.reaction==='extended') {
    primary='first-pullback';
    alternatives=['prior-day','15-5-1'];
    reason='An extended move without a retest fits the first-pullback study, not a fresh entry.';
    waiting.push('Wait for a controlled pullback at a meaningful level and reassess confirmation.');
  } else if (reversed&&reversalLevels.includes(f.level)) {
    primary=f.level==='prior-day'||f.level==='range-edge'?'box':f.level==='vwap'?'reclaim':'reversal';
    alternatives=primary==='box'?['reclaim','mean-reversion']:['reclaim','reversal','box'];
    reason='A failed break or defended level shifts the focus to a reversal or reclaim instead of continuation.';
    notes.push('Reversal setups are less preferred than continuation in the source notes; classification is an interpretation, not a tested signal.');
  } else if (f.level==='range-edge') {
    primary='mean-reversion'; alternatives=['box','reversal'];
    reason='A range edge is a location to study rejection and rotation, not a breakout by itself.';
    waiting.push('Identify an actual rejection or failed break and a confirmed retest.');
  } else if (continuation.includes(f.level)) {
    primary=f.level;
    if (primary==='five-minute-or'&&ranging) {
      primary='15-5-1';
      alternatives=['five-minute-or','box'];
      reason='An inside-range or choppy opening is better represented by the slower 15-5-1 study.';
      waiting.push('Reassess the setup using the 15-minute opening range rather than transferring the 5-minute confirmation.');
    } else {
      alternatives=primary==='15-5-1'?['prior-day','first-pullback']:primary==='five-minute-or'?['prior-day','order-block']:primary==='prior-day'?['first-pullback','order-block']:['prior-day','first-pullback'];
      reason='The selected key level identifies the corresponding break-and-retest setup in the playbook.';
    }
  } else if (ranging) {
    primary='15-5-1'; alternatives=['box','mean-reversion'];
    reason='The reported range context fits a patient opening-range study.';
    waiting.push('Identify and mark a specific level before evaluating the pattern.');
  } else if (f.open==='above'||f.open==='below') {
    primary='prior-day'; alternatives=['five-minute-or','first-pullback','box'];
    reason='An outside-range open makes the prior-day boundary a useful decision level; acceptance and rejection remain distinct.';
    waiting.push('Identify the level being tested and the actual reaction.');
  }
  if (f.level==='unknown') waiting.push('Identify a specific key level.');
  if (f.trend==='unknown') waiting.push('Assess higher-timeframe structure.');
  if (f.daily==='unknown') waiting.push('Assess the prior daily candle.');
  if (reversed&&!reversalLevels.includes(f.level)) waiting.push('Identify a suitable reversal or reclaim level rather than applying a continuation pattern.');
  if (f.open==='unknown') waiting.push('Record opening location relative to the prior range.');
  if (f.phase==='unknown') waiting.push('Select the current session window.');
  if (f.phase==='pre') waiting.push('Wait for the regular-session open before evaluating an intraday entry.');
  if (!isDirectional(f.direction)) waiting.push('Establish the direction of the reaction.');
  if (f.reaction==='unknown') waiting.push('Observe a qualifying break or rejection.');
  if (f.reaction==='break') waiting.push('Wait for a retest and 1-minute confirmation.');
  if (f.reaction==='retest'||f.reaction==='failed') waiting.push('Wait for a confirmed retest and directional 1-minute candle.');
  if ((primary==='15-5-1'||f.level==='15-5-1')&&early(f.phase)) waiting.push('The full 15-minute opening range must form first (9:45 ET).');
  if ((primary==='five-minute-or'||f.level==='five-minute-or')&&(f.phase==='pre'||f.phase==='first5')) waiting.push('The first 5-minute opening range must form first (9:35 ET).');
  if ((primary==='15-5-1'||primary==='prior-day')&&!reversed&&f.acceptance!=='yes') waiting.push('Observe a 5-minute candle close beyond the relevant level.');
  if (primary&&continuation.includes(primary)&&!reversed&&isDirectional(f.direction)&&f.trend===opposite) blocked.push('The proposed continuation opposes higher-timeframe structure.');
  if (primary&&continuation.includes(primary)&&primary!=='15-5-1'&&f.trend==='range'&&!reversed) blocked.push('Trend continuation lacks a clear higher-timeframe trend.');
  if ((primary==='mean-reversion'||primary==='box')&&f.trend!=='range'&&!reversed) waiting.push('Confirm a non-trending range context or a genuine failed break.');
  if (f.vwap==='unknown'||f.vwap==='at') waiting.push('Establish a clear VWAP relationship.');
  if ((f.direction==='bullish'&&f.vwap==='below')||(f.direction==='bearish'&&f.vwap==='above')) blocked.push('The reaction direction conflicts with the VWAP filter.');
  if (f.news==='imminent') blocked.push('A high-impact release is imminent or in progress.');
  if (f.news==='unknown') waiting.push('Check the economic calendar.');
  if (f.risk==='insufficient') blocked.push('The planned invalidation or available reward-to-risk does not meet the study filter.');
  if (f.risk==='unknown') waiting.push('Define invalidation and verify room to the next level.');
  if (f.phase==='late') waiting.push('Review the late-session exception separately; the standard opening-session model is not established.');

  if (!primary) reason='Not enough market context to identify a specific setup.';
  const complete=!!primary&&['confirmed','reversal'].includes(f.reaction)&&!waiting.length&&!blocked.length;
  return {primary, alternatives:[...new Set(alternatives)].filter(id=>id!==primary), direction, reason,
    status:blocked.length?'blocked':complete?'matched':'waiting',
    waiting:[...new Set(waiting)], blocked, notes};
}
