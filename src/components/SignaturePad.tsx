import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Upload } from 'lucide-react';
import { optimizeLogoImage } from '../utils/storage';

interface SignaturePadProps {
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
}

export function SignaturePad({ label, value, onChange }: SignaturePadProps) {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
  }, [mode]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasStroke(false);
    onChange('');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await optimizeLogoImage(file, 420);
    onChange(dataUrl);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              mode === 'draw' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3 h-3" />
            Gambar
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              mode === 'upload' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3 h-3" />
            Unggah PNG
          </button>
        </div>
      </div>

      {mode === 'draw' ? (
        <div className="relative rounded-lg border border-slate-200 bg-white overflow-hidden">
          <canvas
            ref={canvasRef}
            width={480}
            height={150}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-[120px] touch-none cursor-crosshair block"
          />
          {!hasStroke && !value && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Gambar tanda tangan dengan mouse atau layar sentuh
            </div>
          )}
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200">
            <span className="text-[11px] text-slate-500">
              {value ? 'Tanda tangan tersimpan' : 'Belum ada goresan'}
            </span>
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-rose-700 whitespace-nowrap"
            >
              <Eraser className="w-3 h-3" />
              Hapus
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[120px]">
          {value ? (
            <>
              <img
                src={value}
                alt={`Pratinjau ${label}`}
                className="max-h-16 object-contain bg-white px-2 py-1 rounded border border-slate-200"
                referrerPolicy="no-referrer"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-xs font-medium text-blue-900 hover:underline whitespace-nowrap"
                >
                  Ganti gambar
                </button>
                <button
                  type="button"
                  onClick={() => onChange('')}
                  className="text-xs font-medium text-rose-700 hover:underline whitespace-nowrap"
                >
                  Hapus
                </button>
              </div>
            </>
          ) : (
            <>
              <Upload className="w-5 h-5 text-slate-400" />
              <p className="text-xs text-slate-600">Unggah foto atau PNG transparan tanda tangan</p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Pilih Berkas
              </button>
            </>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUpload}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
}
