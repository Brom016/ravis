import cv2
import numpy as np


class DamageDetector:
    def __init__(
        self,
        canny_low=50,
        canny_high=150,
        morph_kernel=(5, 5),
        min_area=500,
        max_area=50000,
    ):
        self.canny_low = canny_low
        self.canny_high = canny_high
        self.morph_kernel = cv2.getStructuringElement(
            cv2.MORPH_RECT, morph_kernel
        )
        self.min_area = min_area
        self.max_area = max_area

    def detect_edges(self, image):
        if len(image.shape) == 3:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        else:
            gray = image.copy()

        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, self.canny_low, self.canny_high)
        return edges

    def find_contours(self, edge_image):
        dilated = cv2.dilate(edge_image, self.morph_kernel, iterations=2)
        closed = cv2.morphologyEx(dilated, cv2.MORPH_CLOSE, self.morph_kernel)

        contours, hierarchy = cv2.findContours(
            closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        filtered = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if self.min_area < area < self.max_area:
                filtered.append(cnt)

        return filtered, closed

    def detect_damage(self, image):
        edges = self.detect_edges(image)
        contours, edge_map = self.find_contours(edges)

        damage_regions = []
        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            area = cv2.contourArea(cnt)
            perimeter = cv2.arcLength(cnt, closed=True)
            hull = cv2.convexHull(cnt)
            hull_area = cv2.contourArea(hull)

            damage_regions.append({
                "contour": cnt,
                "bbox": (x, y, w, h),
                "area": area,
                "perimeter": perimeter,
                "hull_area": hull_area,
            })

        return damage_regions, edges

    def morph_operation(self, image, operation="close", kernel_size=(5, 5)):
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, kernel_size)
        if operation == "close":
            return cv2.morphologyEx(image, cv2.MORPH_CLOSE, kernel)
        elif operation == "open":
            return cv2.morphologyEx(image, cv2.MORPH_OPEN, kernel)
        elif operation == "dilate":
            return cv2.dilate(image, kernel, iterations=1)
        elif operation == "erode":
            return cv2.erode(image, kernel, iterations=1)
        return image

    def sobel_edge_detection(self, image):
        if len(image.shape) == 3:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        else:
            gray = image.copy()

        sobel_x = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        sobel_y = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
        magnitude = np.sqrt(sobel_x**2 + sobel_y**2)
        magnitude = np.uint8(np.clip(magnitude, 0, 255))

        return magnitude
