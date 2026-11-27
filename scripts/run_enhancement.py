#!/usr/bin/env python3
"""
AQ3d Enhancement CLI.

Run underwater image enhancement on a single image, a folder of images, or video frames.

Usage Examples:
  # 1. Enhance sample image using all 5 models:
  python scripts/run_enhancement.py --input data/sample_underwater.jpg --output outputs/

  # 2. Enhance using only the Full Proposed DL Model D:
  python scripts/run_enhancement.py --input data/sample_underwater.jpg --variant enhanced_5

  # 3. Enhance an entire folder of dive photos:
  python scripts/run_enhancement.py --input path/to/underwater_images/ --output outputs/dive/
"""

import argparse
import os
import sys
from pathlib import Path

# Add AQ3d root to sys.path
AQ3D_ROOT = Path(__file__).resolve().parent.parent
if str(AQ3D_ROOT) not in sys.path:
    sys.path.insert(0, str(AQ3D_ROOT))

import cv2
from models.enhancer import UnderwaterEnhancer


def process_image(img_path: Path, out_dir: Path, enhancer: UnderwaterEnhancer, variant: str):
    img = cv2.imread(str(img_path))
    if img is None:
        print(f"[Warning] Failed to read image: {img_path}")
        return

    out_dir.mkdir(parents=True, exist_ok=True)
    stem = img_path.stem

    if variant == "all":
        results = enhancer.enhance_all(img)
        for v_name, v_img in results.items():
            out_file = out_dir / f"{stem}_{v_name}.jpg"
            cv2.imwrite(str(out_file), v_img)
        print(f"[Done] Generated all 6 variants for {img_path.name} -> {out_dir}")
    else:
        v_img = enhancer.enhance(img, variant=variant)
        out_file = out_dir / f"{stem}_{variant}.jpg"
        cv2.imwrite(str(out_file), v_img)
        print(f"[Done] Generated {variant} for {img_path.name} -> {out_file}")


def main():
    parser = argparse.ArgumentParser(description="AQ3d Underwater Enhancement CLI")
    parser.add_argument("--input", "-i", type=str, default="data/sample_underwater.jpg",
                        help="Path to input image or directory of images")
    parser.add_argument("--output", "-o", type=str, default="outputs",
                        help="Output directory to save enhanced images")
    parser.add_argument("--variant", "-v", type=str, default="all",
                        choices=["all", "original", "enhanced_1", "enhanced_2", "enhanced_3", "enhanced_4", "enhanced_5"],
                        help="Variant to produce (default: all)")
    parser.add_argument("--weights", "-w", type=str, default=None,
                        help="Custom path to model weights checkpoint")
    parser.add_argument("--device", "-d", type=str, default=None,
                        help="PyTorch device ('cuda', 'mps', 'cpu')")

    args = parser.parse_args()
    input_path = Path(args.input)
    output_path = Path(args.output)

    if not input_path.exists():
        print(f"[Error] Input path does not exist: {input_path}")
        sys.exit(1)

    print("=================================================================")
    print(" AQ3d: Physics-Guided Underwater Image Enhancement")
    print("=================================================================")
    print(f" Input   : {input_path}")
    print(f" Output  : {output_path}")
    print(f" Variant : {args.variant}")

    enhancer = UnderwaterEnhancer(weights_path=args.weights, device=args.device)
    print(f" Device  : {enhancer.device}")
    print(f" Model   : {enhancer.weights_path or 'DCP fallback (no weights)'}")
    print("-----------------------------------------------------------------")

    IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"}

    if input_path.is_file():
        process_image(input_path, output_path, enhancer, args.variant)
    elif input_path.is_dir():
        files = [p for p in sorted(input_path.iterdir()) if p.suffix.lower() in IMAGE_EXTS]
        if not files:
            print(f"[Error] No images found in directory: {input_path}")
            sys.exit(1)
        print(f"[Info] Found {len(files)} images to enhance.")
        for f in files:
            process_image(f, output_path, enhancer, args.variant)

    print("=================================================================")
    print(f" All tasks finished! Results saved to: {output_path.resolve()}")
    print("=================================================================")


if __name__ == "__main__":
    main()
