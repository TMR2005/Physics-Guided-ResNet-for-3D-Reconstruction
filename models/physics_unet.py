"""
Physics-Guided Multi-Head U-Net for Underwater Image Enhancement.

Key features:
1. True U-Net with skip connections: Concatenates encoder features into the decoder,
   preserving sub-pixel spatial coordinates and fine textures critical for 3D reconstruction.
2. Multi-head output:
   - Head J: Enhanced clean scene radiance [0, 1] (RGB)
   - Head t: Medium transmission map [0, 1] (Single-channel)
   - Head B: Global atmospheric / backscatter light [0, 1] (RGB vector)
3. Physical self-consistency:
   Supports internal differentiable synthesis:
     I_recon = J * t + B * (1 - t)
"""

import torch
import torch.nn as nn
import torch.nn.functional as F


class ConvBlock(nn.Module):
    """(Conv3x3 -> InstanceNorm -> LeakyReLU) * 2"""
    def __init__(self, in_ch: int, out_ch: int):
        super().__init__()
        self.block = nn.Sequential(
            nn.Conv2d(in_ch, out_ch, kernel_size=3, padding=1, bias=False),
            nn.InstanceNorm2d(out_ch, affine=True),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Conv2d(out_ch, out_ch, kernel_size=3, padding=1, bias=False),
            nn.InstanceNorm2d(out_ch, affine=True),
            nn.LeakyReLU(0.2, inplace=True),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.block(x)


class PhysicsGuidedMultiHeadUNet(nn.Module):
    def __init__(self, in_channels: int = 7, base_channels: int = 64, residual_physics_add: bool = True):
        """
        Args:
            in_channels: 7 for [raw(3), J_dcp(3), t_dcp(1)], or 3 for raw RGB.
            base_channels: Number of initial feature channels (default 64).
            residual_physics_add: If True and in_channels >= 6, adds J_phys to the predicted radiance.
        """
        super().__init__()
        self.in_channels = in_channels
        self.residual_physics_add = residual_physics_add

        # ---- Encoder ----
        self.enc1 = ConvBlock(in_channels, base_channels)
        self.down1 = nn.Conv2d(base_channels, base_channels, kernel_size=3, stride=2, padding=1)

        self.enc2 = ConvBlock(base_channels, base_channels * 2)
        self.down2 = nn.Conv2d(base_channels * 2, base_channels * 2, kernel_size=3, stride=2, padding=1)

        self.enc3 = ConvBlock(base_channels * 2, base_channels * 4)
        self.down3 = nn.Conv2d(base_channels * 4, base_channels * 4, kernel_size=3, stride=2, padding=1)

        # ---- Bottleneck ----
        self.bottleneck = ConvBlock(base_channels * 4, base_channels * 8)

        # ---- Decoder (with Skip Connections) ----
        self.up3 = nn.ConvTranspose2d(base_channels * 8, base_channels * 4, kernel_size=2, stride=2)
        self.dec3 = ConvBlock(base_channels * 8, base_channels * 4)  # 4 + 4 = 8 after concat

        self.up2 = nn.ConvTranspose2d(base_channels * 4, base_channels * 2, kernel_size=2, stride=2)
        self.dec2 = ConvBlock(base_channels * 4, base_channels * 2)  # 2 + 2 = 4 after concat

        self.up1 = nn.ConvTranspose2d(base_channels * 2, base_channels, kernel_size=2, stride=2)
        self.dec1 = ConvBlock(base_channels * 2, base_channels)      # 1 + 1 = 2 after concat

        # ---- Task Heads ----
        # 1. Enhanced Radiance Head J
        self.head_J = nn.Sequential(
            nn.Conv2d(base_channels, base_channels // 2, kernel_size=3, padding=1),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Conv2d(base_channels // 2, 3, kernel_size=1),
        )

        # 2. Transmission Map Head t
        self.head_t = nn.Sequential(
            nn.Conv2d(base_channels, base_channels // 4, kernel_size=3, padding=1),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Conv2d(base_channels // 4, 1, kernel_size=1),
            nn.Sigmoid(),  # Transmission map bounded in [0, 1]
        )

        # 3. Global Background Light Head B
        self.head_B = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Linear(base_channels * 8, base_channels * 2),
            nn.LeakyReLU(0.2, inplace=True),
            nn.Linear(base_channels * 2, 3),
            nn.Sigmoid(),  # Light vector bounded in [0, 1]
        )

    def forward(self, x: torch.Tensor, return_physics: bool = True):
        """
        Args:
            x: Input tensor (B, C, H, W).
            return_physics: If True, returns (J, t, B).
                            If False, returns J (enhanced image only).
        """
        # Encoder
        e1 = self.enc1(x)
        d1 = self.down1(e1)

        e2 = self.enc2(d1)
        d2 = self.down2(e2)

        e3 = self.enc3(d2)
        d3 = self.down3(e3)

        # Bottleneck
        b = self.bottleneck(d3)

        # Ambient light B from bottleneck semantic features: shape (B, 3, 1, 1)
        B = self.head_B(b).view(-1, 3, 1, 1)

        # Decoder with skip connections
        u3 = self.up3(b)
        c3 = torch.cat([u3, e3], dim=1)
        dec3_out = self.dec3(c3)

        u2 = self.up2(dec3_out)
        c2 = torch.cat([u2, e2], dim=1)
        dec2_out = self.dec2(c2)

        u1 = self.up1(dec2_out)
        c1 = torch.cat([u1, e1], dim=1)
        dec1_out = self.dec1(c1)

        # Predictions
        raw_res = self.head_J(dec1_out)
        t = self.head_t(dec1_out)

        # If 7-channel input and residual physics mode is enabled, add to J_phys
        if self.residual_physics_add and x.shape[1] >= 6:
            J_phys = x[:, 3:6, :, :]
            J = torch.clamp(J_phys + raw_res, 0.0, 1.0)
        else:
            J = torch.sigmoid(raw_res)

        if return_physics:
            return J, t, B
        return J

    @staticmethod
    def reconstruct_underwater(J: torch.Tensor, t: torch.Tensor, B: torch.Tensor) -> torch.Tensor:
        """Applies the physical model: I = J * t + B * (1 - t)."""
        return J * t + B * (1.0 - t)

