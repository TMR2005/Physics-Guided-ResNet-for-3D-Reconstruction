export const REFERENCES = [
  {
    id: "akkaynak2018",
    category: "Physical Optics",
    badge: "Optics",
    title: "A Revised Underwater Image Formation Model",
    authors: "D. Akkaynak, T. Treibitz",
    venue: "IEEE/CVF Conf. on Computer Vision and Pattern Recognition (CVPR), 2018",
    year: 2018,
    doi: "https://doi.org/10.1109/CVPR.2018.00703",
    note: "Proves attenuation coefficients beta differ for direct signal vs. backscatter; foundational physical basis for wavelength-dependent color restoration."
  },
  {
    id: "akkaynak2019",
    category: "Physical Optics",
    badge: "Optics",
    title: "Sea-thru: A Method for Removing Water From Underwater Images",
    authors: "D. Akkaynak, T. Treibitz",
    venue: "IEEE/CVF Conf. on Computer Vision and Pattern Recognition (CVPR), 2019",
    year: 2019,
    doi: "https://doi.org/10.1109/CVPR.2019.01723",
    note: "Physical color recovery estimating wideband attenuation coefficients from range maps without requiring artificial color charts."
  },
  {
    id: "he2011",
    category: "Physical Optics",
    badge: "Optics",
    title: "Single Image Haze Removal Using Dark Channel Prior",
    authors: "K. He, J. Sun, X. Tang",
    venue: "IEEE Trans. on Pattern Analysis and Machine Intelligence (TPAMI), 2011",
    year: 2011,
    doi: "https://doi.org/10.1109/TPAMI.2010.168",
    note: "Statistical prior formulation used in Variant 2 (DCP Physics) for physical inverse transmission and backscatter recovery."
  },
  {
    id: "drews2013",
    category: "Physical Optics",
    badge: "Optics",
    title: "Transmission Estimation in Underwater Single Images",
    authors: "P. L. J. Drews Jr., E. R. Nascimento, F. Moraes, S. Botelho, M. F. M. Campos",
    venue: "IEEE International Conference on Computer Vision Workshops (ICCVW), 2013",
    year: 2013,
    doi: "https://doi.org/10.1109/ICCVW.2013.111",
    note: "Underwater Dark Channel Prior (UDCP) accounting for rapid red wavelength decay in marine and oceanic environments."
  },
  {
    id: "schonberger2016sfm",
    category: "SfM & Photogrammetry",
    badge: "SfM / 3D",
    title: "Structure-from-Motion Revisited",
    authors: "J. L. Schönberger, J. M. Frahm",
    venue: "IEEE Conf. on Computer Vision and Pattern Recognition (CVPR), 2016",
    year: 2016,
    doi: "https://doi.org/10.1109/CVPR.2016.445",
    note: "COLMAP's foundational geometric incremental SfM engine used in AquaVision Module 3 for camera pose estimation."
  },
  {
    id: "schonberger2016mvs",
    category: "SfM & Photogrammetry",
    badge: "SfM / 3D",
    title: "Pixelwise View Selection for Unstructured Multi-View Stereo",
    authors: "J. L. Schönberger, E. Zheng, M. Pollefeys, J. M. Frahm",
    venue: "European Conference on Computer Vision (ECCV), 2016",
    year: 2016,
    doi: "https://doi.org/10.1007/978-3-319-46487-9_31",
    note: "PatchMatch Stereo formulation for dense multi-view geometric depth estimation and normal fusion in COLMAP Module 4."
  },
  {
    id: "lowe2004",
    category: "SfM & Photogrammetry",
    badge: "SfM / 3D",
    title: "Distinctive Image Features from Scale-Invariant Keypoints",
    authors: "D. G. Lowe",
    venue: "International Journal of Computer Vision (IJCV), 2004",
    year: 2004,
    doi: "https://doi.org/10.1023/B:VISI.0000029664.99615.94",
    note: "SIFT octave-space difference-of-Gaussian extrema detector used for tie point extraction across multi-view underwater frames."
  },
  {
    id: "ronneberger2015",
    category: "Deep Learning",
    badge: "Deep Learning",
    title: "U-Net: Convolutional Networks for Biomedical Image Segmentation",
    authors: "O. Ronneberger, P. Fischer, T. Brox",
    venue: "Medical Image Computing and Computer-Assisted Intervention (MICCAI), 2015",
    year: 2015,
    doi: "https://doi.org/10.1007/978-3-319-24574-4_28",
    note: "Encoder-decoder multi-scale feature skip connections preserving high-frequency coordinates critical for 3D reconstruction."
  },
  {
    id: "fabbri2018",
    category: "Deep Learning",
    badge: "Deep Learning",
    title: "Enhancing Underwater Imagery using Generative Adversarial Networks (UGAN)",
    authors: "C. Fabbri, M. J. Islam, J. Sattar",
    venue: "IEEE International Conference on Robotics and Automation (ICRA), 2018",
    year: 2018,
    doi: "https://doi.org/10.1109/ICRA.2018.8460552",
    note: "End-to-end underwater image enhancement for autonomous robotic underwater exploration and visual odometry."
  },
  {
    id: "li2020",
    category: "Deep Learning",
    badge: "Deep Learning",
    title: "Underwater Scene Prior Inspired Deep Underwater Image Enhancement (UWCNN)",
    authors: "C. Li, S. Anwar, F. Porikli",
    venue: "Pattern Recognition, 2020",
    year: 2020,
    doi: "https://doi.org/10.1016/j.patcog.2019.107038",
    note: "Deep neural networks parameterized by Jerlov water types (Type I, II, III oceanic & coastal waters)."
  },
  {
    id: "islam2020",
    category: "Deep Learning",
    badge: "Deep Learning",
    title: "Fast Underwater Image Enhancement for Autonomous Mobile Robots (FUnIE-GAN)",
    authors: "M. J. Islam, Y. Xia, J. Sattar",
    venue: "IEEE Robotics and Automation Letters (RA-L), 2020",
    year: 2020,
    doi: "https://doi.org/10.1109/LRA.2020.2974710",
    note: "Real-time perceptual and pixel-level loss formulation for resource-constrained marine robotic platforms."
  },
  {
    id: "kazhdan2013",
    category: "Meshing & Geometry",
    badge: "Meshing",
    title: "Screened Poisson Surface Reconstruction",
    authors: "M. Kazhdan, H. Hoppe",
    venue: "ACM Transactions on Graphics (TOG), 2013",
    year: 2013,
    doi: "https://doi.org/10.1145/2487228.2487237",
    note: "Solves spatial Poisson indicator gradient systems to extract smooth watertight triangulated surface meshes from oriented point clouds."
  },
  {
    id: "delaunay1934",
    category: "Meshing & Geometry",
    badge: "Meshing",
    title: "Sur la sphère vide (Delaunay Triangulation)",
    authors: "B. Delaunay",
    venue: "Bulletin de l'Académie des Sciences de l'URSS, 1934",
    year: 1934,
    doi: "https://www.mathnet.ru/php/archive.phtml?wshow=paper&jrnid=izv&paperid=4937",
    note: "3D Delaunay surface meshing with graph-cut min-cut optimization implemented in COLMAP for sparse geometry meshing."
  },
  {
    id: "zhou2018",
    category: "Meshing & Geometry",
    badge: "Meshing",
    title: "Open3D: A Modern Library for 3D Data Processing",
    authors: "Q.-Y. Zhou, J. Park, V. Koltun",
    venue: "arXiv:1801.09847, 2018",
    year: 2018,
    doi: "https://arxiv.org/abs/1801.09847",
    note: "Core 3D geometry engine used in AquaVision Module 5 for statistical outlier removal, KDTree color transfer, and quadric decimation."
  },
  {
    id: "submerged3d2024",
    category: "Benchmark Datasets",
    badge: "Dataset",
    title: "Submerged3D: Multi-View Benchmark Dataset for Underwater 3D Photogrammetry",
    authors: "Submerged3D Consortium",
    venue: "Oceanic Photogrammetry Repository, 2024",
    year: 2024,
    doi: "https://github.com/aquavision3d/submerged3d",
    note: "Standard multi-view benchmark dataset featuring calibrated diver sequences (Cormoran, Isro, Kwaj, Tokai)."
  }
];
