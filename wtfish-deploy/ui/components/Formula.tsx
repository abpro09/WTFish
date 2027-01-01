import katex from 'katex';
import 'katex/contrib/mhchem';
import {Fragment,memo} from 'react';

// Explicit pairs keep escaped currency and neighbouring expressions separate.
const delimiters=/(?<!\\)(\$\$[\s\S]*?(?<!\\)\$\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$(?:\\[\s\S]|[^\\$])+\$)/g;
const display=(s:string)=>s.startsWith('\\[')||s.startsWith('$$');
export function typeset(source:string,block=display(source)) {
  const n=source[0]==='$'&&!display(source)?1:2;
  const formula=source.slice(n,-n);
  try{
    return katex.renderToString(formula,{trust:false,strict:false,maxExpand:500,maxSize:20,displayMode:block});
  }catch{return null}
}
export default memo(function Formula({children}:{children:string}){
  return <>{children.split(delimiters).map((v,i,parts)=>{
    if(i%2===0)return <Fragment key={i}>{v.replace(/\\\$/g,'$')}</Fragment>;
    // The archive also uses double dollars for single words inside a sentence.
    const standalone=(/\n\s*$/.test(parts[i-1])||i===1&&!parts[0].trim())&&
      (/^\s*\n/.test(parts[i+1])||i===parts.length-2&&!parts[i+1].trim());
    const block=display(v)&&(!v.startsWith('$$')||standalone||v.includes('\\begin{'));
    const html=typeset(v,block);
    return html===null?<code key={i} title="Could not typeset this expression" className="formula-source">{v}</code>:
      <span key={i} className={block?'formula-block':'formula-inline'} dangerouslySetInnerHTML={{__html:html}}/>;
  })}</>
})
