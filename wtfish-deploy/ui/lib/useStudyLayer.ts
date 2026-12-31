import {useEffect,useRef} from 'react'

// One browser step per open study view. The layer below stays mounted so
// filters, focus, drafts and the exact scroll position survive a short drill.
export function useStudyLayer(close:()=>void,enabled=true){
  const latest=useRef(close)
  latest.current=close
  const token=useRef('')
  useEffect(()=>{
    if(!enabled)return
    const id=token.current=crypto.randomUUID?.()??Date.now()+'-'+Math.random()
    const base=history.state||{}
    const depth=(Number(base.wtDepth)||0)+1
    history.pushState({...base,wtLayer:id,wtDepth:depth},'')
    function pop(e:PopStateEvent){
      if((e.state?.wtDepth||0)>=depth)return
      token.current=''
      latest.current()
    }
    window.addEventListener('popstate',pop)
    return ()=>{
      window.removeEventListener('popstate',pop)
      if(token.current===id&&history.state?.wtLayer===id)history.replaceState(base,'')
    }
  },[enabled])
  return ()=>{
    if(token.current&&history.state?.wtLayer===token.current)history.back()
    else latest.current()
  }
}