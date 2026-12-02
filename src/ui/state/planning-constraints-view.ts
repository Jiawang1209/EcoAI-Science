import {atom} from 'nanostores'
import {useStore} from '@nanostores/react'

export type PlanningConstraintDraft={absoluteTolerance?:string;unitMissing?:boolean;revision:number;inputs:string;root:string;method:string;units:string;missing:string;execute:boolean;review:boolean;numeric:boolean;dataPath:string;column:string;metric:'mean'|'sum'|'min'|'max';missingRule:''|'drop'|'block';step:string}
type View={planningConstraints?:{open?:boolean;draft?:PlanningConstraintDraft}|undefined;clarification?:{key:string;answers:string[]}|undefined}
const initial:View={}
const views=atom<ReadonlyMap<string,View>>(new Map())
/** Window-local drafts, keyed by owner. Never an execution permission or persisted source. */
export function usePlanningConstraintView(owner?:string){
 const all=useStore(views),current=owner?all.get(owner)??initial:initial
 const update=(patch:Partial<View>)=>{
  if(!owner)return
  const next=new Map(views.get()),previous=next.get(owner)??initial
  next.delete(owner);next.set(owner,{...previous,...patch})
  if(next.size>64)next.delete(next.keys().next().value!)
  views.set(next)
 }
 return{...current,update}
}
export function restorePlanningConstraintView(owner:string,patch:Partial<View>){
 const next=new Map(views.get()),previous=next.get(owner)??initial
 next.delete(owner);next.set(owner,{...previous,...patch})
 if(next.size>64)next.delete(next.keys().next().value!)
 views.set(next)
}
export function resetPlanningConstraintViews(){views.set(new Map())}
