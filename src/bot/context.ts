import path, {posix} from "node:path"
/** Only promote mentioned, scope-owned, existing files into deliverable references. */
export async function verifiedArtifacts(text:string,workspace:string,exists:(path:string)=>Promise<boolean>, remote=false,declared:readonly string[]=[]) {
 const paths=remote?posix:path
 const mentioned=new Set<string>()
 const consider=(value:string)=>{
  if(!/\.(?:py|r|rmd|ipynb|md|txt|csv|tsv|json|pdf|png|jpg|jpeg|svg|html|xlsx|docx|pptx)$/i.test(value)||/^[a-z]+:\/\//i.test(value))return
  const path=paths.resolve(workspace,value)
  if(path!==workspace&&!path.startsWith(paths.resolve(workspace)+paths.sep))return
  mentioned.add(path)
 }
 for(const match of text.matchAll(/\]\(([^)]+)\)|`([^`\n]+)`/g))consider((match[1]??match[2]??"").trim())
 // Receipt paths are already structured: do not reinterpret literal backticks/parentheses as Markdown.
 for(const value of declared)consider(value)
 const artifacts:string[]=[],unverified:string[]=[]
 for(const path of mentioned){try{(await exists(path)?artifacts:unverified).push(path)}catch{unverified.push(path)}}
 return{artifacts,unverified}
}
