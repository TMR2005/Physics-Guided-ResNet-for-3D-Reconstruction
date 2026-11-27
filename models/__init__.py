"""
AQ3d Models Package.

Includes:
  - PhysicsGuidedMultiHeadUNet: True U-Net with skip connections (Head J, Head t, Head B)
  - PhysicsGuidedUNet: Residual 7-channel baseline architecture
  - Dark Channel Prior (DCP) physical inverse model
  - Unified multi-variant enhancer engine (CLAHE, DCP, Model A, Model B, Proposed Model D)
"""

try:
    from .physics_unet import PhysicsGuidedMultiHeadUNet
    from .model import PhysicsGuidedUNet, ResidualBlock
    from .dcp import dcp_restore, dark_channel, atmospheric_light, transmission, recover
    from .enhancer import UnderwaterEnhancer, enhance_image_all_variants
except ImportError:
    from physics_unet import PhysicsGuidedMultiHeadUNet
    from model import PhysicsGuidedUNet, ResidualBlock
    from dcp import dcp_restore, dark_channel, atmospheric_light, transmission, recover
    from enhancer import UnderwaterEnhancer, enhance_image_all_variants

__all__ = [
    "PhysicsGuidedMultiHeadUNet",
    "PhysicsGuidedUNet",
    "ResidualBlock",
    "dcp_restore",
    "dark_channel",
    "atmospheric_light",
    "transmission",
    "recover",
    "UnderwaterEnhancer",
    "enhance_image_all_variants",
]
