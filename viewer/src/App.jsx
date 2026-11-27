import { useCallback, useEffect, useMemo, useState } from "react";
import Viewer3D from "./Viewer3D.jsx";
import MetricsPanel from "./MetricsPanel.jsx";
import VideoViewsPanel from "./VideoViewsPanel.jsx";
import PreviewGalleryPanel from "./PreviewGalleryPanel.jsx";
import { REFERENCES } from "./referencesData.js";

const LAYER_LABELS = [
  ["mesh", "3D Surface mesh"],
  ["dense", "Dense point cloud"],
  ["sparse", "Sparse points"],
  ["cameras", "Camera frustums"],
  ["trajectory", "Camera trajectory"],
];

const REF_CATEGORIES = ["All", "Optics", "Deep Learning", "SfM / 3D", "Meshing"];

function getBestVariant(s) {
  if (!s || !s.variants || !s.variants.length) return null;
  return (
    s.variants.find((v) => v.name === "enhanced_5") ||
    s.variants.find((v) => v.name === "enhanced_4") ||
    s.variants.find((v) => v.name === "enhanced_3") ||
    s.variants[s.variants.length - 1]
  );
}

export default function App() {
  const [index, setIndex] = useState(null);
  const [error, setError] = useState(null);
  const [sceneName, setSceneName] = useState(null);
  const [variantName, setVariantName] = useState(null);
  const [layers, setLayers] = useState({ dense: true, sparse: false, mesh: true, cameras: true, trajectory: true });
  const [pointSize, setPointSize] = useState(1.5);
  const [wireframe, setWireframe] = useState(false);
  const [background, setBackground] = useState("#0b1d2a");
  const [tab, setTab] = useState("viewer");
  const [status, setStatus] = useState({ text: "" });
  const [playing, setPlaying] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showFloatVideo, setShowFloatVideo] = useState(false);
  const [refsExpanded, setRefsExpanded] = useState(true);
  const [refFilter, setRefFilter] = useState("All");

  const filteredRefs = useMemo(() => {
    if (refFilter === "All") return REFERENCES;
    return REFERENCES.filter(
      (r) =>
        r.category.toLowerCase().includes(refFilter.toLowerCase()) ||
        r.badge.toLowerCase().includes(refFilter.toLowerCase())
    );
  }, [refFilter]);

  useEffect(() => {
    fetch(`/results/index.json?t=${Date.now()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setIndex(d);
        if (d.scenes.length) {
          const init = d.scenes[0];
          setSceneName(init.name);
          const best = getBestVariant(init);
          setVariantName(best ? best.name : init.variants[0].name);
        }
      })
      .catch((e) => setError(`Could not load /results/index.json (${e.message}).`));
  }, []);

  const scene = useMemo(() => index?.scenes.find((s) => s.name === sceneName) || null, [index, sceneName]);
  const variant = useMemo(() => scene?.variants.find((v) => v.name === variantName) || null, [scene, variantName]);
  const hasFiles = (v) => v && Object.values(v.files).some(Boolean);

  const selectScene = (name) => {
    const s = index?.scenes.find((x) => x.name === name);
    if (!s) return;
    setSceneName(name);
    // Keep current variant (e.g. DL U-Net) if supported, else pick best DL U-Net variant
    const match = s.variants.find((v) => v.name === variantName);
    const best = match || getBestVariant(s);
    setVariantName(best ? best.name : s.variants[0].name);
    setPlaying(false);
  };
  const selectVariant = useCallback((name) => { setVariantName(name); setPlaying(false); }, []);
  const toggleLayer = (k) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const stopPlay = useCallback(() => setPlaying(false), []);

  // keys 1..6 switch between reconstructions
  useEffect(() => {
    const onKey = (e) => {
      if (!scene || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= scene.variants.length) selectVariant(scene.variants[n - 1].name);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, selectVariant]);

  if (error || (index && !index.scenes.length)) {
    return (
      <div className="empty">
        <h1>AquaVision 3D</h1>
        <p>{error || "No reconstruction results found yet."}</p>
        <p>Run the pipeline first:</p>
        <pre>python run_pipeline.py run --scene YOUR_SCENE</pre>
        <p>or generate synthetic test data to try the viewer:</p>
        <pre>python tools/make_demo_results.py</pre>
        <p>then reload this page.</p>
      </div>
    );
  }
  if (!index || !scene) return <div className="empty"><p>Loading...</p></div>;

  return (
    <div className="app">
      <aside className="sidebar">
        <h1>AquaVision 3D</h1>

        <label className="field">Scene
          <select value={sceneName} onChange={(e) => selectScene(e.target.value)}>
            {index.scenes.map((s) => (
              <option key={s.name} value={s.name}>
                {s.title ? `${s.title} (${s.name})` : s.name}
              </option>
            ))}
          </select>
        </label>

        {/* Source Underwater Video Card */}
        <h2>Source Underwater Video</h2>
        <div className="sidebar-video-card">
          <video
            src={scene?.source_video ? `/results/${scene.source_video}` : "/sample_underwater_video.mp4"}
            controls
            autoPlay
            loop
            muted
            playsInline
            className="sidebar-video"
          />
          <div className="video-info">
            <span className="badge-tag">
              {scene?.name?.includes("mermaid") ? "SEANOE Benchmark" : "Submerged3D"}
            </span>
            <span>{scene?.variants?.[0]?.metrics?.images_total || 16} views</span>
          </div>
          <button className="pip-btn" onClick={() => setShowFloatVideo(!showFloatVideo)}>
            {showFloatVideo ? "✕ Close float view" : "⧉ Pop out float video"}
          </button>
        </div>

        <h2>Reconstruction <span className="muted">(keys 1-{scene.variants.length})</span></h2>
        <div className="variants">
          {scene.variants.map((v, i) => {
            const pts = v.metrics?.dense_points_clean || v.metrics?.sparse_points;
            const tris = v.metrics?.mesh_triangles;
            let subText = "ready";
            if (hasFiles(v)) {
              if (tris && pts) {
                subText = `${(pts / 1000).toFixed(0)}k pts · ${(tris / 1000).toFixed(0)}k △`;
              } else if (tris) {
                subText = `${(tris / 1000).toFixed(1)}k △`;
              } else if (pts) {
                subText = `${(pts / 1000).toFixed(0)}k pts`;
              }
            } else {
              subText = "not reconstructed";
            }
            return (
              <button key={v.name} className={"variant" + (v.name === variantName ? " active" : "") + (hasFiles(v) ? "" : " missing")}
                      onClick={() => selectVariant(v.name)}>
                <span className="k">{i + 1}</span>
                <span className="name">
                  {v.label}
                  {v.name === "enhanced_5" && <span className="dl-badge-pill">★ DL U-Net</span>}
                  {v.name === "enhanced_4" && <span className="dl-badge-pill u-net">U-Net B</span>}
                </span>
                <span className="sub">{subText}</span>
              </button>
            );
          })}
        </div>

        <h2>Layers</h2>
        <div className="layer-presets" style={{ display: "flex", gap: "4px", marginBottom: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="ref-filter-pill"
            style={{ fontSize: "11px", padding: "3px 6px" }}
            onClick={() => { setLayers({ dense: false, sparse: false, mesh: true, cameras: true, trajectory: true }); setWireframe(false); }}
          >
            Mesh Only
          </button>
          <button
            type="button"
            className="ref-filter-pill"
            style={{ fontSize: "11px", padding: "3px 6px" }}
            onClick={() => { setLayers({ dense: false, sparse: false, mesh: true, cameras: true, trajectory: true }); setWireframe(true); }}
          >
            Wireframe
          </button>
          <button
            type="button"
            className="ref-filter-pill"
            style={{ fontSize: "11px", padding: "3px 6px" }}
            onClick={() => { setLayers({ dense: true, sparse: true, mesh: false, cameras: true, trajectory: true }); }}
          >
            Points Only
          </button>
          <button
            type="button"
            className="ref-filter-pill"
            style={{ fontSize: "11px", padding: "3px 6px" }}
            onClick={() => { setLayers({ dense: true, sparse: true, mesh: true, cameras: true, trajectory: true }); }}
          >
            All Layers
          </button>
        </div>
        {LAYER_LABELS.map(([k, label]) => (
          <label key={k} className={"check" + (variant?.files[k === "cameras" || k === "trajectory" ? "cameras" : k] ? "" : " disabled")}>
            <input type="checkbox" checked={layers[k]} onChange={() => toggleLayer(k)} /> {label}
          </label>
        ))}
        <label className="check"><input type="checkbox" checked={wireframe} onChange={() => setWireframe(!wireframe)} /> Mesh wireframe</label>

        <h2>Display</h2>
        <label className="field">Point size
          <input type="range" min="0.3" max="6" step="0.1" value={pointSize} onChange={(e) => setPointSize(parseFloat(e.target.value))} />
        </label>
        <label className="field">Background
          <input type="color" value={background} onChange={(e) => setBackground(e.target.value)} />
        </label>

        <div className="buttons">
          <button onClick={() => setResetKey((k) => k + 1)}>Reset view</button>
          <button onClick={() => setPlaying((p) => !p)}>{playing ? "Stop fly-through" : "Fly through cameras"}</button>
        </div>

        {/* Literature & References Accordion */}
        <div className="references-section">
          <button className="ref-header-btn" onClick={() => setRefsExpanded(!refsExpanded)}>
            <h2>References ({REFERENCES.length})</h2>
            <span className="muted">{refsExpanded ? "▲ Hide" : "▼ Show"}</span>
          </button>

          {refsExpanded && (
            <>
              <div className="ref-filters">
                {REF_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    className={"ref-filter-pill" + (refFilter === c ? " active" : "")}
                    onClick={() => setRefFilter(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="ref-list">
                {filteredRefs.map((r) => (
                  <div key={r.id} className="ref-card">
                    <div className="ref-top">
                      <span className={`ref-badge ${r.badge.split(" ")[0]}`}>{r.badge}</span>
                      <span className="ref-year">{r.year}</span>
                    </div>
                    <div className="ref-title">{r.title}</div>
                    <div className="ref-authors">{r.authors}</div>
                    <div className="ref-venue">{r.venue}</div>
                    <div className="ref-note">{r.note}</div>
                    <a href={r.doi} target="_blank" rel="noopener noreferrer" className="ref-link">
                      Read Paper ↗
                    </a>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <p className="muted small" style={{ marginTop: 14 }}>Left drag: rotate | Wheel: zoom | Right drag: pan</p>
      </aside>

      <main className="main">
        <nav className="tabs">
          {[
            ["viewer", "3D viewer"],
            ["preview", "★ DL U-Net 3D Preview"],
            ["video", "Original Video & Views"],
            ["metrics", "Metrics"],
            ["charts", "Comparison charts"],
          ].map(([k, l]) => (
            <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>{l}</button>
          ))}
          <span className="title">
            {scene.name} / {variant?.label}
            {(variantName === "enhanced_5" || variantName === "enhanced_4") && (
              <span className="active-dl-badge">⚡ DL U-Net Active</span>
            )}
          </span>
        </nav>

        <div className="content">
          <div className="viewer-wrap" style={{ display: tab === "viewer" ? "block" : "none" }}>
            <Viewer3D
              files={variant?.files || null}
              layers={layers} pointSize={pointSize} wireframe={wireframe} background={background}
              playing={playing} resetKey={resetKey} onStatus={setStatus} onPlayEnd={stopPlay}
            />
            <div className={"status" + (status.error ? " err" : "")}>
              {status.loading ? "Loading..." : status.text}
              {status.warn && <div className="warn">Warning: {status.warn}</div>}
            </div>

            {/* Floating Picture-in-Picture Video */}
            {showFloatVideo && (
              <div className="floating-pip-card">
                <div className="pip-header">
                  <span>Underwater Capture ({scene.name})</span>
                  <button onClick={() => setShowFloatVideo(false)}>✕</button>
                </div>
                <video
                  src={scene?.source_video ? `/results/${scene.source_video}` : "/sample_underwater_video.mp4"}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="pip-video"
                />
              </div>
            )}
          </div>

          {tab === "preview" && (
            <PreviewGalleryPanel
              scene={scene}
              onSelectScene={selectScene}
              onSelectVariant={selectVariant}
              onSwitchToViewer={() => setTab("viewer")}
            />
          )}
          {tab === "video" && <VideoViewsPanel scene={scene} currentVariant={variantName} />}
          {tab === "metrics" && <MetricsPanel scene={scene} current={variantName} onSelect={selectVariant} />}
          {tab === "charts" && (
            <div className="panel-scroll">
              {scene.comparison.images.length === 0 && <p className="hint">No charts yet. Run the report stage: python run_pipeline.py run --scene {scene.name} --stages report</p>}
              {scene.comparison.images.map((p) => (
                <img key={p} className="chart" src={`/results/${p}?t=${encodeURIComponent(scene.generated)}`} alt={p} />
              ))}
              {scene.comparison.csv && <p className="hint"><a href={`/results/${scene.comparison.csv}`} download>Download metrics.csv</a></p>}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
