import { ipcMain, dialog, app, shell } from 'electron'
import { getDB } from './db.js'
import { recursiveScan, countFiles } from './scanner.js'
import { markForDeletion, confirmBatchDelete, undoLastAction } from './safeDelete.js'

export function registerHandlers() {
  ipcMain.handle('select-folder', async (event, options) => {
    const { filePaths } = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: options?.title || 'Select Folder'
    })
    return filePaths[0] || null
  })

  ipcMain.handle('start-scan', async (event, { folders, scanModes }) => {
    const db = await getDB()

    // Helper: log to console AND send to renderer activity log
    const emit = (message) => {
      console.log(message)
      if (!event.sender.isDestroyed()) {
        event.sender.send('scan-log', { message })
      }
    }

    emit(`[SCAN] Starting scan with modes: ${JSON.stringify(scanModes)}`)
    emit(`[SCAN] Folders: ${folders.map(f => `${f.path} (${f.role})`).join(', ')}`)
    
    // Create new scan record with config
    const result = await db.run(
      `INSERT INTO scans (status, configuration) VALUES (?, ?)`,
      ['running', JSON.stringify(scanModes)]
    )
    const scanId = result.lastID

    try {
      // 1. Register folders
      for (const f of folders) {
        await db.run(
          `INSERT OR IGNORE INTO folders (path, access_level) VALUES (?, ?)`,
          [f.path, f.role]
        )
      }

      // 2. Fetch folder IDs and Count Files
      const folderRecords = await db.all(`SELECT id, path FROM folders`)
      emit(`[SCAN] Registered ${folderRecords.length} folders in DB. Counting files...`)
      
      let grandTotalFiles = 0;
      for (const f of folderRecords) {
         if (folders.find(reqF => reqF.path === f.path)) {
            const c = await countFiles(f.path);
            grandTotalFiles += c;
         }
      }
      
      if (!event.sender.isDestroyed()) {
         event.sender.send('scan-start', { totalFiles: grandTotalFiles })
      }

      // 3. Scan each folder recursively - emit progress for every file found
      let totalFilesScanned = 0
      for (const f of folderRecords) {
        if (folders.find(reqF => reqF.path === f.path)) {
          emit(`[SCAN] Scanning folder: ${f.path}`)
          await recursiveScan(f.path, f.id, (progress) => {
             totalFilesScanned++
             // Send IPC to update counters + current file
             if (!event.sender.isDestroyed()) {
                 event.sender.send('scan-progress', { ...progress, totalFilesScanned })
             }
             // Log every 100th file to the activity terminal so it doesn't flood
             if (totalFilesScanned % 100 === 0 && !event.sender.isDestroyed()) {
                event.sender.send('scan-log', { message: `[INDEX] ${totalFilesScanned} files scanned... currently: ${progress.filePath}` })
             }
          })
        }
      }
      emit(`[SCAN] File scan complete. Total files indexed: ${totalFilesScanned}`)

      // 4. Only load workers if advanced modes are needed
      const needsWorkers = scanModes.crypto
      
      if (needsWorkers) {
        emit(`[SCAN] Loading worker queues for advanced modes...`)
        try {
          const allFiles = await db.all(`SELECT f.id, f.path FROM files f WHERE f.state = 'active'`)
          const { enqueueHashJob } = await import('./jobQueue.js')
          
          const queuePromises = []
          let hashCount = 0

          for (const file of allFiles) {
             if (scanModes.crypto) {
                 queuePromises.push(
                    enqueueHashJob(file.path).then(async (res) => {
                       if (res && res.success) {
                          await db.run(`INSERT OR IGNORE INTO hashes (file_id) VALUES (?)`, [file.id])
                          await db.run(`UPDATE hashes SET sha256 = ? WHERE file_id = ?`, [res.sha256, file.id])
                          hashCount++
                          if (!event.sender.isDestroyed()) {
                             event.sender.send('scan-progress', { type: 'hash', path: file.path, method: 'SHA-256' })
                             if (hashCount % 50 === 0) {
                                event.sender.send('scan-log', { message: `[SHA256] ${hashCount} hashes done, last: ${file.path}` })
                             }
                          }
                       }
                    }).catch(err => emit(`[WORKER] Hash error: ${file.path} — ${err.message}`))
                 )
             }
          }

          emit(`[SCAN] Waiting for ${queuePromises.length} worker jobs...`)
          await Promise.all(queuePromises)
          emit(`[SCAN] All worker jobs completed.`)
        } catch (workerErr) {
          emit(`[SCAN] Worker system failed, continuing with basic grouping: ${workerErr.message}`)
        }
      } else {
        emit(`[SCAN] Basic mode only — skipping workers.`)
      }

      // 5. Group duplicates
      emit(`[SCAN] Running duplicate grouping engine...`)
      if (!event.sender.isDestroyed()) {
         event.sender.send('scan-progress', { type: 'grouping', path: 'Analyzing final groups...', method: 'Duplicate Engine' })
      }
      const { groupDuplicates } = await import('./duplicateEngine.js')
      await groupDuplicates(scanModes, scanId)

      // Check results
      const groupCount = await db.get(`SELECT COUNT(*) as cnt FROM duplicate_groups`)
      emit(`[SCAN] ✅ COMPLETE! Found ${groupCount.cnt} duplicate groups.`)

      await db.run(`UPDATE scans SET status = 'completed' WHERE id = ?`, [scanId])
      
      // Notify frontend that scan is done
      if (!event.sender.isDestroyed()) {
        event.sender.send('scan-complete', { success: true, scanId, groupCount: groupCount.cnt })
      }
      
      return { success: true, scanId, groupCount: groupCount.cnt }
    } catch (error) {
      emit(`[SCAN] ❌ FAILED: ${error.message}`)
      await db.run(`UPDATE scans SET status = 'failed' WHERE id = ?`, [scanId])
      if (!event.sender.isDestroyed()) {
        event.sender.send('scan-log', { message: `[ERROR] Scan failed: ${error.message}` })
      }
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('mark-for-deletion', async (event, fileIds) => {
    try {
      await markForDeletion(fileIds)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('confirm-batch-delete', async () => {
    try {
      await confirmBatchDelete()
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('open-file', async (event, path) => {
    try {
      await shell.openPath(path)
      return { success: true }
    } catch(err) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('open-external', async (event, url) => {
    try {
      await shell.openExternal(url)
      return { success: true }
    } catch(err) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('open-folder', async (event, path) => {
    try {
      shell.showItemInFolder(path)
      return { success: true }
    } catch(err) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('undo-last', async () => {
    const success = await undoLastAction()
    return { success }
  })

  ipcMain.handle('get-duplicates', async () => {
    const db = await getDB()
    
    // Fetch all groups
    const groups = await db.all(`SELECT id as group_id, match_mode FROM duplicate_groups`)
    
    // Fetch all file mappings
    const mappings = await db.all(`
      SELECT fg.group_id, f.id, f.path, f.size, f.state, o.access_level 
      FROM file_groups fg
      JOIN files f ON fg.file_id = f.id
      JOIN folders o ON f.folder_id = o.id
      WHERE f.state != 'trashed'
    `)

    // Organize into nested structure
    const results = groups.map(g => {
       return {
          ...g,
          files: mappings.filter(m => m.group_id === g.group_id)
       }
    }).filter(g => g.files.length > 1) // Only return true duplicates

    return results
  })
  ipcMain.handle('get-trash-log', async () => {
    const db = await getDB()
    return await db.all(`SELECT * FROM operations_log WHERE action = 'MOVE_TO_TRASH' ORDER BY timestamp DESC`)
  })

  ipcMain.handle('undo-specific', async (event, logId) => {
    const db = await getDB()
    const log = await db.get(`SELECT * FROM operations_log WHERE id = ?`, [logId])
    if (!log) return false
    
    try {
      const fs = require('fs')
      const path = require('path')
      if (fs.existsSync(log.trash_path)) {
        const targetDir = path.dirname(log.original_path)
        if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true })
        await fs.promises.rename(log.trash_path, log.original_path)
        await db.run(`UPDATE files SET state = 'active' WHERE path = ?`, [log.original_path])
        await db.run(`DELETE FROM operations_log WHERE id = ?`, [log.id])
        return { success: true }
      }
    } catch(err) {}
    return { success: false }
  })

  ipcMain.handle('start-organize', async (event, { sources, destination, structureMode }) => {
    const emitLog = (message) => {
      console.log(message)
      if (!event.sender.isDestroyed()) {
        event.sender.send('organize-log', { message })
      }
    }

    const emitProgress = (progress) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('organize-progress', progress)
      }
    }

    try {
      const { organizeMedia } = await import('./organizerEngine.js')
      const result = await organizeMedia(sources, destination, emitLog, emitProgress, structureMode)
      if (!event.sender.isDestroyed()) {
        event.sender.send('organize-complete', result)
      }
      return result
    } catch (err) {
      emitLog(`[ERROR] Organize failed: ${err.message}`)
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('empty-trash', async () => {
    const db = await getDB()
    const fs = require('fs')
    const logs = await db.all(`SELECT * FROM operations_log WHERE action = 'MOVE_TO_TRASH'`)
    for (const log of logs) {
      if (log.trash_path && fs.existsSync(log.trash_path)) {
         try { fs.unlinkSync(log.trash_path) } catch(e) {}
      }
    }
    await db.run(`DELETE FROM operations_log WHERE action = 'MOVE_TO_TRASH'`)
    return { success: true }
  })

  ipcMain.handle('delete-trash-items', async (event, logIds) => {
    const db = await getDB()
    const fs = require('fs')
    for (const id of logIds) {
      const log = await db.get(`SELECT * FROM operations_log WHERE id = ?`, [id])
      if (log) {
         if (log.trash_path && fs.existsSync(log.trash_path)) {
            try { fs.unlinkSync(log.trash_path) } catch(e) {}
         }
         await db.run(`DELETE FROM operations_log WHERE id = ?`, [id])
      }
    }
    return { success: true }
  })

  ipcMain.handle('export-report', async (event, format) => {
    try {
      const db = await getDB()
      const fs = require('fs')
      const path = require('path')
      
      const { filePath } = await dialog.showSaveDialog({
         title: 'Save Report',
         filters: [{ name: format.toUpperCase(), extensions: [format] }]
      })
      if (!filePath) return { success: false, error: 'Cancelled' }

      const allGroups = await db.all(`
         SELECT fg.group_id, fg.file_id, f.path, f.size, d.match_mode 
         FROM file_groups fg 
         JOIN files f ON fg.file_id = f.id 
         JOIN duplicate_groups d ON fg.group_id = d.id
      `)

      if (format === 'json') {
         await fs.promises.writeFile(filePath, JSON.stringify(allGroups, null, 2))
      } else if (format === 'csv' || format === 'xlsx') {
         const XLSX = require('xlsx')
         const ws = XLSX.utils.json_to_sheet(allGroups)
         const wb = XLSX.utils.book_new()
         XLSX.utils.book_append_sheet(wb, ws, "Duplicates")
         XLSX.writeFile(wb, filePath)
      }
      return { success: true, path: filePath }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })
}
