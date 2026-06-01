import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { getDB } from './db.js'

export async function countFiles(dirPath) {
  let count = 0;
  async function scan(currentDir) {
    const entries = await fs.promises.readdir(currentDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
         await scan(fullPath);
      } else if (entry.isFile()) {
         const ext = path.extname(entry.name).toLowerCase();
         if (['.jpg', '.jpeg', '.png', '.webp', '.heic', '.mp4', '.mov', '.mkv', '.avi', '.json'].includes(ext)) {
            count++;
         }
      }
    }
  }
  await scan(dirPath);
  return count;
}

export async function recursiveScan(dirPath, folderId, onProgress) {
  const db = await getDB()
  
  async function scan(currentDir) {
    const entries = await fs.promises.readdir(currentDir, { withFileTypes: true })
    
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name)
      
      // Skip hidden files/macOS specific
      if (entry.name.startsWith('.')) continue

      if (entry.isDirectory()) {
        await scan(fullPath)
      } else if (entry.isFile()) {
        const stats = await fs.promises.stat(fullPath)
        
        // Skip very small files (e.g., empty or irrelevant metadata) unless requested
        if (stats.size === 0) continue

        const ext = path.extname(fullPath).toLowerCase()
        const isImage = ['.jpg', '.jpeg', '.png', '.webp', '.heic'].includes(ext)
        const isVideo = ['.mp4', '.mov', '.mkv', '.avi'].includes(ext)
        const isSidecar = ext === '.json'

        if (isSidecar) {
           try {
              const content = await fs.promises.readFile(fullPath, 'utf8')
              // Find the file this sidecar belongs to by stripping the extension heuristics of Google Takeout
              const baseMediaName = path.basename(fullPath).replace('.json', '').replace(/\.[^.]+$/, '')
              // Try to find the file ID in the database
              const linkedFile = await db.get(`SELECT id FROM files WHERE path LIKE '%${baseMediaName}%' LIMIT 1`)
              
              if (linkedFile) {
                 await db.run(
                   `INSERT OR REPLACE INTO sidecars (file_id, metadata) VALUES (?, ?)`,
                   [linkedFile.id, content]
                 )
              }
           } catch(err) {
              console.error('Failed to parse sidecar', fullPath, err)
           }
        }

        if (isImage || isVideo) {
          // Generate quick fingerprint (size_lastModified_pathHash)
          const pathHash = crypto.createHash('md5').update(fullPath).digest('hex')
          const quickFingerprint = `${stats.size}_${stats.mtimeMs}_${pathHash}`

          // Insert or Ignore into DB
          try {
            await db.run(
              `INSERT OR IGNORE INTO files (path, size, folder_id, state) VALUES (?, ?, ?, ?)`,
              [fullPath, stats.size, folderId, 'active']
            )

            const fileRec = await db.get(`SELECT id FROM files WHERE path = ?`, [fullPath])
            
            if (fileRec) {
              await db.run(
                `INSERT OR REPLACE INTO file_index (file_id, path_hash, last_modified, file_size, quick_fingerprint)
                 VALUES (?, ?, ?, ?, ?)`,
                [fileRec.id, pathHash, stats.mtimeMs, stats.size, quickFingerprint]
              )
              
              if (onProgress) onProgress({ filePath: fullPath, type: isImage ? 'image' : (isVideo ? 'video' : 'sidecar'), size: stats.size, id: fileRec.id })
            }
          } catch(e) {
            console.error('Scan err on ', fullPath, e)
          }
        }
      }
    }
  }

  await scan(dirPath)
}
