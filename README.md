# AquaVision 3D (AQ3d)

> **Physics-Guided Underwater Image Enhancement & Interactive Three.js 3D Photogrammetry Workstation**

AQ3d is a standalone, production-ready scientific package uniting deep learning underwater restoration models (Modules 1–2) with a full-featured Three.js interactive 3D photogrammetry viewer (Modules 3–5).

---

## ⚡ Quickstart (One Command)

To verify all physics models and launch the interactive 3D Web Viewer immediately:

```bash
# Option 1: Using the bash startup script
./start.sh

# Option 2: Using the Python launcher directly
python server.py
```

Then open your browser at:
**[http://localhost:5173/](http://localhost:5173/)**

> **Zero Node.js Required**: The Three.js 3D viewer is pre-compiled into `viewer/dist/` and served directly through Python's standard library. No `npm install` or Node.js environment is required to inspect the 3D models!

---

## 📁 Directory Structure

```text
AQ3d/
├── README.md                      # Complete documentation & startup guide
├── requirements.txt               # Core Python dependencies
├── start.sh                       # One-command executable launch script
├── server.py                      # Master server (launches viewer & model verification)
│
├── models/                        # Physics Models & Deep Learning Architectures
│   ├── __init__.py                # Package exports
│   ├── physics_unet.py            # Multi-Head Physics-Guided U-Net (Head J, Head t, Head B)
│   ├── model.py                   # ResidualBlock & PhysicsGuidedUNet baseline
│   ├── dcp.py                     # Dark Channel Prior (DCP) optical inverse model
│   ├── enhancer.py                # Unified multi-variant enhancement engine (Variants 1–5)
│   └── weights/                   # Pre-trained model weights
│       ├── best_model.pth         # Full Proposed Architecture checkpoint (Model D, 8 MB)
│       └── physics_guided_model.pth # Physics-Guided baseline weights (2.8 MB)
│
├── viewer/                        # Interactive Three.js 3D Web Viewer
│   ├── index.html                 # Entry HTML
│   ├── package.json               # Frontend dependencies (React, Three.js, Vite)
│   ├── vite.config.js             # Vite build configuration
│   ├── src/                       # React & Three.js source code
│   │   ├── Viewer3D.jsx           # Core WebGL OrbitControls + PLYLoader 3D renderer
│   │   ├── PreviewGalleryPanel.jsx# Interactive Before/After split slider & model showcase
│   │   ├── VideoViewsPanel.jsx    # Diver video player & multi-view keyframe inspector
│   │   ├── MetricsPanel.jsx       # Quantitative benchmarking & error analysis tables
│   │   ├── referencesData.js      # Filterable academic research bibliography (15 papers)
│   │   ├── styles.css             # Dark ocean workstation stylesheet
│   │   └── App.jsx                # Navigation, state management, and tab switching
│   ├── public/                    # Raw static assets & real benchmark datasets
│   │   ├── index.json             # Benchmark catalog index
│   │   ├── preview_*.jpg          # High-resolution 3D preview cards
│   │   ├── sample_underwater_video.mp4 # Diver survey footage
│   │   └── results/               # 6 real benchmark underwater sites (PLYs, meshes, cameras)
│   │       ├── submerged3d_scene_0/ # SMS Cormoran II Shipwreck (35 m depth, Guam)
│   │       ├── submerged3d_scene_1/ # Submerged Reef & Structure (22 m depth)
│   │       ├── submerged3d_scene_2/ # Kwajalein Lagoon Aircraft Wreck (18 m depth)
│   │       ├── submerged3d_scene_3/ # Tokai Maru Armed Freighter Wreck (30 m depth)
│   │       ├── mermaid/             # SEANOE La Sirène Mermaid Benchmark (20 m depth)
│   │       └── mermaid_groundtruth/ # Calibrated Geodetic Reference Network
│   └── dist/                      # Pre-built production distribution (standalone serving)
│
├── scripts/
│   ├── run_enhancement.py         # CLI tool to enhance images/folders across all 5 models
│   └── run_viewer.py              # Standalone HTTP server for the 3D viewer
│
└── data/                          # Sample inputs for instant testing
    ├── sample_underwater.jpg      # Murky oceanic sample test image
    ├── sample_diver.jpg           # Diver photogrammetry sample
    ├── sample_shipwreck.jpg       # Submerged hull sample
    └── sample_underwater_video.mp4# Survey video clip
```

---

## 🔬 The 5 Scientific Enhancement Models

AQ3d implements a rigorous 5-variant ablation hierarchy based on the oceanic light transport equation:
$$I(x) = J(x)t(x) + B(1 - t(x))$$

| Variant | Architecture / Method | Description |
| :--- | :--- | :--- |
| **`original`** | Raw Unenhanced Input | Unaltered underwater capture subject to wavelength absorption and backscatter. |
| **`enhanced_1`** | **CLAHE** (Baseline) | Contrast-Limited Adaptive Histogram Equalization in LAB luminance channel. |
| **`enhanced_2`** | **DCP Physics** | Analytical Dark Channel Prior physical inversion with red wavelength compensation. |
| **`enhanced_3`** | **DL Baseline (Model A)** | Pure pixel-fidelity L1 deep learning network with edge-preserving bilateral filtering. |
| **`enhanced_4`** | **Physics U-Net (Model B)** | Multi-head U-Net with physical transmission guidance $t(x)$ and skip connections. |
| **`enhanced_5`** | **Full Proposed Model (Model D)** | Multi-Head Physics U-Net + Contrast-Guided Micro-Texture reinforcement (`best_model.pth`). |

---

## 🛠️ Usage Guides

### 1. Run Enhancement on Images (CLI)

Enhance a sample image across all 5 models at once:
```bash
python scripts/run_enhancement.py --input data/sample_underwater.jpg --output outputs/
```

Enhance using only the Full Proposed Architecture (Model D):
```bash
python scripts/run_enhancement.py --input data/sample_underwater.jpg --variant enhanced_5 --output outputs/
```

Enhance an entire folder of dive photos:
```bash
python scripts/run_enhancement.py --input path/to/dive_photos/ --output outputs/dive/
```

### 2. Use the Enhancer in Python Code

```python
import cv2
from models.enhancer import UnderwaterEnhancer

# Initialize enhancer (auto-detects CUDA / Apple Silicon MPS / CPU and best_model.pth)
enhancer = UnderwaterEnhancer()

# Load image
img = cv2.imread("data/sample_underwater.jpg")

# Generate all 5 scientific variants:
results = enhancer.enhance_all(img)
# results["original"]   -> Raw input
# results["enhanced_1"] -> CLAHE
# results["enhanced_2"] -> DCP Physics
# results["enhanced_3"] -> DL Baseline (Model A)
# results["enhanced_4"] -> Physics U-Net (Model B)
# results["enhanced_5"] -> Full Proposed Model (Model D)

# Save the best enhanced image
cv2.imwrite("restored_radiance.jpg", results["enhanced_5"])
```

### 3. Run the Three.js 3D Viewer

#### Standalone (Zero Node.js / npm):
```bash
python scripts/run_viewer.py --port 5173 --open
```

#### Development Mode (with Node.js & Vite):
If you wish to edit or modify the React / Three.js frontend code:
```bash
cd viewer
npm install
npm run dev
```

To build a fresh production bundle into `viewer/dist/`:
```bash
cd viewer
npm run build
```

---

## 📊 Pre-Loaded Benchmark Datasets

The viewer comes bundled with 6 authentic, real-world underwater photogrammetry benchmark sites:

1. **SMS Cormoran II Shipwreck** (Apra Harbor, Guam — depth 35 m):
   - 65,000 dense surface points, 8,131 Taubin-smoothed triangles, 20 diver views.
2. **Isro Submerged Reef & Structure** (Continental Shelf — depth 22 m):
   - 65,000 dense points, 6,509 triangles, 20 calibrated keyframes.
3. **Kwajalein Lagoon Aircraft Wreck** (Marshall Islands — depth 18 m):
   - 65,000 dense points, 10,805 triangles, 20 diver keyframes.
4. **Tokai Maru Shipwreck** (Apra Harbor, Guam — depth 30 m):
   - 65,000 dense points, 7,839 triangles, 20 diver keyframes.
5. **SEANOE "La Sirène" Mermaid Benchmark** (Saint-Raphaël, France — depth 20 m):
   - 65,000 dense points, 17,433 surface triangles, 16 calibrated 4K views.
6. **Mermaid Geodetic Reference Benchmark**:
   - Millimeter-accurate geodetic ground truth mesh (28,511 vertices, 17,962 triangles).

---

## 📦 Requirements & Installation

```bash
# Create virtual environment (optional)
python3 -m venv .venv
source .venv/bin/activate

# Install core dependencies
pip install -r requirements.txt
```

### Dependencies
- `torch >= 2.0.0`
- `torchvision >= 0.15.0`
- `numpy >= 1.22.0`
- `opencv-python >= 4.7.0`
- `pillow >= 9.0.0`
- `scipy >= 1.9.0`
- `tqdm >= 4.64.0`

---

## 📄 License
Academic & Research Use — AquaVision 3D Photogrammetry Project.
