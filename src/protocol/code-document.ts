import { z } from 'zod'
const owner = { projectId: z.string().min(1).optional(), sessionId: z.string().min(1).optional(), connectionId: z.string().min(1).optional() }
const oneOwner = (request: {projectId?: string | undefined; sessionId?: string | undefined; connectionId?: string | undefined}) => [request.projectId, request.sessionId, request.connectionId].filter(Boolean).length === 1
const ownerMessage = { message: 'projectId、sessionId 与 connectionId 要给且只给一个' }
/** Human editor IPC only; never registered as AI tools. */
export const codeDocumentOperations = {
  readCodeDocument: { request: z.object({...owner, path: z.string().min(1)}).strict().refine(oneOwner, ownerMessage), response: z.object({path:z.string().min(1),workspaceRelativePath:z.string().min(1).optional(),text:z.string(),version:z.string().regex(/^[a-f0-9]{64}$/)}).strict(), mutating: false },
  saveCodeDocument: { request: z.object({...owner,path:z.string().min(1),text:z.string(),expectedVersion:z.string().nullable(),runSessionId:z.string().min(1).optional()}).strict().refine(oneOwner,ownerMessage).refine(r=>!r.runSessionId || (!!r.connectionId && !!r.expectedVersion)), response:z.object({path:z.string().min(1),version:z.string().regex(/^[a-f0-9]{64}$/),bytes:z.int().min(0)}).strict(), mutating:true },
} as const
