// Hand-drawn SVG. Keep the illustration local so the dashboard needs no image request.
export default function Ocean(){
  return <svg aria-hidden="true" className="ocean" viewBox="0 0 540 310" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id="sea" cx=".67" cy="-.07" r=".96">
        <stop stopColor="#9effde"/><stop offset=".25" stopColor="#18a2ac"/><stop offset=".56" stopColor="#066077"/><stop offset="1" stopColor="#0a263e"/>
      </radialGradient>
      <linearGradient id="deep" x2="0" y2="1">
        <stop stopColor="#1cb5be"/><stop offset=".26" stopColor="#116983"/><stop offset="1" stopColor="#05213a"/>
      </linearGradient>
      <linearGradient id="belly" x2=".1" y2="1"><stop stopColor="#a1f4dc"/><stop offset="1" stopColor="#21879d"/></linearGradient>
      <linearGradient id="shafts" x2="0" y2="1"><stop stopColor="#e0fff8" stopOpacity=".37"/><stop offset="1" stopColor="#e0fff8" stopOpacity="0"/></linearGradient>
      <linearGradient id="mist"><stop stopColor="#0a253a"/><stop offset=".62" stopColor="#0a253a" stopOpacity=".32"/><stop offset="1" stopColor="#0a253a" stopOpacity="0"/></linearGradient>
      <pattern id="spots" width="28" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(6) skewX(13)">
        <g fill="#9ce6d6"><circle cx="3" cy="3" r="1.8"/><circle cx="12" cy="3" r="1.25"/><circle cx="21" cy="4" r="1.64"/><circle cx="8" cy="11" r="1.34"/><circle cx="17" cy="10" r="1.8"/><circle cx="26" cy="12" r="1.35"/></g>
        <path d="M23 0v15" stroke="#8bebda" strokeWidth=".7" opacity=".4"/>
      </pattern>
      <path id="shoal" d="M0 0Q7-6 16-1L21-4L20 0L21 4L16 1Q6 5 0 0"/>
      <path id="rock" d="M0 292L30 274 53 277 100 245 128 243 140 247 172 243 211 266 241 269 267 287 330 297 374 281 403 247 425 247 440 228 478 220 488 206 509 201 540 178V320H0Z"/>
      <g id="kelp" fill="none" strokeLinecap="round">
        <path strokeWidth="4" d="M0 0Q2-18-4-25T0-51M1-18Q15-22 13-42M-2-12Q-15-18-15-34M-4-30Q-14-38-12-47"/>
        <path strokeWidth="2.5" d="M-14-21Q-25-26-21-38M-6-40L-6-55M13-32Q21-35 19-49M10-25Q6-29 7-38M1-6Q21-10 23-26M-3-43Q5-45 5-60"/>
      </g>
    </defs>
    <path fill="url(#sea)" d="M0 0H540V310H0Z"/>
    {[...Array(19)].map((_,i)=><path key={i} d={'M'+(234+i*14)+' -4h'+(3+i%4*3)+'l'+(-246+i*13)+' 285h-'+(10+i%5*7)+'Z'} fill="url(#shafts)" opacity={.16+(i*7%11)*.06}/>)}
    <g fill="none" stroke="#baffee" opacity=".32">
      {Array.from({length:40},(_,i)=><path key={i} d={'M'+(128+i*73%420)+' '+(i*19%35-4)+'q14 -5 36 -1t'+(i%6*9)+' 0'} strokeWidth={.35+i%4*.54}/>)}
    </g>
    <g className="tide-particles" fill="#b4fff9">{Array.from({length:96},(_,i)=><circle key={i} cx={i*113%540} cy={i*i*3%281} r={.4+i%4*.27} opacity={.14+i%6*.075}/>)}</g>
    <use href="#rock" fill="#0b5369" transform="translate(0 -16)" opacity=".49"/>
    <g fill="#064057">
      <use href="#rock"/>
      {[128,144,399,439,450,476,528].map((x,i)=><use key={x} href="#kelp" stroke="#064057" transform={'translate('+x+' '+(x<200?250:260-(x-399)*.45)+') scale('+(i%3*.22+.3)+')'}/>)}
    </g>
    <g fill="#03364f" opacity=".72">
      {[[150,81],[176,71],[157,63],[195,81],[211,68],[219,89],[126,72],[132,92],[92,86],[340,229],[357,217],[367,231],[392,203],[323,242],[346,249],[381,217],[456,76],[484,65],[507,61],[497,82],[477,89]].map(([x,y],i)=><use key={i} href="#shoal" transform={'translate('+x+' '+y+') rotate('+(i%5*5-10)+') scale('+(.4+i%4*.19)+')'}/>)}
    </g>
    <g className="whale-glide" transform="translate(23 2) rotate(7 300 142)">
      <path fill="#083551" d="M194 152Q186 192 146 202Q171 207 239 165M321 161Q345 184 375 177L350 155"/>
      <path fill="url(#deep)" stroke="#53c5c4" strokeWidth="1.35" d="M225 117Q252 97 276 63Q283 58 285 71Q292 107 329 133M354 138Q373 134 384 116Q387 133 411 140"/>
      <path fill="url(#deep)" stroke="#46b4b9" strokeWidth="1" d="M369 145Q433 150 455 106Q466 83 489 71Q470 92 471 118Q472 147 456 159Q472 184 466 212Q460 192 440 181Q427 169 397 167L356 164Z"/>
      <path fill="#70dbd6" d="M402 141Q440 138 455 106Q466 83 489 71Q468 88 456 114Q439 144 402 144"/>
      <path fill="url(#deep)" d="M114 132Q120 113 162 108Q231 88 288 110C342 128 367 146 423 138L419 165Q367 159 314 172Q212 204 133 160Q107 147 114 132Z"/>
      <path d="M114 133Q124 112 163 108Q231 88 288 110C342 128 367 146 423 138" fill="none" stroke="#94f8dd" strokeWidth="2"/>
      <path fill="url(#spots)" opacity=".83" d="M119 130Q131 116 164 112Q230 93 287 114Q367 146 409 142L404 153Q350 150 271 163L206 160Q164 132 119 130Z"/>
      <path fill="url(#belly)" d="M113 136C137 158 182 147 228 164Q264 177 322 163Q380 151 417 160Q368 158 318 172Q205 207 126 157Q112 147 113 136Z"/>
      <path d="M113 136Q130 149 163 147" fill="none" stroke="#052640" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="154" cy="139" r="4.6" fill="#8eddd1"/><circle cx="154" cy="139" r="3.6" fill="#041f33"/><circle cx="153" cy="138" r="1.15" fill="white"/>
      {[0,1,2,3,4].map(i=><path key={i} fill="none" stroke="#062b47" strokeWidth="2.3" strokeLinecap="round" d={'M'+(196+i*6)+' 137q-5 11 3 '+(21+i*1.5)}/>)}
      <path d="M227 150C258 156 291 195 327 226Q289 224 249 196Q230 183 221 164" fill="url(#deep)" stroke="#3a90a4" strokeWidth=".8"/>
      <path d="M232 154Q261 161 313 217Q269 199 232 154" fill="url(#spots)" opacity=".65"/>
      <path d="M351 164Q370 179 391 177L376 163" fill="#0c435d"/>
    </g>
    <g fill="#08293f"><path d="M0 259L60 248 91 252 132 279 176 270 210 284 258 285 302 306 345 296 401 293 452 258 480 249 500 227 535 222 540 219V310H0Z"/>
    <use href="#kelp" stroke="#08293f" transform="translate(516 241) scale(1.2)"/><use href="#kelp" stroke="#08293f" transform="translate(473 264) scale(.75)"/><use href="#kelp" stroke="#08293f" transform="translate(211 296) scale(.64)"/></g>
    <path fill="url(#mist)" d="M0 0H241V310H0Z"/>
  </svg>
}
