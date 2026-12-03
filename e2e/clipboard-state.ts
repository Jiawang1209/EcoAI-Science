import {execFile} from 'node:child_process'

export type ClipboardSnapshot = [string,string][][]
type Request={operation:'snapshot'|'restore'|'validate'|'release';name?:string;items?:ClipboardSnapshot}
// Constant code only in argv. Pasteboard data travels solely through pipes and memory.
const script=String.raw`
ObjC.import('AppKit');
function run(){
 const input=$.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile;
 const req=JSON.parse(ObjC.unwrap($.NSString.alloc.initWithDataEncoding(input,$.NSUTF8StringEncoding)));
 const pb=req.name?$.NSPasteboard.pasteboardWithName($(req.name)):$.NSPasteboard.generalPasteboard;
 if(req.operation==='release'){
  if(!req.name)throw Error('Named pasteboard required');pb.releaseGlobally;return 'null';
 }
 if(req.operation==='snapshot'){
  const result=[],items=pb.pasteboardItems;
  for(let i=0;i<items.count;i++){
   const item=items.objectAtIndex(i),formats=item.types,row=[];
   for(let j=0;j<formats.count;j++){
    const type=formats.objectAtIndex(j),data=item.dataForType(type);
    const encoded=ObjC.unwrap(data.base64EncodedStringWithOptions(0));
    if(typeof encoded!=='string')throw Error('Unreadable pasteboard representation');
    row.push([ObjC.unwrap(type),encoded]);
   }
   result.push(row);
  }
  return JSON.stringify(result);
 }
 if(!['restore','validate'].includes(req.operation)||!Array.isArray(req.items))throw Error('Invalid operation');
 const batch=$.NSMutableArray.alloc.init;
 for(const row of req.items){
  if(!Array.isArray(row)||row.length===0)throw Error('Invalid item');
  const item=$.NSPasteboardItem.alloc.init,seen=new Set();
  for(const pair of row){
   if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||!pair[0]||typeof pair[1]!=='string'||seen.has(pair[0]))throw Error('Invalid format');
   seen.add(pair[0]);
   const data=$.NSData.alloc.initWithBase64EncodedStringOptions($(pair[1]),0);
   if(ObjC.unwrap(data.base64EncodedStringWithOptions(0))!==pair[1])throw Error('Invalid bytes');
   if(!item.setDataForType(data,$(pair[0])))throw Error('Cannot build pasteboard item');
  }
  batch.addObject(item);
 }
 if(req.operation==='validate')return 'null';
 // Validate/build every representation before changing the destination.
 pb.clearContents;
 if(batch.count&&!pb.writeObjects(batch))throw Error('Cannot restore pasteboard');
 return 'null';
}`

export function nativeClipboard(request:Request):Promise<ClipboardSnapshot|null>{
 if(process.platform!=='darwin')return Promise.reject(new Error('Complete native clipboard preservation requires macOS in this fixture'))
 return new Promise((resolve,reject)=>{
  const child=execFile('/usr/bin/osascript',['-l','JavaScript','-e',script],{encoding:'utf8',timeout:10000,maxBuffer:32*1024*1024},(error,stdout)=>{
   // Never include captured data or subprocess buffers in test diagnostics.
   if(error){reject(new Error('Native clipboard operation failed'));return}
   try{resolve(JSON.parse(stdout))}catch{reject(new Error('Invalid native clipboard response'))}
  })
  child.stdin?.on('error',()=>{})
  child.stdin?.end(JSON.stringify(request))
 })
}

export async function preserveClipboard():Promise<()=>Promise<void>>{
 const original=await nativeClipboard({operation:'snapshot'})
 if(!Array.isArray(original))throw new Error('Cannot preserve clipboard before test')
 await nativeClipboard({operation:'validate',items:original})
 return async()=>{
  await nativeClipboard({operation:'restore',items:original})
  const restored=await nativeClipboard({operation:'snapshot'})
  if(JSON.stringify(restored)!==JSON.stringify(original))throw new Error('Clipboard restoration verification failed')
 }
}
