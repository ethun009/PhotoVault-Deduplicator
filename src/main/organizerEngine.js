import { exiftool } from 'exiftool-vendored'
import fs from 'fs'
import path from 'path'

// Full month names
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// Categorize by extension
function getMediaType(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.tif', '.heic', '.heif', '.raw', '.cr2', '.nef', '.arw', '.dng']
  const videoExts = ['.mp4', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.m4v', '.3gp', '.webm', '.mts', '.m2ts']
  const audioExts = ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma', '.opus', '.aiff']

  if (imageExts.includes(ext)) return 'Images'
  if (videoExts.includes(ext)) return 'Videos'
  if (audioExts.includes(ext)) return 'Audio'
  return null // Skip unsupported
}

// Recursively count all eligible files
export async function countMediaFiles(folderPath) {
  let count = 0
  try {
    const items = await fs.promises.readdir(folderPath, { withFileTypes: true })
    for (const item of items) {
      const full = path.join(folderPath, item.name)
      if (item.isDirectory()) {
        count += await countMediaFiles(full)
      } else if (item.isFile() && getMediaType(full)) {
        count++
      }
    }
  } catch (_) {}
  return count
}

// Parse EXIF date into a Date object, handling ExifDateTime objects
function parseExifDate(rawDate) {
  if (!rawDate) return null
  
  // ExifTool-vendored usually returns ExifDateTime objects
  if (typeof rawDate === 'object' && rawDate.year && rawDate.month && rawDate.day) {
    return new Date(rawDate.year, rawDate.month - 1, rawDate.day)
  }

  const str = String(rawDate)
  // Format: "YYYY:MM:DD" or "YYYY-MM-DD"
  const match = str.match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})/)
  if (!match) return null
  const [, year, month, day] = match
  const yyyy = parseInt(year, 10)
  const mm = parseInt(month, 10) - 1
  const dd = parseInt(day, 10)
  if (yyyy < 1900 || yyyy > 2100 || mm < 0 || mm > 11 || dd < 1 || dd > 31) return null
  return new Date(yyyy, mm, dd)
}

// Attempt to parse standard Android/WhatsApp filename dates
function parseFilenameDate(filename) {
  // Pattern 1: YYYYMMDD (raw) - e.g. IMG_20250114_...
  const p1 = filename.match(/(?:^|[-_])((?:19|20)\d{2})(\d{2})(\d{2})(?:[-_]|$)/)
  if (p1) {
    const y = parseInt(p1[1], 10), m = parseInt(p1[2], 10) - 1, d = parseInt(p1[3], 10)
    if (y >= 1900 && y <= 2100 && m >= 0 && m <= 11 && d >= 1 && d <= 31) return new Date(y, m, d)
  }

  // Pattern 2: YYYY-MM-DD or YYYY.MM.DD (with separators) - e.g. Screenshot_2024-12-02...
  const p2 = filename.match(/(?:^|[-_.\s])((?:19|20)\d{2})[-.\s](\d{2})[-.\s](\d{2})(?:[-_.\s]|$)/)
  if (p2) {
    const y = parseInt(p2[1], 10), m = parseInt(p2[2], 10) - 1, d = parseInt(p2[3], 10)
    if (y >= 1900 && y <= 2100 && m >= 0 && m <= 11 && d >= 1 && d <= 31) return new Date(y, m, d)
  }
  
  return null
}

