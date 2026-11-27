import { useState } from "react";

export default function VideoViewsPanel({ scene, currentVariant }) {
  const [selectedFrame, setSelectedFrame] = useState(0);
  const [splitMode, setSplitMode] = useState("slider"); // 'slider' | 'side-by-side'
  const [sliderPos, setSliderPos] = useState(50);

  const videoSrc = scene?.source_video
    ? `/results/${scene.source_video}`
    : "/sample_underwater_video.mp4";

  const totalFrames = scene?.variants?.[0]?.metrics?.images_total || 20;
  // clamp selectedFrame if totalFrames changed
  const validFrame = Math.min(selectedFrame, Math.max(0, totalFrames - 1));
  const frameIdxStr = String(validFrame).padStart(4, "0");
  const rawPath = `/results/${scene?.name}/views_raw/image_${frameIdxStr}.jpg`;
  const enhPath = `/results/${scene?.name}/views_enhanced/image_${frameIdxStr}.jpg`;

  return (
    <div className="panel-scroll video-panel">
      <div className="video-hero-card">
        <div className="video-player-container">
          <div className="video-header">
            <h3>Raw Underwater Capture Sequence</h3>
            <span className="badge-tag">
              {scene?.name?.includes("mermaid")
                ? "SEANOE Benchmark (Saint-Raphaël, 20m depth)"
                : "Submerged3D Photogrammetry Benchmark"}
            </span>
          </div>
          <video
            src={videoSrc}
            controls
            autoPlay
            loop
            muted
            playsInline
            className="main-hero-video"
          />
          <div className="video-metadata-bar">
            <span><strong>Scene:</strong> {scene?.name}</span>
            <span><strong>Total Views:</strong> {totalFrames} keyframes</span>
            <span><strong>Trajectory:</strong> Photogrammetric Diver Survey</span>
            <span><strong>Optical Medium:</strong> Oceanic Type II (Scattering & Green-Cast Attenuation)</span>
          </div>
        </div>

        <div className="video-explainer">
          <h4>How Underwater Footage is Reconstructed</h4>
          <p>
            This video was captured by an underwater surveyor diving around a submerged wreck/bathymetry site.
            Traditional Structure-from-Motion (COLMAP) struggles directly on this raw footage due to wavelength-dependent light absorption (red wavelengths decay within 3–5 meters) and particulate backscatter.
          </p>
          <div className="workflow-steps">
            <div className="step-card">
              <span className="step-num">1</span>
              <div>
                <strong>Video Keyframe Extraction</strong>
                <p>ffmpeg extracts 20 high-overlap viewpoints across the circular survey path.</p>
              </div>
            </div>
            <div className="step-card">
              <span className="step-num">2</span>
              <div>
                <strong>Physics-Guided Enhancement</strong>
                <p>Multi-Head U-Net infers the transmission map <em>t(x)</em> and restores clean radiance <em>J(x)</em>.</p>
              </div>
            </div>
            <div className="step-card">
              <span className="step-num">3</span>
              <div>
                <strong>SfM & Surface Meshing</strong>
                <p>COLMAP tracks tie points and Delaunay mesher reconstructs the 3D surface mesh.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="views-comparison-section">
        <div className="views-header">
          <div>
            <h3>Multi-View Keyframe Inspector</h3>
            <p className="hint">Select any camera frame below to inspect Raw underwater capture vs. Physics-Enhanced Radiance.</p>
          </div>
          <div className="compare-toggle">
            <button
              className={splitMode === "slider" ? "active" : ""}
              onClick={() => setSplitMode("slider")}
            >
              Interactive Split Slider
            </button>
            <button
              className={splitMode === "side-by-side" ? "active" : ""}
              onClick={() => setSplitMode("side-by-side")}
            >
              Side-by-Side
            </button>
          </div>
        </div>

        {/* Selected Frame Comparison Display */}
        <div className="active-compare-canvas">
          {splitMode === "slider" ? (
            <div
              className="split-slider-box"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
                setSliderPos((x / rect.width) * 100);
              }}
            >
              <img src={enhPath} alt="Enhanced" className="split-img-base" />
              <div
                className="split-img-overlay-wrap"
                style={{ width: `${sliderPos}%` }}
              >
                <img src={rawPath} alt="Raw" className="split-img-overlay" />
                <span className="split-label left">Raw Original (Frame {validFrame + 1})</span>
              </div>
              <span className="split-label right">Full Proposed Model (Radiance Restored)</span>
              <div className="slider-divider" style={{ left: `${sliderPos}%` }}>
                <div className="slider-handle">⇄</div>
              </div>
            </div>
          ) : (
            <div className="side-by-side-wrap">
              <div className="side-frame">
                <span className="frame-tag">Original Raw (Capture #{validFrame + 1})</span>
                <img src={rawPath} alt="Raw" />
              </div>
              <div className="side-frame">
                <span className="frame-tag accent">Full Proposed Model (Enhanced #{validFrame + 1})</span>
                <img src={enhPath} alt="Enhanced" />
              </div>
            </div>
          )}
        </div>

        {/* Frame Thumbnail Selector */}
        <div className="thumbnail-strip">
          {Array.from({ length: totalFrames }).map((_, i) => {
            const numStr = String(i).padStart(4, "0");
            const thumbSrc = `/results/${scene?.name}/views_raw/image_${numStr}.jpg`;
            return (
              <button
                key={i}
                className={"thumb-btn" + (validFrame === i ? " active" : "")}
                onClick={() => setSelectedFrame(i)}
              >
                <img src={thumbSrc} alt={`Camera ${i + 1}`} loading="lazy" />
                <span>Cam #{i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
