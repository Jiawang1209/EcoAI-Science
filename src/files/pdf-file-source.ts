import {open,stat,lstat,realpath} from 'node:fs/promises'
import {constants,lstatSync,realpathSync,unlinkSync,type Stats} from 'node:fs'
import {dirname,join,basename} from 'node:path'
import {createHash} from 'node:crypto'
export type PdfFileSource={path:string;size:number;fingerprint:string;identity:string}
export type PdfFileCopy=PdfFileSource&{parentIdentity:string}
const directoryIdentity=(info:Stats)=>[info.dev,info.ino].join(':')
/** Only remove our unchanged copy in its original canonical directory. Metadata checks
 * and unlink execute together without an asynchronous JavaScript gap. */
export function removePdfCopy(copy:PdfFileCopy){
 try{
  const parent=dirname(copy.path),parentInfo=lstatSync(parent)
  if(!parentInfo.isDirectory()||parentInfo.isSymbolicLink()||directoryIdentity(parentInfo)!==copy.parentIdentity||realpathSync(parent)!==parent)return
  const info=lstatSync(copy.path)
  if(info.isFile()&&!info.isSymbolicLink()&&pdfFileIdentity(info)===copy.identity)unlinkSync(copy.path)
 }catch{/* A missing, inaccessible or replaced entity is no longer ours to remove. */}
}
const identities=new Map<string,PdfFileSource>()
export function rememberPdfFile(source:PdfFileSource){identities.delete(source.path);if(identities.size>=64)identities.delete(identities.keys().next().value!);identities.set(source.path,source)}
export const pdfFileIdentity=(s:Stats)=>[s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs].join(':')
export async function assertPdfFile(source:PdfFileSource){if(pdfFileIdentity(await stat(source.path))!==source.identity)throw Error('PDF 文件版本已变化，请重新打开')}
export async function inspectPdfFile(path:string,expected?:string,signal?:AbortSignal):Promise<PdfFileSource>{
 signal?.throwIfAborted();const file=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0));try{const before=await file.stat();if(!before.isFile()||!Number.isSafeInteger(before.size))throw Error('PDF 来源不是普通文件');const identity=pdfFileIdentity(before),saved=identities.get(path);if(saved?.identity===identity){if(expected&&saved.fingerprint!==expected)throw Error('PDF 文件版本已变化，请重新打开');await assertPdfFile(saved);signal?.throwIfAborted();return saved}const hash=createHash('sha256'),buffer=Buffer.allocUnsafe(256*1024);let at=0
 while(at<before.size){signal?.throwIfAborted();const {bytesRead}=await file.read(buffer,0,Math.min(buffer.length,before.size-at),at);if(!bytesRead)throw Error('PDF 文件被截断');hash.update(buffer.subarray(0,bytesRead));at+=bytesRead}
 const fingerprint=hash.digest('hex'),source={path,size:before.size,identity,fingerprint};if(expected&&fingerprint!==expected)throw Error('PDF 文件版本已变化，请重新打开后更新资料库');if(pdfFileIdentity(await file.stat())!==identity)throw Error('PDF 文件在读取时发生变化');await assertPdfFile(source);signal?.throwIfAborted();rememberPdfFile(source);return source
 }finally{await file.close()}
}
export async function copyPdfFile(source:PdfFileSource,target:string,signal?:AbortSignal){
 await assertPdfFile(source)
 const parent=await realpath(dirname(target)),parentInfo=await lstat(parent)
 if(!parentInfo.isDirectory()||parentInfo.isSymbolicLink())throw Error('PDF 副本目录已变化')
 const owned=(info:Stats):PdfFileCopy=>({path:join(parent,basename(target)),size:source.size,fingerprint:source.fingerprint,identity:pdfFileIdentity(info),parentIdentity:directoryIdentity(parentInfo)})
 const input=await open(source.path,constants.O_RDONLY|(constants.O_NOFOLLOW??0));let output:Awaited<ReturnType<typeof open>>|undefined,complete=false;try{if(pdfFileIdentity(await input.stat())!==source.identity)throw Error('PDF 来源已替换');output=await open(target,'wx',0o600);const buffer=Buffer.allocUnsafe(256*1024),hash=createHash('sha256');let at=0
 while(at<source.size){signal?.throwIfAborted();const {bytesRead}=await input.read(buffer,0,Math.min(buffer.length,source.size-at),at);if(!bytesRead)throw Error('PDF 来源被截断');hash.update(buffer.subarray(0,bytesRead));let written=0;while(written<bytesRead){const result=await output.write(buffer,written,bytesRead-written,at+written);if(!result.bytesWritten)throw Error('PDF 副本写入失败');written+=result.bytesWritten}at+=bytesRead}
 if(hash.digest('hex')!==source.fingerprint||pdfFileIdentity(await input.stat())!==source.identity)throw Error('PDF 来源在复制时发生变化');await assertPdfFile(source);const copy=owned(await output.stat());signal?.throwIfAborted();complete=true;return copy
 }finally{const partial=output&&!complete?await output.stat().then(owned).catch(()=>undefined):undefined;await input.close();await output?.close();if(partial)removePdfCopy(partial)}
}
