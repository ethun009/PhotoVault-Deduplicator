import PQueueModule from 'p-queue'
const PQueue = PQueueModule.default || PQueueModule
import { Worker } from 'worker_threads'
import path from 'path'
import os from 'os'

const numCores = os.cpus().length
// Simple heuristic for worker counts based on CPU cores
const hashingWorkersCount = Math.max(1, Math.floor(numCores / 4))

export const hashQueue = new PQueue({ concurrency: hashingWorkersCount })

function runWorker(workerFile, data) {
  return new Promise((resolve, reject) => {
    const worker_path = path.join(__dirname, '../workers', workerFile)
    const worker = new Worker(worker_path, { workerData: data })
    worker.on('message', resolve)
    worker.on('error', reject)
    worker.on('exit', (code) => {
      if (code !== 0) reject(new Error(`Worker stopped with exit code ${code}`))
    })
  })
}

// Queue API
export function enqueueHashJob(filePath) {
  return hashQueue.add(() => runWorker('hashWorker.js', { filePath }))
}
