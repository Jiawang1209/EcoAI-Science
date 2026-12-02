/** A red cleanup assertion must still reach its fixture's finally block. */
export async function withDeadline<T>(work:Promise<T>|T,ms=1500):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined
 try{return await Promise.race([Promise.resolve(work),new Promise<never>((_resolve,reject)=>{
  timer=setTimeout(()=>reject(new Error('owned CLI operation exceeded fixture deadline')),ms)
 })])}finally{clearTimeout(timer)}
}
