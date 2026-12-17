"use client"

// Free transcripts: Whisper runs in this browser tab (Transformers.js, on the GPU through WebGPU when the
// browser has it, otherwise on the CPU). Nothing is sent to a server; the model (~150–250 MB) downloads
// from Hugging Face once and the browser caches it. The library loads from jsDelivr inside a worker, so
// it isn't part of the site's bundle.
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js"

export type Model = "onnx-community/whisper-base" | "onnx-community/whisper-small"
export const MODELS: { id: Model; label: string }[] = [
  { id: "onnx-community/whisper-small", label: "Better (Whisper small)" },
  { id: "onnx-community/whisper-base", label: "Faster (Whisper base)" },
]

export type Progress = { stage: "download" | "decode" | "model" | "transcribe"; pct: number; text?: string }

// The worker gets the audio a slice at a time (10 minutes), so the page can show progress and the
// partial transcript as it goes. Each slice is chunked into 30 s windows with 5 s overlap by the pipeline.
const WORKER = `
let asr, loaded
self.onmessage = async ({ data }) => {
  try {
    if (data.type === "load") {
      const { pipeline } = await import(${JSON.stringify(LIB)})
      const webgpu = !!(self.navigator && self.navigator.gpu && (await self.navigator.gpu.requestAdapter().catch(() => null)))
      asr = await pipeline("automatic-speech-recognition", data.model, {
        device: webgpu ? "webgpu" : "wasm",
        dtype: webgpu ? { encoder_model: "fp32", decoder_model_merged: "q4" } : "q8",
        progress_callback: (p) => { if (p.status === "progress" && p.total) self.postMessage({ type: "model", pct: (p.loaded / p.total) * 100, file: p.file }) },
      })
      self.postMessage({ type: "ready", webgpu })
    } else if (data.type === "slice") {
      const out = await asr(data.audio, { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true, ...(data.language ? { language: data.language } : {}) })
      self.postMessage({ type: "slice", chunks: (out.chunks || []).map((c) => ({ t: (c.timestamp && c.timestamp[0]) || 0, text: c.text })), text: out.text })
    }
  } catch (e) {
    self.postMessage({ type: "error", message: String((e && e.message) || e) })
  }
}
`

const SLICE_S = 600
const RATE = 16000

const stamp = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60).toString().padStart(2, "0")
  return h ? `${h}:${m.toString().padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

// Groups Whisper's short pieces into paragraphs of about a minute, each starting with its time: "[12:30] …"
function paragraphs(chunks: { t: number; text: string }[]) {
  const out: string[] = []
  let start = -Infinity
  let cur: string[] = []
  for (const c of chunks) {
    if (c.t - start >= 60 && cur.length) {
      out.push(`[${stamp(start)}] ${cur.join(" ").replace(/\s+/g, " ").trim()}`)
      cur = []
    }
    if (!cur.length) start = c.t
    cur.push(c.text.trim())
  }
  if (cur.length) out.push(`[${stamp(start)}] ${cur.join(" ").replace(/\s+/g, " ").trim()}`)
  return out.join("\n\n")
}

async function download(url: string, onProgress: (p: Progress) => void) {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`Couldn't fetch the audio (${res.status})`)
  const total = Number(res.headers.get("content-length")) || 0
  const reader = res.body.getReader()
  const parts: Uint8Array[] = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    got += value.length
    if (total) onProgress({ stage: "download", pct: (got / total) * 100 })
  }
  return new Blob(parts as BlobPart[]).arrayBuffer()
}

// Mono, 16 kHz: what Whisper expects
async function decode(buf: ArrayBuffer) {
  const ctx = new AudioContext({ sampleRate: RATE })
  try {
    const audio = await ctx.decodeAudioData(buf)
    if (audio.numberOfChannels === 1) return audio.getChannelData(0)
    const a = audio.getChannelData(0)
    const b = audio.getChannelData(1)
    const mono = new Float32Array(a.length)
    for (let i = 0; i < a.length; i++) mono[i] = (a[i] + b[i]) / 2
    return mono
  } finally {
    ctx.close()
  }
}

export function transcribe(url: string, model: Model, onProgress: (p: Progress) => void, signal: AbortSignal) {
  return new Promise<string>(async (resolve, reject) => {
    const worker = new Worker(URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" })), { type: "module" })
    const fail = (e: unknown) => {
      worker.terminate()
      reject(e instanceof Error ? e : new Error(String(e)))
    }
    signal.addEventListener("abort", () => fail(new Error("Stopped")))
    const ask = <T,>(msg: unknown, transfer: Transferable[] = []) =>
      new Promise<T>((ok, no) => {
        worker.onmessage = ({ data }) => {
          if (data.type === "model") onProgress({ stage: "model", pct: data.pct })
          else if (data.type === "error") no(new Error(data.message))
          else ok(data as T)
        }
        worker.postMessage(msg, transfer)
      })

    try {
      const buf = await download(url, onProgress)
      onProgress({ stage: "decode", pct: 0 })
      const audio = await decode(buf)
      if (signal.aborted) return
      onProgress({ stage: "model", pct: 0 })
      await ask({ type: "load", model })
      const chunks: { t: number; text: string }[] = []
      const slices = Math.ceil(audio.length / (SLICE_S * RATE)) || 1
      for (let i = 0; i < slices; i++) {
        if (signal.aborted) return
        onProgress({ stage: "transcribe", pct: (i / slices) * 100, text: paragraphs(chunks) })
        const part = audio.slice(i * SLICE_S * RATE, (i + 1) * SLICE_S * RATE)
        const out = await ask<{ chunks: { t: number; text: string }[] }>({ type: "slice", audio: part }, [part.buffer])
        for (const c of out.chunks) chunks.push({ t: c.t + i * SLICE_S, text: c.text })
      }
      worker.terminate()
      resolve(paragraphs(chunks))
    } catch (e) {
      fail(e)
    }
  })
}
