/**
 * ==============================================================================
 * SMP LaTeX Quick Viewer — MV3 Offscreen Engine (Rust/WASM + Adaptive AI + OPFS)
 * ==============================================================================
 * - Tier A: Rust/WASM `smp_math_engine_bg.wasm` (< 0.5 ms, 100% offline & idempotent)
 * - Tier B1: Chrome Built-in AI (Gemini Nano / LanguageModel API, 0 MB download)
 * - Tier B2: ONNX WebGPU Micro-Model cached in OPFS (opt-in download in Settings)
 * ==============================================================================
 */

import initWasm, { normalizeMathText } from './wasm/smp_math_engine.js';

let wasmReadyPromise = null;
const lruCache = new Map();
const MAX_CACHE = 200;

const OPFS_MODEL_FILE = 'smp-math-tagger-int8.onnx';
const DEFAULT_ONNX_MODEL_URL = 'https://smp-math.com/tools/latex-quick-viewer/models/smp-math-tagger-int8.onnx';

async function ensureWasm() {
    if (!wasmReadyPromise) {
        wasmReadyPromise = initWasm(chrome.runtime.getURL('wasm/smp_math_engine_bg.wasm'));
    }
    await wasmReadyPromise;
}

function cacheGet(key) {
    if (!lruCache.has(key)) return null;
    const val = lruCache.get(key);
    lruCache.delete(key);
    lruCache.set(key, val);
    return val;
}

function cacheSet(key, val) {
    if (lruCache.size >= MAX_CACHE) {
        const oldest = lruCache.keys().next().value;
        lruCache.delete(oldest);
    }
    lruCache.set(key, val);
}

async function checkBuiltinAIAvailable() {
    try {
        if (typeof self.LanguageModel !== 'undefined' && typeof self.LanguageModel.availability === 'function') {
            const avail = await self.LanguageModel.availability();
            return avail === 'available' || avail === 'readily';
        }
        if (self.ai && self.ai.languageModel && typeof self.ai.languageModel.capabilities === 'function') {
            const cap = await self.ai.languageModel.capabilities();
            return cap && cap.available === 'readily';
        }
    } catch (_) {}
    return false;
}

function verifyTokenPreservation(rawText, candidateLatex) {
    // Guardrail: ensure the LLM did not hallucinate or drop numbers from the original comment
    const rawNums = (rawText.match(/\d+/g) || []).sort().join(',');
    const candNums = (candidateLatex.match(/\d+/g) || []).sort().join(',');
    if (rawNums !== candNums) return false;
    // Reject wildly truncated or expanded outputs
    if (candidateLatex.length < rawText.length * 0.5 || candidateLatex.length > rawText.length * 3.5 + 80) {
        return false;
    }
    return true;
}

async function refineWithBuiltinAI(rawText, wasmDraft) {
    try {
        let session = null;
        if (typeof self.LanguageModel !== 'undefined' && typeof self.LanguageModel.create === 'function') {
            session = await self.LanguageModel.create({
                systemPrompt:
                    'You are a Vietnamese Olympiad math LaTeX normalizer. Fix ONLY ambiguous math vs Vietnamese boundaries in the draft. Preserve all Vietnamese words and all numbers/variables verbatim. Return ONLY the corrected text with $...$ math delimiters.'
            });
        } else if (self.ai && self.ai.languageModel && typeof self.ai.languageModel.create === 'function') {
            session = await self.ai.languageModel.create({
                systemPrompt:
                    'You are a Vietnamese Olympiad math LaTeX normalizer. Fix ONLY ambiguous math vs Vietnamese boundaries in the draft. Preserve all Vietnamese words and all numbers/variables verbatim. Return ONLY the corrected text with $...$ math delimiters.'
            });
        }
        if (!session) return null;
        const prompt = `Original:\n${rawText}\n\nDraft:\n${wasmDraft}\n\nCorrected:`;
        const reply = await session.prompt(prompt);
        if (session.destroy) session.destroy();
        if (typeof reply === 'string' && reply.trim().length > 0) {
            const candidate = reply.trim();
            if (!verifyTokenPreservation(rawText, candidate)) return null;
            // Guardrail: pass through Rust/WASM again to guarantee 100% KaTeX syntax & idempotency
            const verified = normalizeMathText(candidate);
            return verified && verified.cleanLatex ? verified : null;
        }
    } catch (_) {}
    return null;
}

async function getOpfsStatus() {
    const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;
    let cached = false;
    let sizeBytes = 0;
    try {
        const root = await navigator.storage.getDirectory();
        const fh = await root.getFileHandle(OPFS_MODEL_FILE);
        const file = await fh.getFile();
        cached = file.size > 0;
        sizeBytes = file.size;
    } catch (_) {}
    const builtinAI = await checkBuiltinAIAvailable();
    return { hasWebGPU, builtinAI, opfsCached: cached, opfsSizeBytes: sizeBytes };
}

async function downloadOpfsModel(modelUrl) {
    const url = modelUrl || DEFAULT_ONNX_MODEL_URL;
    const resp = await fetch(url);
    if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}: Model ONNX chưa được upload lên ${url}`);
    }
    const buf = await resp.arrayBuffer();
    const root = await navigator.storage.getDirectory();
    const fh = await root.getFileHandle(OPFS_MODEL_FILE, { create: true });
    const writable = await fh.createWritable();
    await writable.write(buf);
    await writable.close();
    return { ok: true, sizeBytes: buf.byteLength };
}

async function clearOpfsModel() {
    try {
        const root = await navigator.storage.getDirectory();
        await root.removeEntry(OPFS_MODEL_FILE);
    } catch (_) {}
    return { ok: true };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.target !== 'offscreen') return false;

    if (msg.action === 'SMP_NORMALIZE_WASM') {
        (async () => {
            try {
                const raw = typeof msg.text === 'string' ? msg.text : '';
                const aiTier = msg.aiTier || 'wasm';
                const cacheKey = `${aiTier}::${raw}`;
                const hit = cacheGet(cacheKey);
                if (hit) {
                    sendResponse({ ok: true, result: hit, engine: 'wasm-cache', latencyMs: 0 });
                    return;
                }

                await ensureWasm();
                const t0 = performance.now();
                let result = normalizeMathText(raw);
                let usedEngine = 'rust-wasm';

                // Adaptive Tier B1: trigger Chrome Built-in AI only on low-confidence ambiguous spans
                if ((aiTier === 'auto' || aiTier === 'builtin') && result && result.minConfidence < 0.85) {
                    const refined = await refineWithBuiltinAI(raw, result.cleanLatex);
                    if (refined) {
                        result = refined;
                        usedEngine = 'rust-wasm+builtin-ai';
                    }
                }

                const latencyMs = +(performance.now() - t0).toFixed(2);
                cacheSet(cacheKey, result);
                sendResponse({ ok: true, result, engine: usedEngine, latencyMs });
            } catch (err) {
                sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
            }
        })();
        return true;
    }

    if (msg.action === 'SMP_AI_STATUS') {
        getOpfsStatus()
            .then(status => sendResponse({ ok: true, status }))
            .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    if (msg.action === 'SMP_OPFS_DOWNLOAD') {
        downloadOpfsModel(msg.url)
            .then(res => sendResponse(res))
            .catch(err => sendResponse({ ok: false, error: String(err && err.message ? err.message : err) }));
        return true;
    }

    if (msg.action === 'SMP_OPFS_CLEAR') {
        clearOpfsModel()
            .then(res => sendResponse(res))
            .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    return false;
});
