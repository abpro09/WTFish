import labels from './labels.json';

// Compact groups keep one copy of each topic/difficulty pair in the bundle.
// Never use an archive or text-match label as evidence of concept transfer.
export type ArchiveTag={topic:string;level:string;legacy:boolean;matched:boolean};
const tags=new Map<string,ArchiveTag>();
for(const [topic,level,legacy,keys] of labels as [string,number,number,string][]){
  for(const key of keys.split(' ')){
    const matched=key.includes(':');
    tags.set(matched?key:'main:'+key,{topic,level:['','Easy','Moderate','Hard'][level],legacy:!!legacy,matched});
  }
}
export const archive=(id:string)=>tags.get(id);
export function tagLine(id:string){
  const t=archive(id);
  return t?[t.matched?'Suggested':'Archive',t.topic,t.level].filter(Boolean).join(' · '):'';
}
