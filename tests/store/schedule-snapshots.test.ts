import { afterEach, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { migrate, SCHEMA_VERSION } from '../../src/store/schema.js'
import { ScheduleStore } from '../../src/store/schedules.js'

const dbs: Database.Database[] = []
afterEach(() => { for (const db of dbs.splice(0)) db.close() })
function database() { const db = new Database(':memory:'); dbs.push(db); migrate(db); return db }

it('升级 v18 保留没有快照的历史记录，并可重复迁移', () => {
  const db = database()
  const columns = db.prepare('PRAGMA table_info(schedule_runs)').all() as { name: string }[]
  if (columns.some(c => c.name === 'definition_snapshot')) db.exec('ALTER TABLE schedule_runs DROP COLUMN definition_snapshot')
  db.prepare("UPDATE schema_meta SET value='18' WHERE key='version'").run()
  db.exec(`INSERT INTO schedule_runs (id,schedule_id,revision,occurrence_key,trigger,scheduled_for,status,prompt)
    VALUES ('old','schedule',1,'old','manual','2026-08-22T00:00:00Z','queued','历史说明')`)
  migrate(db)
  migrate(db)
  expect(SCHEMA_VERSION).toBe(23)
  expect(db.prepare("SELECT value FROM schema_meta WHERE key='version'").get()).toEqual({ value: String(SCHEMA_VERSION) })
  expect(db.prepare('SELECT definition_snapshot FROM schedule_runs WHERE id=?').get('old')).toEqual({ definition_snapshot: null })
  expect(new ScheduleStore(db).getRun('old')).toMatchObject({ id: 'old', status: 'queued', prompt: '历史说明' })
  expect(new ScheduleStore(db).getRun('old')).not.toHaveProperty('definitionSnapshot')
})

it('快照列在数据库层拒绝无效 JSON', () => {
  const db = database()
  expect((db.prepare('PRAGMA table_info(schedule_runs)').all() as { name: string }[]).map(c => c.name)).toContain('definition_snapshot')
  expect(() => db.exec(`INSERT INTO schedule_runs (id,schedule_id,revision,occurrence_key,trigger,scheduled_for,status,prompt,definition_snapshot)
    VALUES ('bad','schedule',1,'bad','manual','2026-08-22T00:00:00Z','queued','x','{bad')`)).toThrow(/CHECK/)
})
