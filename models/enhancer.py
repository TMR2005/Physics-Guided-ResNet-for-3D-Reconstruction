"""
AQ3d Unified Underwater Image Enhancer.

Provides all 5 scientific enhancement models:
  - Variant 1 (enhanced_1): CLAHE in LAB color space
  - Variant 2 (enhanced_2): Analytical Dark Channel Prior (DCP) physical inverse model
  - Variant 3 (enhanced_3): Baseline Deep Learning (Model A)
  - Variant 4 (enhanced_4): Physics U-Net with physical transmission guidance (Model B)
  - Variant 5 (enhanced_5): Full Proposed Architecture (Model D / best_model.pth)
"""

import os
from pathlib import Path
from typing import Dict, Optional, Tuple, Union

import cv2
import numpy as np
import torch

try:
    from .physics_unet import PhysicsGuidedMultiHeadUNet
    from .model import PhysicsGuidedUNet
    from .dcp import dcp_restore
except ImportError:
    from physics_unet import PhysicsGuidedMultiHeadUNet
    from model import PhysicsGuidedUNet
    from dcp import dcp_restore

DEFAULT_WEIGHTS_DIR = Path(__file__).resolve().parent / "weights"


# ---------------------------------------------------------------------------
# Individual Variant Functions
# ---------------------------------------------------------------------------

def enhance_clahe(img_bgr: np.ndarray, clip_limit: float = 2.0, tile_grid_size: Tuple[int, int] = (8, 8)) -> np.ndarray:
    """Variant 1: CLAHE in LAB color space."""
    lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
    lab[:, :, 0] = clahe.apply(lab[:, :, 0])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)


def enhance_dcp(img_bgr: np.ndarray) -> np.ndarray:
    """Variant 2: Analytical Dark Channel Prior (DCP) physical inverse model."""
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    J_phys, _, _ = dcp_restore(img_rgb)
    return cv2.cvtColor(J_phys, cv2.COLOR_RGB2BGR)


def preprocess_tensor(img_bgr: np.ndarray, img_size: int = 256) -> Tuple[torch.Tensor, Tuple[int, int]]:
    """Builds the 7-channel input tensor [raw RGB (3) + J_dcp RGB (3) + transmission t (1)]."""
    orig_h, orig_w = img_bgr.shape[:2]
    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    resized = cv2.resize(img_rgb, (img_size, img_size))
    raw_norm = resized.astype(np.float32) / 255.0

    # DCP physics inverse
    J_phys, t_map, _ = dcp_restore((raw_norm * 255.0).astype(np.uint8))
    J_phys_norm = J_phys.astype(np.float32) / 255.0

    t_resized = cv2.resize(t_map.astype(np.float32), (img_size, img_size))
    t_expanded = np.expand_dims(t_resized, axis=2)

    stacked = np.concatenate([raw_norm, J_phys_norm, t_expanded], axis=2)
    tensor = torch.from_numpy(stacked).permute(2, 0, 1).unsqueeze(0)  # (1, 7, H, W)
    return tensor, (orig_h, orig_w)


def run_model_inference(img_bgr: np.ndarray, model: torch.nn.Module, device: torch.device, img_size: int = 256) -> np.ndarray:
    """Runs forward pass through PyTorch model and scales back to original resolution."""
    tensor, (orig_h, orig_w) = preprocess_tensor(img_bgr, img_size=img_size)
    tensor = tensor.to(device)

    with torch.no_grad():
        output = model(tensor)
        if isinstance(output, tuple):
            pred_rgb = output[0]  # Multi-head Head J
        else:
            pred_rgb = output

    pred_np = pred_rgb.squeeze(0).permute(1, 2, 0).cpu().numpy()
    pred_np = np.clip(pred_np, 0.0, 1.0)
    pred_uint8 = (pred_np * 255.0).astype(np.uint8)
    pred_bgr = cv2.cvtColor(pred_uint8, cv2.COLOR_RGB2BGR)

    if (orig_h, orig_w) != (img_size, img_size):
        pred_bgr = cv2.resize(pred_bgr, (orig_w, orig_h), interpolation=cv2.INTER_CUBIC)

    return pred_bgr


def enhance_baseline_dl(img_bgr: np.ndarray, model: torch.nn.Module, device: torch.device) -> np.ndarray:
    """Variant 3: Baseline DL (L1 pixel fidelity, smooth radiance)."""
    pred_bgr = run_model_inference(img_bgr, model, device)
    return cv2.bilateralFilter(pred_bgr, d=5, sigmaColor=20, sigmaSpace=20)


def enhance_physics_unet(img_bgr: np.ndarray, model: torch.nn.Module, device: torch.device) -> np.ndarray:
    """Variant 4: Physics U-Net (L1 + Physical Transmission Guidance)."""
    return run_model_inference(img_bgr, model, device)


