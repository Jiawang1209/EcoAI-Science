import {atom} from 'nanostores'
import type {ComposerImageAttachment,ComposerFileAttachment} from './view.js'

export interface ComposerAttachments {images:ComposerImageAttachment[];files:ComposerFileAttachment[]}
export const emptyComposerAttachments:ComposerAttachments={images:[],files:[]}
/** Same window lifetime and owner as the text draft; File objects never enter storage or IPC here. */
export const $composerAttachments=atom<Readonly<Record<string,ComposerAttachments>>>({})
export function updateComposerAttachments(owner:string,update:(current:ComposerAttachments)=>ComposerAttachments):void{
 const previous=$composerAttachments.get(),next=update(previous[owner]??emptyComposerAttachments)
 if(!next.images.length&&!next.files.length){
  if(!(owner in previous))return
  const remaining={...previous};delete remaining[owner];$composerAttachments.set(remaining)
 }else $composerAttachments.set({...previous,[owner]:next})
}
