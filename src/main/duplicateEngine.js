import { getDB } from './db.js'
import path from 'path'

export async function groupDuplicates(scanModes, scanId) {
  const db = await getDB()

  // Clear previous duplicate groupings
  await db.run(`DELETE FROM file_groups`)
  await db.run(`DELETE FROM duplicate_groups`)

  let groupCounter = 0

  if (scanModes.basic) {
     const files = await db.all(`SELECT id, path, size FROM files WHERE state = 'active'`)
     
     const map = new Map()

     for (const f of files) {
       const key = `${f.size}_${path.basename(f.path)}`
       if (!map.has(key)) map.set(key, [])
       map.get(key).push(f.id)
     }

     for (const [key, ids] of map.entries()) {
       if (ids.length > 1) {
          const res = await db.run(`INSERT INTO duplicate_groups (match_mode, confidence_score) VALUES (?, ?)`, ['basic', 1.0])
          for (const id of ids) {
             await db.run(`INSERT INTO file_groups (group_id, file_id) VALUES (?, ?)`, [res.lastID, id])
          }
       }
     }
  }
  
  if (scanModes.crypto) {
      // Group by identical sha256
      const groups = await db.all(`
        SELECT sha256, GROUP_CONCAT(file_id) as file_ids
        FROM hashes
        WHERE sha256 IS NOT NULL
        GROUP BY sha256
        HAVING COUNT(file_id) > 1
      `)

      for (const group of groups) {
          const ids = group.file_ids.split(',').map(Number)
          const res = await db.run(`INSERT INTO duplicate_groups (match_mode, confidence_score) VALUES (?, ?)`, ['crypto', 1.0])
          for (const id of ids) {
             // We use INSERT OR IGNORE in case it was already caught by basic match
             // But actually file_groups doesn't have unique constraint on file_id, so a file can be in multiple groups.
             // We'll let it be for now, or filter it out in the UI
             await db.run(`INSERT OR IGNORE INTO file_groups (group_id, file_id) VALUES (?, ?)`, [res.lastID, id])
          }
      }
  }



  return true
}
