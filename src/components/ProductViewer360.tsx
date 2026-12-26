import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GarmentAngle, ProductAngleAsset } from '../types/studio';

interface ProductViewer360Props {
  productName: string;
  asset?: ProductAngleAsset;
  fallbackMainImageUrl?: string | null;
  fallbackAlt: string;
  renderStandardView?: (angle: GarmentAngle) => React.ReactNode;
  onOpenAssetManager?: () => void;
}

export const ProductViewer360: React.FC<ProductViewer360Props> = ({
  productName,
  asset,
  fallbackMainImageUrl,
  fallbackAlt,
  renderStandardView,
  onOpenAssetManager,
}) => {
  const frames = asset?.sequenceFrames ?? [];
  const hasRealSequence = frames.length >= 2;
  const has3dModel = Boolean(asset?.model3dUrl?.trim());

  const [frameIndex, setFrameIndex] = useState(0);
  const [anglePreset, setAnglePreset] = useState<GarmentAngle>('front');
  const [playing, setPlaying] = useState(false);
  const [hoverRotate, setHoverRotate] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const dragStartX = useRef<number | null>(null);
  const dragStartFrame = useRef(0);

  useEffect(() => {
    setFrameIndex(0);
    setPlaying(false);
  }, [productName, frames.length]);

  useEffect(() => {
    if (!hasRealSequence) return;
    if (!playing && !(hoverRotate && isHovering)) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 110);
    return () => window.clearInterval(timer);
  }, [hasRealSequence, playing, hoverRotate, isHovering, frames.length]);

  useEffect(() => {
    if (!fullscreen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [fullscreen]);

  const jumpToAngle = (angle: GarmentAngle) => {
    setAnglePreset(angle);
    setPlaying(false);
    if (hasRealSequence) {
      const ratio =
        angle === 'front' ? 0 : angle === 'right' ? 0.25 : angle === 'back' ? 0.5 : 0.75;
      setFrameIndex(Math.round(ratio * frames.length) % frames.length);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasRealSequence) return;
    dragStartX.current = e.clientX;
    dragStartFrame.current = frameIndex;
    setPlaying(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasRealSequence || dragStartX.current === null) return;
    const deltaX = e.clientX - dragStartX.current;
    const step = Math.round(deltaX / 10);
    const next = ((dragStartFrame.current - step) % frames.length + frames.length) % frames.length;
    setFrameIndex(next);
  };

  const handlePointerUp = () => {
    dragStartX.current = null;
  };

  const getStaticAnglePhoto = (angle: GarmentAngle): string | undefined => {
    if (!asset) return angle === 'front' ? fallbackMainImageUrl ?? undefined : undefined;
    if (angle === 'front') return asset.frontImageUrl || fallbackMainImageUrl || undefined;
    if (angle === 'back') return asset.backImageUrl;
    if (angle === 'left') return asset.leftImageUrl;
    if (angle === 'right') return asset.rightImageUrl;
    return undefined;
  };

  const viewerBody = (inModal: boolean) => {
    const activePhoto = getStaticAnglePhoto(anglePreset);

    return (
      <div className={`flex flex-col ${inModal ? 'h-full' : ''}`}>
        {/* Main Viewport */}
        <div
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => {
            setIsHovering(false);
            dragStartX.current = null;
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`relative flex touch-none items-center justify-center overflow-hidden bg-[#111111] ${
            inModal ? 'flex-1' : 'aspect-[4/5] w-full'
          } ${hasRealSequence ? 'cursor-grab active:cursor-grabbing' : ''}`}
        >
          <div
            style={{ transform: `scale(${zoom})` }}
            className="flex h-full w-full items-center justify-center transition-transform duration-150 ease-out"
          >
            {hasRealSequence ? (
              <img
                src={frames[frameIndex]}
                alt={`${productName} angle frame ${frameIndex + 1} of ${frames.length}`}
                draggable={false}
                className="h-full w-full object-contain bg-[#F2F2F2]"
              />
            ) : activePhoto ? (
              <img
                src={activePhoto}
                alt={`${productName} — ${anglePreset} view`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            ) : renderStandardView ? (
              <div className="h-full w-full">{renderStandardView(anglePreset)}</div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 p-8 text-center text-neutral-300">
                <Box className="h-8 w-8 text-neutral-500" strokeWidth={1.3} />
                <div className="text-xs font-medium tracking-[0.12em] uppercase">
                  {anglePreset} angle photograph pending
                </div>
              </div>
            )}
          </div>

          {/* Honest status overlay (never fakes 360°!) */}
          <div className="pointer-events-none absolute top-3 left-3 bg-black/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-white uppercase">
            {hasRealSequence
              ? `360° Sequence · Frame ${frameIndex + 1}/${frames.length}`
              : has3dModel
                ? 'GLB / GLTF Model Attached'
                : `Standard Gallery · ${anglePreset} View`}
          </div>

          {/* Fullscreen toggle */}
          {!inModal && (
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="absolute top-3 right-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center bg-black/80 text-white hover:bg-black"
              aria-label="Open fullscreen product viewer"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Angle Presets + Rotation & Zoom Controls */}
        <div className="border-x border-b border-[#E2E2E2] bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Angles */}
            <div className="flex flex-wrap gap-1">
              {(['front', 'back', 'left', 'right'] as GarmentAngle[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => jumpToAngle(a)}
                  className={`cursor-pointer border px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase transition-colors ${
                    anglePreset === a
                      ? 'border-black bg-black text-white'
                      : 'border-[#E2E2E2] bg-white text-[#333333] hover:border-black'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>

            {/* Playback + Zoom */}
            <div className="flex items-center gap-1">
              {hasRealSequence && (
                <>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 border border-black/25 px-2 text-[10px] font-semibold uppercase hover:border-black"
                    aria-label={playing ? 'Pause rotation' : 'Play rotation'}
                  >
                    {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHoverRotate((h) => !h)}
                    className={`h-7 cursor-pointer border px-2 text-[10px] font-medium uppercase ${
                      hoverRotate ? 'border-black bg-[#F2F2F2] text-black' : 'border-black/20 text-[#666666]'
                    }`}
                  >
                    Hover {hoverRotate ? 'On' : 'Off'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/20 hover:border-black"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-9 text-center font-mono text-[10px] text-[#333333] tabular-nums">
                {zoom.toFixed(1)}×
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/20 hover:border-black"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  jumpToAngle('front');
                }}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-black/20 hover:border-black"
                aria-label="Reset view"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Transparent Asset Availability Note */}
          {!hasRealSequence && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEEEEE] pt-2 text-[11px] text-[#555555]">
              <span>
                {has3dModel
                  ? `3D asset registered (${asset?.model3dUrl}). Multi-angle image sequence viewer remains ready.`
                  : '360° image sequence not yet uploaded for this item — showing standard multi-angle gallery.'}
              </span>
              {onOpenAssetManager && (
                <button
                  type="button"
                  onClick={onOpenAssetManager}
                  className="cursor-pointer font-semibold text-black underline underline-offset-2"
                >
                  Upload 24/36/72 Frames
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {viewerBody(false)}

      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen viewer for ${productName}`}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 sm:p-8"
        >
          <div className="mb-3 flex items-center justify-between text-white">
            <div className="font-display text-sm font-bold tracking-[0.14em] uppercase">
              {productName} · Interactive Viewer
            </div>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/30 px-4 text-xs font-semibold uppercase hover:border-white"
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
          <div className="mx-auto flex h-full w-full max-w-4xl flex-1 flex-col overflow-hidden bg-white">
            {viewerBody(true)}
          </div>
        </div>
      )}
    </>
  );
};
