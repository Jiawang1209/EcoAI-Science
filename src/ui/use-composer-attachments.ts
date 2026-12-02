import {useCallback,type SetStateAction} from 'react'
import {useStore} from '@nanostores/react'
import {$composerAttachments,emptyComposerAttachments,updateComposerAttachments,type ComposerAttachments} from './state/composer-attachments.js'

export function useComposerAttachments(owner:string){
 const state=useStore($composerAttachments)[owner]??emptyComposerAttachments
 const setImages=useCallback((value:SetStateAction<ComposerAttachments['images']>)=>{
  updateComposerAttachments(owner,current=>({...current,images:typeof value==='function'?value(current.images):value}))
 },[owner])
 const setFiles=useCallback((value:SetStateAction<ComposerAttachments['files']>)=>{
  updateComposerAttachments(owner,current=>({...current,files:typeof value==='function'?value(current.files):value}))
 },[owner])
 return{...state,setImages,setFiles}
}