// Build destination path from metadata
async function resolveDestPath(filePath, destRoot, emitLog, structureMode) {
  const type = getMediaType(filePath)

  try {
    const tags = await exiftool.read(filePath)

    // Try multiple date fields in priority order
    const rawDate =
      tags.DateTimeOriginal ||
      tags.CreateDate ||
      tags.MediaCreateDate ||
      tags.TrackCreateDate ||
      null

    let date = parseExifDate(rawDate)
    
    // Fallback 1: Search the filename string (common for WhatsApp/Screenshots)
    if (!date) {
       date = parseFilenameDate(path.basename(filePath))
    }

    // Fallback 2: Use OS File Creation Date (last resort creation timestamp)
    if (!date && tags.FileCreateDate) {
       date = parseExifDate(tags.FileCreateDate)
    }

    if (date) {
      const year = String(date.getFullYear())
      const month = MONTH_NAMES[date.getMonth()]
      const day = String(date.getDate()).padStart(2, '0')
      
      if (structureMode === 'year') {
         return path.join(destRoot, year, type)
      } else if (structureMode === 'year-month') {
         return path.join(destRoot, year, month, type)
      } else {
         // Default is year-month-date
         return path.join(destRoot, year, month, day, type)
      }
    }
  } catch (err) {
    if (emitLog) emitLog(`[WARN] Exiftool failed for ${path.basename(filePath)}: ${err.message}`)
  }

  // Fallback 3: Native Node.js file system creation date (birthtime)
  try {
    const stats = await fs.promises.stat(filePath)
    if (stats.birthtime && stats.birthtime.getTime() > 0) {
       const year = String(stats.birthtime.getFullYear())
       const month = MONTH_NAMES[stats.birthtime.getMonth()]
       const day = String(stats.birthtime.getDate()).padStart(2, '0')
       
       if (structureMode === 'year') {
          return path.join(destRoot, year, type)
       } else if (structureMode === 'year-month') {
          return path.join(destRoot, year, month, type)
       } else {
          return path.join(destRoot, year, month, day, type)
       }
    }
  } catch (e) {}

  // Final Fallback: no usable metadata
  return path.join(destRoot, 'Unknown Date', type)
}

// Secure move: copy → verify → delete original
async function secureMove(srcPath, destDir, emit) {
  const filename = path.basename(srcPath)
  await fs.promises.mkdir(destDir, { recursive: true })

  let destPath = path.join(destDir, filename)

  // Handle name collisions by appending _1, _2, etc.
  if (fs.existsSync(destPath)) {
    const ext = path.extname(filename)
    const base = path.basename(filename, ext)
    let counter = 1
    while (fs.existsSync(destPath)) {
      destPath = path.join(destDir, `${base}_${counter}${ext}`)
      counter++
    }
  }

  // Copy file
  await fs.promises.copyFile(srcPath, destPath)

  // Verify the copy landed with the same byte size
  const srcStats = await fs.promises.stat(srcPath)
  const destStats = await fs.promises.stat(destPath)

  if (srcStats.size !== destStats.size) {
    // Copy failed integrity check — remove bad copy and throw
    await fs.promises.unlink(destPath).catch(() => {})
    throw new Error(`Integrity mismatch: ${filename}`)
  }

  // Delete original only after verified copy
  await fs.promises.unlink(srcPath)

  return destPath
}

// Main organizer function
export async function organizeMedia(sources, destination, emitLog, emitProgress, structureMode = 'year-month-date') {
  // Step 1: Count all files
  emitLog('[ORGANIZE] Counting media files...')
  let totalFiles = 0
  for (const src of sources) {
    totalFiles += await countMediaFiles(src)
  }
  emitLog(`[ORGANIZE] Found ${totalFiles} media files to organize.`)
  emitProgress({ totalFiles, filesProcessed: 0 })

  let filesProcessed = 0
  let skipped = 0
  let errors = 0

  // Step 2: Walk each source recursively
  async function walkAndOrganize(folderPath) {
    let items
    try {
      items = await fs.promises.readdir(folderPath, { withFileTypes: true })
    } catch (err) {
      emitLog(`[WARN] Cannot read: ${folderPath} — ${err.message}`)
      return
    }

    for (const item of items) {
      const full = path.join(folderPath, item.name)

      if (item.isDirectory()) {
        await walkAndOrganize(full)
        continue
      }

      if (!item.isFile()) continue
      const type = getMediaType(full)
      if (!type) continue // Skip unsupported files

      emitProgress({ currentPath: full })

      try {
        const destDir = await resolveDestPath(full, destination, emitLog, structureMode)
        await secureMove(full, destDir, emitLog)
        filesProcessed++

        if (filesProcessed % 25 === 0 || filesProcessed === totalFiles) {
          emitLog(`[MOVE] ${filesProcessed}/${totalFiles} — ${item.name} → ${path.relative(destination, destDir)}`)
          emitProgress({ totalFiles, filesProcessed, currentPath: full })
        } else {
          emitProgress({ totalFiles, filesProcessed, currentPath: full })
        }
      } catch (err) {
        errors++
        emitLog(`[ERROR] ${item.name} — ${err.message}`)
      }
    }
  }

  for (const src of sources) {
    emitLog(`[ORGANIZE] Processing: ${src}`)
    await walkAndOrganize(src)
  }

  emitLog(`[ORGANIZE] ✅ Complete! Moved: ${filesProcessed}, Errors: ${errors}`)
  return { success: true, filesProcessed, errors }
}
