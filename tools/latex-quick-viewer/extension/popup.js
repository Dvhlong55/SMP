/**
 * SMP LaTeX Quick Viewer — Extension Popup Controller (Rust/WASM + Adaptive AI)
 */

document.addEventListener('DOMContentLoaded', () => {
    const inputText = document.getElementById('input-text');
    const previewBox = document.getElementById('preview-box');
    const statInfo = document.getElementById('stat-info');
    const btnTranslate = document.getElementById('btn-translate');
    const btnCopy = document.getElementById('btn-copy');
    const btnClear = document.getElementById('btn-clear');
    const btnSample = document.getElementById('btn-sample');
    const aiTierSelect = document.getElementById('ai-tier-select');
    const aiHwStatus = document.getElementById('ai-hw-status');
    const btnOpfsToggle = document.getElementById('btn-opfs-toggle');

    let currentLatex = '';
    let opfsCached = false;

    const SAMPLE_COMMENT =
        "Còn bài 4 chưa có lời giải mình đóng góp:\nTa có MN/(2EF) = MN/AB = NC/AC = CD/(CD+AD) => ĐPCM.\nTheo định lý Wilson: (p-1)! == -1 (mod p) và int_0^1 (x^2/(x^2+1)) dx = 1 - pi/4.";

    function renderLatexOutput(cleanLatex, badgeText) {
        currentLatex = cleanLatex;
        if (statInfo && badgeText) statInfo.textContent = badgeText;
        previewBox.innerText = cleanLatex;
        if (typeof renderMathInElement === 'function') {
            renderMathInElement(previewBox, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\(', right: '\\)', display: false },
                    { left: '\\[', right: '\\]', display: true }
                ],
                throwOnError: false
            });
        }
    }

    function doRender() {
        const text = inputText.value;
        if (!text.trim()) {
            previewBox.innerHTML = '<span style="color: #64748b; font-style: italic;">Nhập hoặc dán văn bản phía trên để xem kết quả biên dịch...</span>';
            currentLatex = '';
            return;
        }

        const aiTier = aiTierSelect ? aiTierSelect.value : 'auto';
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'SMP_NORMALIZE_WASM', text, aiTier }, (resp) => {
                if (!chrome.runtime.lastError && resp && resp.ok && resp.result) {
                    const ms = typeof resp.latencyMs === 'number' ? `${resp.latencyMs}ms` : '';
                    renderLatexOutput(resp.result.cleanLatex, `${resp.engine} ${ms}`.trim());
                } else if (window.SMPNormalizer) {
                    const res = SMPNormalizer.normalizeMathText(text);
                    renderLatexOutput(res.cleanLatex, 'JS fallback');
                }
            });
        } else if (window.SMPNormalizer) {
            const res = SMPNormalizer.normalizeMathText(text);
            renderLatexOutput(res.cleanLatex, 'JS fallback');
        }
    }

    function refreshAiStatus() {
        if (!aiHwStatus || typeof chrome === 'undefined' || !chrome.runtime) return;
        chrome.runtime.sendMessage({ action: 'SMP_AI_STATUS' }, (resp) => {
            if (chrome.runtime.lastError || !resp || !resp.ok || !resp.status) {
                aiHwStatus.textContent = 'Rust/WASM sẵn sàng (Offline)';
                return;
            }
            const st = resp.status;
            opfsCached = Boolean(st.opfsCached);
            const parts = [];
            parts.push(st.hasWebGPU ? 'WebGPU: ✓' : 'WASM-SIMD');
            parts.push(st.builtinAI ? 'Chrome AI: ✓' : 'Chrome AI: —');
            if (opfsCached) {
                parts.push(`OPFS: ${(st.opfsSizeBytes / (1024 * 1024)).toFixed(1)} MB`);
            }
            aiHwStatus.textContent = parts.join(' · ');
            if (btnOpfsToggle) {
                btnOpfsToggle.textContent = opfsCached ? 'Xóa Cache ONNX' : 'Tải Model ONNX';
            }
        });
    }

    if (aiTierSelect && typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['smp_ai_tier'], (data) => {
            if (data && data.smp_ai_tier) aiTierSelect.value = data.smp_ai_tier;
        });
        aiTierSelect.addEventListener('change', () => {
            chrome.storage.local.set({ smp_ai_tier: aiTierSelect.value });
            if (inputText.value.trim()) doRender();
        });
    }

    if (btnOpfsToggle) {
        btnOpfsToggle.addEventListener('click', () => {
            const action = opfsCached ? 'SMP_OPFS_CLEAR' : 'SMP_OPFS_DOWNLOAD';
            btnOpfsToggle.disabled = true;
            btnOpfsToggle.textContent = opfsCached ? 'Đang xóa...' : 'Đang tải...';
            chrome.runtime.sendMessage({ action }, (resp) => {
                btnOpfsToggle.disabled = false;
                if (!resp || !resp.ok) {
                    aiHwStatus.textContent = (resp && resp.error) ? resp.error : 'Chưa có file model ONNX trên server';
                    btnOpfsToggle.textContent = opfsCached ? 'Xóa Cache ONNX' : 'Tải Model ONNX';
                    return;
                }
                refreshAiStatus();
            });
        });
    }

    inputText.addEventListener('input', doRender);
    btnTranslate.addEventListener('click', doRender);

    btnSample.addEventListener('click', () => {
        inputText.value = SAMPLE_COMMENT;
        doRender();
    });

    btnClear.addEventListener('click', () => {
        inputText.value = '';
        doRender();
        inputText.focus();
    });

    btnCopy.addEventListener('click', () => {
        if (!currentLatex) return;
        navigator.clipboard.writeText(currentLatex).then(() => {
            const old = btnCopy.textContent;
            btnCopy.textContent = '✓ Đã chép!';
            setTimeout(() => {
                btnCopy.textContent = old;
            }, 1800);
        });
    });

    refreshAiStatus();
});
