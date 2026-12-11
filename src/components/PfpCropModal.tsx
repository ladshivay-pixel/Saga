import React, { useState, useRef, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Check,
  X,
  Move,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface PfpCropModalProps {
  imageSrc: string;
  memberName?: string;
  onApply: (croppedDataUrl: string) => void;
  onClose: () => void;
}

export default function PfpCropModal({
  imageSrc,
  memberName,
  onApply,
  onClose,
}: PfpCropModalProps) {
  // Crop adjustments
  const [zoom, setZoom] = useState<number>(1.2); // 0.5 to 3.5
  const [offsetX, setOffsetX] = useState<number>(0); // -150 to 150
  const [offsetY, setOffsetY] = useState<number>(0); // -150 to 150
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);

  // Load image object
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImageLoaded(true);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Mouse / Touch Drag handlers for direct pan
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffsetX(e.clientX - dragStart.x);
    setOffsetY(e.clientY - dragStart.y);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Generate cropped base64 canvas image
  const handleSaveCrop = () => {
    if (!imgRef.current) return;
    const canvas = document.createElement('canvas');
    const size = 320; // 320x320 high-res avatar
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear background
    ctx.clearRect(0, 0, size, size);

    // Save and translate to center
    ctx.save();
    ctx.translate(size / 2, size / 2);

    // Apply offset and zoom
    ctx.translate(offsetX * (size / 220), offsetY * (size / 220));
    ctx.scale(zoom, zoom);

    // Draw image centered
    const img = imgRef.current;
    const aspect = img.width / img.height;
    let drawW = size;
    let drawH = size;
    if (aspect > 1) {
      drawW = size * aspect;
    } else {
      drawH = size / aspect;
    }

    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    onApply(croppedDataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl bg-[#0c1629] border border-cyan-500/40 shadow-2xl p-5 overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-cyan-900/50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Adjust Profile Picture (DP)</h3>
              <p className="text-[11px] text-slate-400">
                {memberName ? `Framing for ${memberName}` : 'Zoom and drag to frame face perfectly'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="my-4 flex flex-col items-center">
          <div
            className="relative w-56 h-56 rounded-full overflow-hidden border-2 border-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.35)] bg-[#070e1c] cursor-grab active:cursor-grabbing select-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {/* Guide Crosshairs */}
            <div className="absolute inset-0 pointer-events-none z-10 opacity-30 flex items-center justify-center">
              <div className="w-full h-px bg-cyan-400" />
              <div className="h-full w-px bg-cyan-400 absolute" />
              <div className="w-28 h-28 rounded-full border border-dashed border-cyan-400" />
            </div>

            {/* Target Image with interactive transform */}
            <div
              className="w-full h-full flex items-center justify-center pointer-events-none"
              style={{
                transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
                transition: isDragging ? 'none' : 'transform 0.05s ease-out',
              }}
            >
              <img
                src={imageSrc}
                alt="Framing preview"
                className="max-w-none w-56 h-56 object-cover select-none pointer-events-none"
                draggable={false}
              />
            </div>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-[9px] font-semibold text-cyan-300 pointer-events-none flex items-center gap-1 z-20">
              <Move size={10} /> Drag to adjust position
            </div>
          </div>

          <div className="flex items-center gap-4 mt-3">
            {/* Mini preview */}
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>Preview:</span>
              <div className="w-8 h-8 rounded-full overflow-hidden border border-cyan-400 bg-cyan-950 flex items-center justify-center">
                <div
                  style={{
                    transform: `translate(${offsetX * 0.14}px, ${offsetY * 0.14}px) scale(${zoom})`,
                  }}
                >
                  <img src={imageSrc} alt="Mini preview" className="w-8 h-8 object-cover" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="space-y-3 bg-[#081020] p-3 rounded-xl border border-cyan-900/40">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1">
              <ZoomIn size={13} className="text-cyan-400" /> Zoom Scale:
            </span>
            <span className="font-mono font-bold text-cyan-300">{Math.round(zoom * 100)}%</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.max(0.5, prev - 0.15))}
              className="p-1.5 rounded-lg bg-[#0c1629] border border-cyan-900 hover:border-cyan-500 text-slate-300 hover:text-white"
              title="Zoom out"
            >
              <ZoomOut size={15} />
            </button>

            <input
              type="range"
              min="0.5"
              max="3.5"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-cyan-400 cursor-pointer"
            />

            <button
              type="button"
              onClick={() => setZoom((prev) => Math.min(3.5, prev + 0.15))}
              className="p-1.5 rounded-lg bg-[#0c1629] border border-cyan-900 hover:border-cyan-500 text-slate-300 hover:text-white"
              title="Zoom in"
            >
              <ZoomIn size={15} />
            </button>
          </div>

          {/* Preset Zoom Pills & Center Reset */}
          <div className="flex items-center justify-between pt-1 text-[10px]">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setZoom(1.0)}
                className={`px-2 py-0.5 rounded border ${
                  zoom === 1.0 ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500' : 'bg-[#0c1629] text-slate-400 border-cyan-950'
                }`}
              >
                100%
              </button>
              <button
                type="button"
                onClick={() => setZoom(1.5)}
                className={`px-2 py-0.5 rounded border ${
                  zoom === 1.5 ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500' : 'bg-[#0c1629] text-slate-400 border-cyan-950'
                }`}
              >
                150%
              </button>
              <button
                type="button"
                onClick={() => setZoom(2.0)}
                className={`px-2 py-0.5 rounded border ${
                  zoom === 2.0 ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500' : 'bg-[#0c1629] text-slate-400 border-cyan-950'
                }`}
              >
                200%
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setZoom(1.2);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className="flex items-center gap-1 text-slate-400 hover:text-cyan-300 transition-colors"
            >
              <RotateCcw size={11} /> Reset Center
            </button>
          </div>
        </div>

        {/* Nudge Alignment Buttons */}
        <div className="flex items-center justify-between mt-3 text-xs px-1 text-slate-400">
          <span className="text-[11px]">Fine Nudge:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setOffsetX((prev) => prev - 10)}
              className="p-1 rounded bg-[#091220] border border-cyan-900/60 hover:text-white"
              title="Move left"
            >
              <ArrowLeft size={12} />
            </button>
            <button
              type="button"
              onClick={() => setOffsetY((prev) => prev - 10)}
              className="p-1 rounded bg-[#091220] border border-cyan-900/60 hover:text-white"
              title="Move up"
            >
              <ArrowUp size={12} />
            </button>
            <button
              type="button"
              onClick={() => setOffsetY((prev) => prev + 10)}
              className="p-1 rounded bg-[#091220] border border-cyan-900/60 hover:text-white"
              title="Move down"
            >
              <ArrowDown size={12} />
            </button>
            <button
              type="button"
              onClick={() => setOffsetX((prev) => prev + 10)}
              className="p-1 rounded bg-[#091220] border border-cyan-900/60 hover:text-white"
              title="Move right"
            >
              <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2.5 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveCrop}
            className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-950/40 transition-colors"
          >
            <Check size={15} /> Apply & Save DP
          </button>
        </div>
      </div>
    </div>
  );
}
