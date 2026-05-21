import cv2
import numpy as np


class ROIExtractor:
    def __init__(self, ratio_top=0.4, ratio_bottom=0.05):
        self.ratio_top = ratio_top
        self.ratio_bottom = ratio_bottom

    def extract_road_roi(self, image):
        if image is None:
            return None

        h, w = image.shape[:2]

        y_start = int(h * self.ratio_top)
        y_end = int(h * (1 - self.ratio_bottom))

        roi = image[y_start:y_end, 0:w]
        return roi, (y_start, y_end, 0, w)

    def extract_lower_half(self, image):
        if image is None:
            return None

        h, w = image.shape[:2]
        y_start = h // 2
        roi = image[y_start:h, 0:w]
        return roi, (y_start, h, 0, w)

    def extract_roi_perspective(self, image):
        h, w = image.shape[:2]

        pts1 = np.float32([
            [int(w * 0.1), int(h * 0.6)],
            [int(w * 0.9), int(h * 0.6)],
            [int(w * 0.0), h - 1],
            [w - 1, h - 1],
        ])
        pts2 = np.float32([
            [0, 0],
            [w, 0],
            [0, h],
            [w, h],
        ])

        matrix = cv2.getPerspectiveTransform(pts1, pts2)
        result = cv2.warpPerspective(image, matrix, (w, h))

        roi = result[int(h * 0.3):h, 0:w]
        return roi, matrix

    def create_road_mask(self, image):
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
        lower_gray = np.array([0, 0, 50])
        upper_gray = np.array([180, 50, 200])
        mask = cv2.inRange(gray, lower_gray, upper_gray)

        kernel = np.ones((7, 7), np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)

        return mask
