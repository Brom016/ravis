import cv2
import numpy as np


class ImageEnhancer:
    def __init__(self, clahe_clip=2.0, clahe_grid=(8, 8), gaussian_kernel=(5, 5)):
        self.clahe = cv2.createCLAHE(
            clipLimit=clahe_clip,
            tileGridSize=clahe_grid,
        )
        self.gaussian_kernel = gaussian_kernel

    def enhance(self, image):
        if image is None:
            return None

        result = image.copy()

        if len(result.shape) == 3:
            gray = cv2.cvtColor(result, cv2.COLOR_BGR2GRAY)
        else:
            gray = result

        enhanced = self.clahe.apply(gray)

        denoised = cv2.GaussianBlur(enhanced, self.gaussian_kernel, 0)

        sharpened = cv2.addWeighted(
            enhanced, 1.5, denoised, -0.5, 0
        )

        if len(image.shape) == 3:
            return cv2.cvtColor(sharpened, cv2.COLOR_GRAY2BGR)
        return sharpened

    def enhance_color(self, image):
        if image is None:
            return None

        lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        l_enhanced = self.clahe.apply(l)
        lab_enhanced = cv2.merge([l_enhanced, a, b])
        result = cv2.cvtColor(lab_enhanced, cv2.COLOR_LAB2BGR)

        denoised = cv2.fastNlMeansDenoisingColored(result, None, 10, 10, 7, 21)

        kernel = np.array([[-1, -1, -1],
                           [-1,  9, -1],
                           [-1, -1, -1]])
        sharpened = cv2.filter2D(denoised, -1, kernel)

        return sharpened
