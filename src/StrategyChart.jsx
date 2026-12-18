import React,{useId,useState} from 'react';
import {strategyCharts} from '../shared/strategy-charts.js';
import {ChartNoAxesCombined, ArrowUpRight, ArrowDownRight} from 'lucide-react';

export default function StrategyChart({strategy}) {
  const [direction,setDirection]=useState('bullish');
  const id=useId();
  const data=strategyCharts[strategy.id];
  if(!data) return null;
  const bearish=direction==='bearish', side=bearish?1:0;
  const left=48,right=680,top=30,bottom=295;
  const x=index=>left+index*(right-left)/(data.prices.length-1);
  const y=value=>bottom-(bearish?100-value:value)*(bottom-top)/100;
  const path=(values,start=0)=>values.map((value,i)=>(i?'L':'M')+x(i+start).toFixed(2)+','+y(value).toFixed(2)).join(' ');
  const gap=strategy.id==='gap-fill'?2:null;
  const pricePath=gap?path(data.prices.slice(0,gap))+' '+path(data.prices.slice(gap),gap):path(data.prices);
  const color=bearish?'#f78c94':'#5ee2bb';
  const zone=data.zone;
  return <section className="chart-card" aria-label="Illustrative chart example">
    <div className="chart-header">
      <div><h2><ChartNoAxesCombined size={20}/> Chart example</h2><p>{data.title}</p></div>
      <div className="chart-toggle" aria-label="Example direction"><button type="button" onClick={()=>setDirection('bullish')} aria-pressed={!bearish} className={!bearish?'selected':''}><ArrowUpRight size={16}/> Bullish</button><button type="button" onClick={()=>setDirection('bearish')} aria-pressed={bearish} className={bearish?'selected':''}><ArrowDownRight size={16}/> Bearish</button></div>
    </div>
    <div className="chart-scroll" tabIndex={0} aria-label="Scrollable chart">
      <svg className="strategy-chart" viewBox="0 0 850 335" role="img" aria-labelledby={id+'-title '+id+'-desc'}>
        <title id={id+'-title'}>{`${data.title}, ${direction} schematic`}</title>
        <desc id={id+'-desc'}>{`${data.caption} ${data.marks.map((m,i)=>(i+1)+': '+m.labels[side]).join('; ')}`}</desc>
        <defs><clipPath id={id+'-plot'}><rect x={left} y={top} width={right-left+2} height={bottom-top}/></clipPath></defs>
        {[0,25,50,75,100].map(v=><line key={v} x1={left} x2={right} y1={y(v)} y2={y(v)} className="chart-gridline"/>)}
        {[0,0.25,0.5,0.75,1].map(f=><line key={f} x1={left+(right-left)*f} x2={left+(right-left)*f} y1={top} y2={bottom} className="chart-gridline"/>)}
        {zone&&<g><rect x={x(zone.start)} y={Math.min(y(zone.low),y(zone.high))} width={Math.max(5,x(zone.end)-x(zone.start))} height={Math.abs(y(zone.high)-y(zone.low))} className="chart-zone"/><text x={x(zone.start)+7} y={Math.min(y(zone.low),y(zone.high))+14} className="chart-zone-text">{zone.labels[side]}</text></g>}
        {data.divider&&<g><line x1={x(data.divider.index)} x2={x(data.divider.index)} y1={top} y2={bottom} className="chart-divider"/><text x={x(data.divider.index)+6} y={20} className="chart-axis-text">{data.divider.label}</text></g>}
        {[...data.levels].sort((a,b)=>y(a.value)-y(b.value)).map((l,i,levels)=>{
          // Keep level labels readable even where two horizontal levels are close.
          let labelY=y(l.value);
          for(let j=0;j<i;j++) labelY=Math.max(labelY,y(levels[j].value)+17*(i-j));
          return <g key={l.value}><line x1={left} x2={right+7} y1={y(l.value)} y2={y(l.value)} className="chart-level"/><path d={`M${right+7},${y(l.value)} L${right+15},${labelY}`} className="chart-level"/><text x={right+21} y={labelY+4} className="chart-level-text">{l.labels[side]}</text></g>;
        })}
        <g clipPath={'url(#'+id+'-plot)'}>
          {data.indicators?.map(l=><path key={l.label} d={path(l.values)} stroke={l.color} className="chart-indicator"/>)}
          <path d={pricePath} stroke={color} className="chart-price"/>
          {data.candles?.map(c=>{
            const up=bearish?c.c<c.o:c.c>c.o, fill=up?'#5ee2bb':'#f78c94';
            return <g key={c.index}><line x1={x(c.index)} x2={x(c.index)} y1={y(c.h)} y2={y(c.l)} stroke={fill} strokeWidth="1.7"/><rect x={x(c.index)-6} y={Math.min(y(c.o),y(c.c))} width={12} height={Math.max(2,Math.abs(y(c.o)-y(c.c)))} rx="1" fill={fill} stroke="#111923" strokeWidth="1"/></g>;
          })}
        </g>
        {data.marks.map((m,i)=>{
          const cx=x(m.index),cy=y(data.prices[m.index]),below=(m.placement==='below')!==bearish;
          const markerY=Math.max(top+8,Math.min(bottom-8,cy+(below?23:-23)));
          return <g key={i}><line x1={cx} x2={cx} y1={cy} y2={markerY} stroke={color} strokeDasharray="2 3"/><circle cx={cx} cy={cy} r="3.2" fill={color}/><circle cx={cx} cy={markerY} r="9" fill="#182c38" stroke={color} strokeWidth="1.4"/><text x={cx} y={markerY+3.6} textAnchor="middle" className="chart-marker-text">{i+1}</text></g>;
        })}
        <text x={left-12} y={(top+bottom)/2} transform={`rotate(-90 ${left-12} ${(top+bottom)/2})`} className="chart-axis-text" textAnchor="middle">Relative price</text>
        <text x={left} y={bottom+24} className="chart-axis-text">Earlier</text><text x={right} y={bottom+24} className="chart-axis-text" textAnchor="end">Later</text>
      </svg>
    </div>
    <div className="chart-legend"><span><i style={{background:color}}/> Price path</span>{data.indicators?.map(l=><span key={l.label}><i style={{background:l.color}}/> {l.label}</span>)}{data.candles&&<span><i className="candle-key"/> Example candles</span>}<span className="chart-schematic">Schematic · not historical prices</span></div>
    <div className="chart-steps">{data.marks.map((m,i)=><div key={i}><span className="chart-step-number" style={{borderColor:color,color}}>{i+1}</span><span>{m.labels[side]}</span></div>)}</div>
    <p className="chart-caption">{data.caption}</p>
  </section>;
}
