/** Internal permissions stay on disk; expose only public receipt and trace facts. */
import {publicTaskTrace} from '../protocol/task-trace.js'
import type {团队} from './types.js'
export function taskTeamSnapshot(team:团队){
 return {...team,
  members:team.members.map(({taskSettings:_settings,...member})=>member),
  tasks:team.tasks.map(({settings:_settings,trace,...task})=>({...task,...(trace?{trace:publicTaskTrace(trace)}:{})})),
 }
}
