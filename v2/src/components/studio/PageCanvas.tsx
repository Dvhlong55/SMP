// ========================================================
//   SMP Studio — Independent Page Sheet Renderer
//   Foundation for continuous vertical multi-page scrolling
//   (GoodNotes / PDF-style Page 1 -> Page 2 -> Page 3...)
// ========================================================
import React, { useEffect, useMemo, useRef } from 'react';
import { renderDiagramElement } from './diagramEngine';
import { evaluateGeoScene, renderGeoScene } from './geometryKernel';
import { renderInkStroke } from './inkEngine';
import type { PaperStyle, StudioPage } from './types';

interface PageCanvasProps {
  page: StudioPage;
  pageNumber: number;
  width: number;
  height: number;
  paperStyle: PaperStyle;
  isDark?: boolean;
  isActive?: boolean;
  onSelectPage?: () => void;
}

export const PageCanvas: React.FC<PageCanvasProps> = ({
  page,
  pageNumber,
  width,
  height,
  paperStyle,
  isDark = false,
  isActive = false,
  onSelectPage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<{ url: string; img: HTMLImageElement } | null>(null);

  const evaluatedGeo = useMemo(() => evaluateGeoScene(page.geoObjects || []), [page.geoObjects]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = isDark ? '#1d222a' : '#fdfbf7';
    ctx.fillRect(0, 0, width, height);

    if (page.bgImageDataUrl) {
      if (!bgImgRef.current || bgImgRef.current.url !== page.bgImageDataUrl) {
        const im = new Image();
        im.onload = () => {
          const c = canvasRef.current?.getContext('2d');
          if (c) {
            c.save();
            c.setTransform(dpr, 0, 0, dpr, 0, 0);
            c.drawImage(im, 0, 0, width, height);
            c.restore();
          }
        };
        im.src = page.bgImageDataUrl;
        bgImgRef.current = { url: page.bgImageDataUrl, img: im };
      }
      if (bgImgRef.current.img.complete && bgImgRef.current.img.naturalWidth > 0) {
        ctx.drawImage(bgImgRef.current.img, 0, 0, width, height);
      }
    }

    // Subtle dot/grid background
    const step = 32;
    if (paperStyle === 'dot') {
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
      for (let x = step; x < width; x += step) {
        for (let y = step; y < height; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (paperStyle === 'ruled') {
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = step * 2; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    }

    for (const stroke of page.strokes || []) {
      renderInkStroke(ctx, stroke, isDark);
    }
    for (const el of page.diagrams || []) {
      renderDiagramElement(ctx, el, page.diagrams || [], false);
    }
    renderGeoScene(ctx, evaluatedGeo, [], []);
    ctx.restore();
  }, [page, width, height, paperStyle, isDark, evaluatedGeo]);

  return (
    <div
      onClick={onSelectPage}
      style={{
        position: 'relative',
        width,
        height,
        margin: '0 auto 24px',
        borderRadius: 4,
        overflow: 'hidden',
        boxShadow: isActive ? '0 0 0 2px #0ea5e9, 0 10px 28px rgba(0,0,0,0.14)' : '0 6px 20px rgba(0,0,0,0.12)',
        background: isDark ? '#1d222a' : '#fdfbf7',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <span
        style={{
          position: 'absolute',
          right: 10,
          bottom: 8,
          fontSize: '0.68rem',
          fontFamily: 'JetBrains Mono, monospace',
          opacity: 0.45,
          pointerEvents: 'none',
        }}
      >
        Trang {pageNumber}
      </span>
    </div>
  );
};
