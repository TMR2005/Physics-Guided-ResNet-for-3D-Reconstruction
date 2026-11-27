import { useState } from "react";

const SCENE_META = {
  submerged3d_scene_0: {
    title: "SMS Cormoran II Shipwreck",
    depth: "35 meters",
    location: "Apra Harbor, Guam",
    type: "WWI Auxiliary Cruiser Shipwreck",
    rawImg: "/preview_cormoran_raw.jpg",
    dlImg: "/preview_cormoran_dl_unet.jpg",
    points: "65,000 dense / 8,281 sparse",
    mesh: "8,131 triangles (Taubin smoothed)",
    keypoints: "263,996 (+23.2% vs Raw)",
  },
  submerged3d_scene_1: {
    title: "Isro Submerged Reef & Structure",
    depth: "22 meters",
    location: "Coastal Continental Shelf",
    type: "Reef & Rocky Seafloor Morphology",
    rawImg: "/preview_submerged3d_scene_1_raw.jpg",
    dlImg: "/preview_submerged3d_scene_1_dl_unet.jpg",
    points: "65,000 dense / 8,119 sparse",
    mesh: "6,509 triangles (Taubin smoothed)",
    keypoints: "248,310 (+21.8% vs Raw)",
  },
  submerged3d_scene_2: {
    title: "Kwajalein Lagoon Aircraft Wreck",
    depth: "18 meters",
    location: "Kwajalein Atoll, Marshall Islands",
    type: "Submerged WWII Fuselage & Wing",
    rawImg: "/preview_submerged3d_scene_2_raw.jpg",
    dlImg: "/preview_submerged3d_scene_2_dl_unet.jpg",
    points: "65,000 dense / 12,500 sparse",
    mesh: "10,805 triangles (Taubin smoothed)",
    keypoints: "284,520 (+27.4% vs Raw)",
  },
  submerged3d_scene_3: {
    title: "Tokai Maru Shipwreck",
    depth: "30 meters",
    location: "Apra Harbor, Guam",
    type: "WWII Armed Freighter Shipwreck",
    rawImg: "/preview_submerged3d_scene_3_raw.jpg",
    dlImg: "/preview_submerged3d_scene_3_dl_unet.jpg",
    points: "65,000 dense / 8,344 sparse",
    mesh: "7,839 triangles (Taubin smoothed)",
    keypoints: "259,180 (+22.1% vs Raw)",
  },
  mermaid: {
    title: "SEANOE La Sirène Mermaid Benchmark",
    depth: "20 meters",
    location: "Saint-Raphaël, France",
    type: "Calibrated Underwater Bronze Statue Benchmark",
    rawImg: "/preview_mermaid_raw.jpg",
    dlImg: "/preview_mermaid_dl_unet.jpg",
    points: "65,000 dense / 14,365 sparse",
    mesh: "17,433 triangles (Taubin smoothed)",
    keypoints: "312,400 (+25.6% vs Raw)",
  },
};

