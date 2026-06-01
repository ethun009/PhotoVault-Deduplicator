import { workerData, parentPort } from 'worker_threads'
import crypto from 'crypto'
import fs from 'fs'

function computeSHA256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)
    
    stream.on('error', err => reject(err))
    stream.on('data', chunk => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

async function run() {
  try {
    const { filePath } = workerData
    const sha256 = await computeSHA256(filePath)
    parentPort.postMessage({ success: true, sha256, filePath })
  } catch (error) {
    parentPort.postMessage({ success: false, error: error.message })
  }
}

run()
