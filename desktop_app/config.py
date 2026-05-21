import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE_DIR / "output"
FRAMES_DIR = OUTPUT_DIR / "frames"
RESULTS_DIR = OUTPUT_DIR / "results"

FRAMES_DIR.mkdir(parents=True, exist_ok=True)
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

FRAME_INTERVAL = 15
ENABLE_ENHANCEMENT = True
ENABLE_ROI = True

ROI_RATIO_TOP = 0.4
ROI_RATIO_BOTTOM = 0.05

GAUSSIAN_KERNEL = (5, 5)
CANNY_THRESHOLD_LOW = 50
CANNY_THRESHOLD_HIGH = 150
CLAHE_CLIP_LIMIT = 2.0
CLAHE_GRID_SIZE = (8, 8)

MORPH_KERNEL_SIZE = (5, 5)
MIN_CONTOUR_AREA = 500
MAX_CONTOUR_AREA = 50000

API_BASE_URL = "https://bromo.web.id/crack-detector/web/api"
API_TIMEOUT = 30
ENABLE_API_UPLOAD = True
