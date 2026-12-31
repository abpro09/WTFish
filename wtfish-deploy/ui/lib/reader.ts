// Load only when a scan is visible. Neither PDFs nor PDF.js block the question bank.
export type Layout={sha:string;pages?:[number,[number,number][],number][]}
type Doc={getPage:(n:number)=>Promise<any>;destroy:()=>Promise<void>}
type Book={pdf:Doc;layout:Layout}
const books=new Map<string,{users:number;task:Promise<Book>}>()
let index:Promise<Record<string,Layout>>|undefined
let library:Promise<any>|undefined
async function open(file:string):Promise<Book>{
  const root=new URL('./reader/',location.href)
  index??=fetch(new URL('papers.json',root)).then(r=>r.json()).catch(e=>{index=undefined;throw e})
  const layout=(await index)[file]
  if(!/^(20(0[789]|1[0-6])-[12]|main-2022-0730-2)$/.test(file)||!layout)throw Error('Unknown paper')
  const src=new URL('5.6.205/pdf.min.mjs',root).href
  library??=import(src).then(m=>{
    m.GlobalWorkerOptions.workerSrc=new URL('5.6.205/pdf.worker.min.mjs',root).href
    return m
  }).catch(e=>{library=undefined;throw e})
  const load=async()=>{
    for(const folder of ['source','mirror']){
      const control=new AbortController()
      const timeout=setTimeout(()=>control.abort(),15000)
      try{
        const r=await fetch(new URL(folder+'/'+file+'.pdf',root),{signal:control.signal,redirect:'error'})
        if(!r.ok)continue
        const bytes=new Uint8Array(await r.arrayBuffer())
        if(bytes.length>4000000||String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')continue
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
        if(Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')===layout.sha)return bytes
      }catch{/* Try the pinned copy on timeout or a temporary network error. */}
      finally{clearTimeout(timeout)}
    }
    throw Error('Paper unavailable')
  }
  const [api,bytes]=await Promise.all([library,load()])
  const pdf=await api.getDocument({data:bytes,isEvalSupported:false,useWasm:false,useSystemFonts:true}).promise
  return {pdf,layout}
}
function trim(){
  for(const [id,entry] of books){
    if(books.size<=3)return
    if(entry.users)continue
    books.delete(id)
    entry.task.then(b=>b.pdf.destroy()).catch(()=>{})
  }
}
export function borrow(file:string){
  const entry=books.get(file)||{users:0,task:open(file)}
  entry.users++
  books.delete(file)
  books.set(file,entry)
  entry.task.catch(()=>{if(books.get(file)===entry)books.delete(file)})
  return {task:entry.task,release(){entry.users--;trim()}}
}
export function windowFor(page:NonNullable<Layout['pages']>[number],slot:number){
  const [height,masks]=page
  const top=slot?masks[slot-1][1]:0
  const bottom=masks[slot][0]
  return [top/height,bottom/height]
}
export async function paint(book:Book,pageNo:number,canvas:HTMLCanvasElement,slot?:number,slice?:[number,number]){
  const page=await book.pdf.getPage(pageNo)
  const viewport=page.getViewport({scale:1520/page.getViewport({scale:1}).width})
  const info=book.layout.pages?.[pageNo-1]
  const [a,b]=slice||((info&&slot!==undefined)?windowFor(info,slot):[0,1])
  const sheet=document.createElement('canvas')
  sheet.width=Math.ceil(viewport.width)
  sheet.height=Math.ceil(viewport.height)
  const ctx=sheet.getContext('2d')!
  await page.render({canvasContext:ctx,viewport,annotationMode:0}).promise
  // The raw sheet is never put in the DOM. Keep all keys hidden, including
  // neighbouring questions when showing a passage or its diagrams.
  if(info){
    const [height,masks]=info
    ctx.fillStyle='#fff'
    for(const [top,end] of masks){
      const y=Math.floor(sheet.height*top/height)
      ctx.fillRect(0,y,sheet.width,Math.ceil(sheet.height*end/height)-y)
    }
  }
  // NTA prints the option letters in a separate column near the left edge.
  const y=Math.floor(a*sheet.height)
  canvas.width=sheet.width
  canvas.height=Math.max(1,Math.ceil(b*sheet.height)-y)
  canvas.getContext('2d')!.drawImage(sheet,0,y,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
  sheet.width=sheet.height=0
}
