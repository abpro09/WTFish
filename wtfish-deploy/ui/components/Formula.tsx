import katex from "katex";
import "katex/contrib/mhchem";
import { Fragment, memo } from "react";
const delimiters=/(\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$[^$]+?\$)/g;
export function typeset(source:string) {
 const n=source[0]==='$' && source[1]!=='$'?1:2;
 const formula=source.slice(n,-n);
 try {
  return katex.renderToString(formula,{trust:false,strict:false,maxExpand:500,maxSize:20,displayMode:source.startsWith('\\[')});
 } catch { return null; }
}
export default memo(function Formula({children}:{children:string}){
 return <>{children.split(delimiters).map((v,i)=>{
 if(i%2===0)return <Fragment key={i}>{v}</Fragment>;
 const html=typeset(v);
 return html===null?<span key={i} role="note">[Formula unavailable. Check the source or report a rendering issue.]</span>:<span key={i} dangerouslySetInnerHTML={{__html:html}}/>;
 })}</>
})
