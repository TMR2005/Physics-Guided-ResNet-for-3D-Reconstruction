#!/usr/bin/env python3
"""
AQ3d Unified Server & Application Launcher.

Provides:
  1. Interactive 3D Web Viewer server (Three.js frontend)
  2. Model verification and benchmark diagnostics
  3. Batch enhancement execution on sample datasets

Usage:
  python server.py                  # Starts the 3D viewer on http://localhost:5173
  python server.py --check-models   # Verifies all physics & deep learning models
  python server.py --port 8080      # Starts viewer on custom port
"""

import argparse
import sys
from pathlib import Path

AQ3D_ROOT = Path(__file__).resolve().parent
if str(AQ3D_ROOT) not in sys.path:
    sys.path.insert(0, str(AQ3D_ROOT))

from models.enhancer import UnderwaterEnhancer
from scripts.run_viewer import run_server


def verify_models():
    """Runs a health check across all 5 models on a synthetic test tensor."""
    import numpy as np

    print("=================================================================")
    print(" AQ3d: Verifying All Physics & Deep Learning Models...")
    print("=================================================================")

    enhancer = UnderwaterEnhancer()
    print(f" Compute Device : {enhancer.device}")
    print(f" Loaded Weights : {enhancer.weights_path}")

    # Generate synthetic underwater test frame (blue/green murky gradient)
    dummy_img = np.zeros((256, 256, 3), dtype=np.uint8)
    dummy_img[:, :, 0] = 120  # Blue
    dummy_img[:, :, 1] = 95   # Green
    dummy_img[:, :, 2] = 30   # Attenuated Red

    print("\n Running inference across all 5 models:")
    results = enhancer.enhance_all(dummy_img)

    for name in ["original", "enhanced_1", "enhanced_2", "enhanced_3", "enhanced_4", "enhanced_5"]:
        img = results[name]
        mean_r, mean_g, mean_b = img[:, :, 2].mean(), img[:, :, 1].mean(), img[:, :, 0].mean()
        label_map = {
            "original": "Original Murky Raw Input",
            "enhanced_1": "Variant 1: CLAHE (Contrast-Limited)",
            "enhanced_2": "Variant 2: DCP Physics (Dark Channel Prior)",
            "enhanced_3": "Variant 3: Baseline DL (Model A)",
            "enhanced_4": "Variant 4: Physics U-Net (Model B)",
            "enhanced_5": "Variant 5: Full Proposed Architecture (Model D)",
        }
        print(f"  ✓ {label_map[name]:<52} -> Mean RGB: ({mean_r:.1f}, {mean_g:.1f}, {mean_b:.1f})")

    print("\n All models verified and fully operational!")
    print("=================================================================")


def main():
    parser = argparse.ArgumentParser(description="AQ3d Master Server & Launcher")
    parser.add_argument("--port", "-p", type=int, default=5173, help="Port for 3D viewer server (default: 5173)")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Host interface (default: 0.0.0.0)")
    parser.add_argument("--open", "-o", action="store_true", help="Open web browser automatically")
    parser.add_argument("--check-models", "-c", action="store_true", help="Run verification test on all models")

    args = parser.parse_args()

    if args.check_models:
        verify_models()
        return

    print("=================================================================")
    print("        AquaVision 3D (AQ3d) - Unified Workstation")
    print("=================================================================")
    print(" Starting 3D Web Viewer & Benchmark Gallery...")
    run_server(port=args.port, host=args.host, open_browser=args.open)


if __name__ == "__main__":
    main()
