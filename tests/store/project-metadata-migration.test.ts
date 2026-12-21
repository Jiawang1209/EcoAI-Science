import { expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { migrate, SCHEMA_VERSION } from '../../src/store/schema.js'
import { ProjectStore } from '../../src/store/projects.js'

it('upgrades v19 project rows with safe defaults, enforces metadata constraints and stays idempotent', () => {
  const db = new Database(':memory:')
  try {
    db.exec(`CREATE TABLE schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      INSERT INTO schema_meta VALUES ('version','19');
      CREATE TABLE projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, workspace TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, temporary INTEGER NOT NULL DEFAULT 0);
      INSERT INTO projects VALUES ('old','Original','/legacy/work','2026-11-01T00:00:00Z',0);`)
    migrate(db)
    expect(SCHEMA_VERSION).toBe(23)
    expect(db.prepare("SELECT value FROM schema_meta WHERE key='version'").get()).toEqual({ value: String(SCHEMA_VERSION) })
    expect(db.prepare('SELECT description,favorite FROM projects WHERE id=?').get('old')).toEqual({ description: '', favorite: 0 })
    const store = new ProjectStore(db)
    expect(store.get('old')).toEqual({ projectId:'old',name:'Original',workspace:'/legacy/work',createdAt:'2026-11-01T00:00:00Z' })
    expect(() => db.exec("UPDATE projects SET favorite=2 WHERE id='old'")).toThrow()
    expect(() => db.exec("UPDATE projects SET description=NULL WHERE id='old'")).toThrow()
    store.update('old', { description:'Research metadata', favorite:true })
    migrate(db)
    expect(store.summary('old')).toMatchObject({ projectId:'old',name:'Original',description:'Research metadata',favorite:true,totalSessionCount:0 })
  } finally { db.close() }
})
