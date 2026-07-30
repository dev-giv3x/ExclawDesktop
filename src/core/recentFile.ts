import { basenameWithoutExtension, normalizeProject, type ProjectData } from './project'
export interface PreparedRecentFile{project:ProjectData;name:string;path:string}
export function prepareRecentFile(path:string,bytes:number[]|Uint8Array):PreparedRecentFile{
  const text=new TextDecoder().decode(bytes instanceof Uint8Array?bytes:new Uint8Array(bytes))
  const project=normalizeProject(JSON.parse(text))
  if(!project.pages.length)throw new Error('Project has no pages')
  return{project,name:basenameWithoutExtension(path),path}
}