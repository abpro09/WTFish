const curves:Record<string,[string,string,string,string,string,string]>={
  'Velocity and time':['Time','Velocity','M45 108L292 28','u','v','Constant acceleration gives a straight line. The shaded trapezium is the displacement for this positive velocity.'],
  'Arrhenius equation':['1/T','ln k','M45 27L292 115','ln A','','For fixed A and positive activation energy, the slope is −Eₐ/R.'],
  'Photoelectric threshold':['Frequency','Maximum kinetic energy','M105 130L292 25','','ν₀','Above the threshold ν₀ the slope is h. Below it, no photoelectrons are emitted.'],
  'Radioactive half-life':['Time','N / N₀','M45 22C73 48 100 66 127 76C157 89 184 97 209 103C236 109 264 114 291 116.5','1','½','At equal time intervals of one half-life, the remaining fraction falls from 1 to ½, ¼ and ⅛.'],
  'SHM energy':['Displacement','Potential energy','M45 22Q168 238 291 22','E','0','The parabola reaches zero at equilibrium and total energy E at either turning point.'],
  'Ideal gas':['1 / Volume','Pressure','M45 130L292 22','','','At constant temperature and fixed amount of gas the line passes through the origin and has slope nRT.'],
  'RC charging':['Time','Charge','M45 130C80 63 123 48 168 35S260 24 292 23','CV','','The rising curve approaches CV. The initial slope is V/R.']
};
export default function RecallFigure({title}:{title:string}){
  const curve=curves[title];
  if(!curve)return null;
  const [x,y,path,a,b,caption]=curve;
  return <figure className="tide-graph">
    <svg role="img" aria-label={caption} viewBox="0 0 320 164">
      <path d="M45 16V130H304" stroke="currentColor" fill="none"/>
      {title==='Velocity and time'&&<path d={path+'V130H45Z'} fill="currentColor" opacity=".13"/>}
      {title==='Radioactive half-life'&&<path d="M45 76H127V130M45 103H209V130M45 116.5H291V130" fill="none" strokeDasharray="3 3" stroke="currentColor"/>}
      {title==='SHM energy'&&<path d="M168 22V130M45 22H291" stroke="currentColor" strokeDasharray="3 3"/>}
      {title==='RC charging'&&<path d="M45 22H292" stroke="currentColor" strokeDasharray="4 3"/>}
      <path d={path} stroke="currentColor" fill="none" strokeWidth="2.6" strokeLinecap="round"/>
      <g fontSize="11" fill="currentColor"><text x="45" y="11">{y}</text><text x="304" y="154" textAnchor="end">{x}</text>
        <text x="38" y={title==='Velocity and time'?110:26} textAnchor="end">{a}</text>
        <text x={title==='SHM energy'?164:title==='Photoelectric threshold'?99:title==='Radioactive half-life'?30:298} y={title==='Radioactive half-life'?79:title==='Velocity and time'?28:143}>{b}</text>
      </g>
    </svg><figcaption>{caption}</figcaption>
  </figure>
}