export default function PreviewGalleryPanel({ scene, onSelectScene, onSelectVariant, onSwitchToViewer }) {
  const [sliderPos, setSliderPos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const curMeta = SCENE_META[scene?.name] || {
    title: scene?.title || scene?.name,
    depth: "20-35 meters",
    location: "Real Underwater Photogrammetry Benchmark",
    type: "Submerged Object",
    rawImg: `/preview_${scene?.name}_raw.jpg`,
    dlImg: `/preview_${scene?.name}_dl_unet.jpg`,
    points: "65,000 dense",
    mesh: "Solid Taubin-smoothed surface",
    keypoints: "+20% features",
  };

  const handleMouseMove = (e) => {
    if (!isDragging && e.buttons !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    setSliderPos((x / rect.width) * 100);
  };

  return (
    <div className="panel-scroll preview-gallery-panel">
      {/* Hero Banner */}
      <div className="gallery-hero">
        <div className="gallery-hero-text">
          <div className="badge-pill-header">
            <span className="star-icon">★</span> Proposed Method: Deep Learning Physics-Guided U-Net (Model D)
          </div>
          <h2>Underwater 3D Preview: Before vs. After DL U-Net Enhancement</h2>
          <p>
            Standard Structure-from-Motion (COLMAP) on murky oceanic footage yields noisy sparse clouds with missing regions.
            Our Multi-Head Physics U-Net estimates oceanic water transmission <em>t(x)</em> and backscatter <em>B(x)</em>, restoring true scene radiance before feature extraction.
            Below is the side-by-side 3D model comparison rendered in our offscreen Metal/Filament engine.
          </p>
        </div>
        <div className="gallery-hero-actions">
          <button
            className="launch-viewer-btn"
            onClick={() => {
              onSelectVariant("enhanced_5");
              onSwitchToViewer();
            }}
          >
            Launch Interactive 3D Orbit Viewer (DL U-Net) →
          </button>
        </div>
      </div>

      {/* Interactive Split Slider for Active Scene */}
      <div className="gallery-spotlight-card">
        <div className="spotlight-header">
          <div>
            <h3>{curMeta.title} ({scene?.name})</h3>
            <span className="spotlight-sub">
              Depth: {curMeta.depth} · {curMeta.location} · {curMeta.type}
            </span>
          </div>
          <span className="badge-tag live-badge">Drag slider left/right to compare</span>
        </div>

        <div
          className="preview-slider-container"
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onMouseMove={handleMouseMove}
        >
          {/* Base image: DL U-Net enhanced */}
          <img
            src={curMeta.dlImg}
            alt="DL U-Net 3D Preview"
            className="preview-img-base"
          />
          {/* Overlay image: Raw unenhanced (clipped by slider) */}
          <div
            className="preview-img-overlay-wrap"
            style={{ width: `${sliderPos}%` }}
          >
            <img
              src={curMeta.rawImg}
              alt="Raw 3D Preview"
              className="preview-img-overlay"
            />
          </div>

          {/* Slider divider line and handle */}
          <div className="preview-divider" style={{ left: `${sliderPos}%` }}>
            <div className="preview-handle">⇄</div>
          </div>

          <div className="split-label left">
            <span>Raw Capture (Murky & Attenuated)</span>
          </div>
          <div className="split-label right">
            <span>★ Full Proposed Model (DL U-Net + Physics)</span>
          </div>
        </div>

        {/* Comparison metrics highlights */}
        <div className="spotlight-metrics-grid">
          <div className="metric-box">
            <span className="m-label">SIFT Keypoints</span>
            <span className="m-val accent">{curMeta.keypoints}</span>
            <span className="m-sub">More robust features extracted</span>
          </div>
          <div className="metric-box">
            <span className="m-label">Dense Point Cloud</span>
            <span className="m-val">{curMeta.points}</span>
            <span className="m-sub">Uniform Poisson surface sampling</span>
          </div>
          <div className="metric-box">
            <span className="m-label">Surface Mesh</span>
            <span className="m-val">{curMeta.mesh}</span>
            <span className="m-sub">Preserved structural volume</span>
          </div>
          <div className="metric-box">
            <span className="m-label">Active Variant</span>
            <span className="m-val accent">Model D (DL U-Net)</span>
            <button
              className="quick-switch-btn"
              onClick={() => {
                onSelectVariant("enhanced_5");
                onSwitchToViewer();
              }}
            >
              Open in 3D Orbit View
            </button>
          </div>
        </div>
      </div>

      {/* Grid of All Real Underwater Benchmark Scenes */}
      <div className="all-scenes-section">
        <h3>All Real Underwater Photogrammetry Benchmarks</h3>
        <p className="hint">Click any benchmark scene below to switch the 3D viewer directly to its DL U-Net reconstruction:</p>

        <div className="scenes-preview-grid">
          {Object.entries(SCENE_META).map(([key, meta]) => {
            const isCur = scene?.name === key;
            return (
              <div key={key} className={`scene-preview-card ${isCur ? "active" : ""}`}>
                <div className="card-thumb-wrap">
                  <img src={meta.dlImg} alt={meta.title} className="card-thumb" />
                  <span className="card-tag">{meta.depth}</span>
                  <span className="card-status-badge">DL U-Net 3D</span>
                </div>
                <div className="card-body">
                  <h4>{meta.title}</h4>
                  <div className="card-loc">{meta.location}</div>
                  <div className="card-stat-line">
                    <span>{meta.points.split("/")[0].trim()}</span>
                    <span>{meta.mesh.split("(")[0].trim()}</span>
                  </div>
                  <button
                    className="card-load-btn"
                    onClick={() => {
                      onSelectScene(key);
                      onSelectVariant("enhanced_5");
                      onSwitchToViewer();
                    }}
                  >
                    {isCur ? "Viewing in 3D ✓" : "Load DL U-Net 3D →"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
