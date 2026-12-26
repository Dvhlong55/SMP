#!/usr/bin/env node
/**
 * ==============================================================================
 * SMP LaTeX Quick Viewer — Automated Regression & Quality Benchmark Harness
 * ==============================================================================
 * Đo 5 chỉ số cốt lõi trên Golden Corpus:
 *  1. KaTeX Parse Success Rate (%)  — kiểm tra từng công thức qua katex.__parse()
 *  2. Idempotency Rate (%)          — normalize(normalize(x)) === normalize(x)
 *  3. Zero Double-Backslash Rate    — phát hiện lỗi \\sqrt, \\frac, \\tau, ...
 *  4. Pattern & Boundary Match (%)  — kiểm tra must_contain & must_not_contain
 *  5. Latency P50 / P95 (ms)        — thời gian thực thi mỗi bình luận
 *
 * Chạy: node tools/latex-quick-viewer/ml-pipeline/eval_benchmark.mjs
 * ==============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const CORPUS_PATH = path.join(__dirname, 'corpus', 'golden_corpus.jsonl');
const NORMALIZER_PATH = path.join(ROOT_DIR, 'extension', 'normalizer.js');
const KATEX_PATH = path.join(ROOT_DIR, 'extension', 'katex', 'katex.min.js');

const args = process.argv.slice(2);
const USE_WASM = args.includes('--engine=wasm');
const WASM_PKG_PATH = path.join(ROOT_DIR, 'engine-rs', 'pkg-node', 'smp_math_engine.js');

const Engine = USE_WASM ? require(WASM_PKG_PATH) : require(NORMALIZER_PATH);
const ENGINE_LABEL = USE_WASM ? 'smp-math-engine (Rust/WASM v2.0)' : 'normalizer.js (v1.x JS baseline)';
const katex = require(KATEX_PATH);

// Extract all math expressions ($...$, $$...$$, \[...\]) from normalized LaTeX
function extractMathBlocks(latexText) {
    const blocks = [];
    const regex = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^\$]+?)\$/g;
    let m;
    while ((m = regex.exec(latexText)) !== null) {
        const displayMode = Boolean(m[1] || m[2]);
        const expr = (m[1] || m[2] || m[3] || '').trim();
        if (expr) blocks.push({ expr, displayMode });
    }
    return blocks;
}

function validateKatex(latexText) {
    const blocks = extractMathBlocks(latexText);
    const errors = [];
    for (const b of blocks) {
        try {
            katex.renderToString(b.expr, {
                displayMode: b.displayMode,
                throwOnError: true,
                strict: false
            });
        } catch (err) {
            errors.push({ expr: b.expr, message: err.message });
        }
    }
    return { totalBlocks: blocks.length, errors };
}

function hasDoubleBackslashBug(latexText) {
    // Ignore valid LaTeX line break `\\` followed by space/newline/end/bracket
    const m = latexText.match(/\\\\(sqrt|frac|tau|phi|varphi|pi|alpha|beta|gamma|delta|le|ge|neq|equiv|pmod|Rightarrow|Leftrightarrow|triangle|widehat|sum|int|lim|infty|sin|cos|tan|ln|log|gcd|max|min|mathbb|text|left|right)\b/);
    return m ? m[0] : null;
}

function percentile(sorted, p) {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
    return sorted[idx];
}

function runBenchmark() {
    const rawLines = fs.readFileSync(CORPUS_PATH, 'utf8')
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);
    const cases = rawLines.map(l => JSON.parse(l));

    // Warmup JIT
    for (let i = 0; i < 5; i++) {
        Engine.normalizeMathText(cases[i % cases.length].raw);
    }

    const latencies = [];
    const domainStats = {};
    const failures = [];

    let katexPassCases = 0;
    let totalMathBlocks = 0;
    let totalKatexErrors = 0;
    let idempotentCases = 0;
    let zeroDoubleSlashCases = 0;
    let patternPassCases = 0;

    for (const tc of cases) {
        if (!domainStats[tc.domain]) {
            domainStats[tc.domain] = { total: 0, katexOk: 0, idemOk: 0, patOk: 0 };
        }
        domainStats[tc.domain].total++;

        const t0 = performance.now();
        const res1 = Engine.normalizeMathText(tc.raw);
        const dt = performance.now() - t0;
        latencies.push(dt);

        const out1 = res1.cleanLatex;
        const res2 = Engine.normalizeMathText(out1);
        const out2 = res2.cleanLatex;

        // 1. KaTeX parse check
        const kv = validateKatex(out1);
        totalMathBlocks += kv.totalBlocks;
        totalKatexErrors += kv.errors.length;
        const katexOk = kv.errors.length === 0;
        if (katexOk) {
            katexPassCases++;
            domainStats[tc.domain].katexOk++;
        }

        // 2. Idempotency check
        const idemOk = out1 === out2;
        if (idemOk) {
            idempotentCases++;
            domainStats[tc.domain].idemOk++;
        }

        // 3. Double backslash check
        const dblBug = hasDoubleBackslashBug(out1);
        if (!dblBug) zeroDoubleSlashCases++;

        // 4. Pattern check
        const missing = (tc.must_contain || []).filter(pat => !out1.includes(pat));
        const forbidden = (tc.must_not_contain || []).filter(pat => out1.includes(pat));
        const patOk = missing.length === 0 && forbidden.length === 0;
        if (patOk) {
            patternPassCases++;
            domainStats[tc.domain].patOk++;
        }

        if (!katexOk || !idemOk || dblBug || !patOk) {
            failures.push({
                id: tc.id,
                domain: tc.domain,
                katexErrors: kv.errors,
                idempotent: idemOk,
                doubleBackslash: dblBug,
                missing,
                forbidden,
                out1: out1.slice(0, 180)
            });
        }
    }

    latencies.sort((a, b) => a - b);
    const n = cases.length;
    const pct = (x, tot) => tot ? ((x / tot) * 100).toFixed(1) + '%' : '0.0%';

    console.log('====================================================================');
    console.log(`  SMP LaTeX Quick Viewer — Benchmark Report (${ENGINE_LABEL})`);
    console.log('====================================================================');
    console.log(`Total Golden Cases      : ${n}`);
    console.log(`Total Math Blocks Found : ${totalMathBlocks}`);
    console.log('--------------------------------------------------------------------');
    console.log(`1. KaTeX Parse Success  : ${katexPassCases}/${n} cases (${pct(katexPassCases, n)}) | ${totalKatexErrors} block errors`);
    console.log(`2. Idempotency F(F(x))  : ${idempotentCases}/${n} cases (${pct(idempotentCases, n)})`);
    console.log(`3. Zero Double-Slash    : ${zeroDoubleSlashCases}/${n} cases (${pct(zeroDoubleSlashCases, n)})`);
    console.log(`4. Pattern/Boundary OK  : ${patternPassCases}/${n} cases (${pct(patternPassCases, n)})`);
    console.log(`5. Latency              : P50 = ${percentile(latencies, 50).toFixed(2)} ms | P95 = ${percentile(latencies, 95).toFixed(2)} ms | Max = ${latencies[latencies.length - 1].toFixed(2)} ms`);
    console.log('--------------------------------------------------------------------');
    console.log('Per-Domain Breakdown:');
    for (const [dom, st] of Object.entries(domainStats)) {
        console.log(`  - ${dom.padEnd(15)} | KaTeX: ${pct(st.katexOk, st.total).padStart(6)} | Idem: ${pct(st.idemOk, st.total).padStart(6)} | Pattern: ${pct(st.patOk, st.total).padStart(6)} (${st.total} cases)`);
    }
    console.log('--------------------------------------------------------------------');
    console.log(`Cases with >=1 issue: ${failures.length}/${n}`);
    for (const f of failures.slice(0, 15)) {
        const reasons = [];
        if (f.katexErrors.length) reasons.push(`KaTeX(${f.katexErrors.length}: ${f.katexErrors[0].expr} -> ${f.katexErrors[0].message.slice(0, 50)})`);
        if (!f.idempotent) reasons.push('NOT_IDEMPOTENT');
        if (f.doubleBackslash) reasons.push(`DOUBLE_SLASH(${f.doubleBackslash})`);
        if (f.missing.length) reasons.push(`MISSING[${f.missing.join(', ')}]`);
        if (f.forbidden.length) reasons.push(`FORBIDDEN[${f.forbidden.join(', ')}]`);
        console.log(`  [${f.id}] ${reasons.join(' | ')}`);
    }
    console.log('====================================================================');

    // Write JSON report for tracking improvements across phases
    const reportFile = USE_WASM ? 'wasm_report.json' : 'baseline_report.json';
    const reportPath = path.join(__dirname, reportFile);
    fs.writeFileSync(reportPath, JSON.stringify({
        timestamp: new Date().toISOString(),
        engine: ENGINE_LABEL,
        summary: {
            totalCases: n,
            totalMathBlocks,
            katexParseRate: +(katexPassCases / n * 100).toFixed(2),
            katexBlockErrors: totalKatexErrors,
            idempotencyRate: +(idempotentCases / n * 100).toFixed(2),
            zeroDoubleBackslashRate: +(zeroDoubleSlashCases / n * 100).toFixed(2),
            patternMatchRate: +(patternPassCases / n * 100).toFixed(2),
            latencyP50Ms: +percentile(latencies, 50).toFixed(3),
            latencyP95Ms: +percentile(latencies, 95).toFixed(3)
        },
        domainStats,
        failures
    }, null, 2), 'utf8');
    console.log(`Saved JSON report -> ${reportPath}`);
}

runBenchmark();