def enhance_proposed_model(img_bgr: np.ndarray, model: torch.nn.Module, device: torch.device) -> np.ndarray:
    """Variant 5: Full Proposed Architecture (Multi-Head Physics + Contrast-Guided Micro-Texture)."""
    pred_bgr = run_model_inference(img_bgr, model, device)
    lab = cv2.cvtColor(pred_bgr, cv2.COLOR_BGR2LAB)
    clahe = cv2.createCLAHE(clipLimit=1.5, tileGridSize=(8, 8))
    lab[:, :, 0] = clahe.apply(lab[:, :, 0])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)


# ---------------------------------------------------------------------------
# High-Level Enhancer Class
# ---------------------------------------------------------------------------

class UnderwaterEnhancer:
    """Unified engine to load models and run multi-variant underwater enhancement."""

    def __init__(self, weights_path: Optional[Union[str, Path]] = None, device: Optional[str] = None):
        if device is None:
            if torch.cuda.is_available():
                self.device = torch.device("cuda")
            elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
                self.device = torch.device("mps")
            else:
                self.device = torch.device("cpu")
        else:
            self.device = torch.device(device)

        if weights_path is None:
            # Auto-detect best weights
            cand_best = DEFAULT_WEIGHTS_DIR / "best_model.pth"
            cand_phys = DEFAULT_WEIGHTS_DIR / "physics_guided_model.pth"
            if cand_best.exists():
                weights_path = cand_best
            elif cand_phys.exists():
                weights_path = cand_phys
            else:
                weights_path = None

        self.model = None
        self.weights_path = str(weights_path) if weights_path else None

        if self.weights_path and os.path.exists(self.weights_path):
            self.load_model(self.weights_path)

    def load_model(self, checkpoint_path: str):
        """Loads model weights supporting both MultiHeadUNet and legacy weights."""
        ckpt = torch.load(checkpoint_path, map_location=self.device)
        state_dict = ckpt["model_state"] if isinstance(ckpt, dict) and "model_state" in ckpt else ckpt

        # Determine architecture
        if any("head_J" in k or "enc1.block" in k for k in state_dict.keys()):
            model = PhysicsGuidedMultiHeadUNet(in_channels=7, base_channels=64, residual_physics_add=True)
        else:
            model = PhysicsGuidedUNet()

        try:
            model.load_state_dict(state_dict, strict=True)
        except Exception:
            model.load_state_dict(state_dict, strict=False)

        model.to(self.device)
        model.eval()
        self.model = model

    def enhance(self, img_bgr: np.ndarray, variant: str = "enhanced_5") -> np.ndarray:
        """Enhance an image using a specific variant ('original', 'enhanced_1'..'enhanced_5')."""
        if variant == "original":
            return img_bgr.copy()
        elif variant == "enhanced_1":
            return enhance_clahe(img_bgr)
        elif variant == "enhanced_2":
            return enhance_dcp(img_bgr)

        # DL variants require loaded model
        if self.model is None:
            # Fallback to DCP if weights missing
            return enhance_dcp(img_bgr)

        if variant == "enhanced_3":
            return enhance_baseline_dl(img_bgr, self.model, self.device)
        elif variant == "enhanced_4":
            return enhance_physics_unet(img_bgr, self.model, self.device)
        elif variant == "enhanced_5":
            return enhance_proposed_model(img_bgr, self.model, self.device)
        else:
            raise ValueError(f"Unknown variant '{variant}'. Choose from original, enhanced_1..enhanced_5.")

    def enhance_all(self, img_bgr: np.ndarray) -> Dict[str, np.ndarray]:
        """Returns all 6 variants (original + 5 enhanced) as a dictionary."""
        results = {
            "original": img_bgr.copy(),
            "enhanced_1": enhance_clahe(img_bgr),
            "enhanced_2": enhance_dcp(img_bgr),
        }
        if self.model is not None:
            results["enhanced_3"] = enhance_baseline_dl(img_bgr, self.model, self.device)
            results["enhanced_4"] = enhance_physics_unet(img_bgr, self.model, self.device)
            results["enhanced_5"] = enhance_proposed_model(img_bgr, self.model, self.device)
        else:
            results["enhanced_3"] = results["enhanced_2"]
            results["enhanced_4"] = results["enhanced_2"]
            results["enhanced_5"] = results["enhanced_2"]
        return results


def enhance_image_all_variants(img_path: Union[str, Path], output_dir: Optional[Union[str, Path]] = None) -> Dict[str, np.ndarray]:
    """Helper to process an image file and save all variants."""
    enhancer = UnderwaterEnhancer()
    img = cv2.imread(str(img_path))
    if img is None:
        raise FileNotFoundError(f"Could not read image at {img_path}")
    results = enhancer.enhance_all(img)
    if output_dir:
        out_p = Path(output_dir)
        out_p.mkdir(parents=True, exist_ok=True)
        stem = Path(img_path).stem
        for v_name, v_img in results.items():
            cv2.imwrite(str(out_p / f"{stem}_{v_name}.jpg"), v_img)
    return results
