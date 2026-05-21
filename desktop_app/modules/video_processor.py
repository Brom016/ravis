import cv2
import os
from pathlib import Path
from tqdm import tqdm


class VideoProcessor:
    def __init__(self, video_path, output_dir, frame_interval=15):
        self.video_path = Path(video_path)
        self.output_dir = Path(output_dir)
        self.frame_interval = frame_interval
        self.cap = None
        self.total_frames = 0
        self.fps = 0
        self.duration = 0
        self.width = 0
        self.height = 0
        self.fourcc = None

    def open(self):
        if not self.video_path.exists():
            raise FileNotFoundError(f"Video tidak ditemukan: {self.video_path}")
        self.cap = cv2.VideoCapture(str(self.video_path))
        if not self.cap.isOpened():
            raise RuntimeError(f"Gagal membuka video: {self.video_path}")

        self.total_frames = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        self.fps = self.cap.get(cv2.CAP_PROP_FPS)
        self.duration = self.total_frames / self.fps if self.fps > 0 else 0
        self.width = int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        self.height = int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        codec = int(self.cap.get(cv2.CAP_PROP_FOURCC))
        self.fourcc = "".join(chr((codec >> 8 * i) & 0xFF) for i in range(4))
        return self

    def close(self):
        if self.cap:
            self.cap.release()

    def extract_frames(self):
        if self.cap is None:
            raise RuntimeError("Video belum dibuka. Panggil open() terlebih dahulu.")

        self.output_dir.mkdir(parents=True, exist_ok=True)
        extracted = []
        frame_count = 0

        desc = f"Extracting frames (interval={self.frame_interval})"
        pbar = tqdm(total=self.total_frames, desc=desc, unit="frame")

        while True:
            ret, frame = self.cap.read()
            if not ret:
                break

            if frame_count % self.frame_interval == 0:
                timestamp = frame_count / self.fps if self.fps > 0 else 0
                filename = f"frame_{frame_count:06d}.jpg"
                filepath = str(self.output_dir / filename)
                cv2.imwrite(filepath, frame, [cv2.IMWRITE_JPEG_QUALITY, 90])
                extracted.append({
                    "frame_number": frame_count,
                    "timestamp": timestamp,
                    "filepath": filepath,
                    "image": frame,
                })

            frame_count += 1
            pbar.update(1)

        pbar.close()
        return extracted

    def get_info(self):
        return {
            "filename": self.video_path.name,
            "total_frames": self.total_frames,
            "fps": self.fps,
            "duration": self.duration,
            "width": self.width,
            "height": self.height,
            "codec": self.fourcc,
            "filesize": self.video_path.stat().st_size,
        }

    def create_output_video(self, frames_with_annotation, output_path):
        if not frames_with_annotation:
            return None

        h, w = frames_with_annotation[0].shape[:2]
        fourcc = cv2.VideoWriter_fourcc(*"avc1")
        out = cv2.VideoWriter(str(output_path), fourcc, self.fps / self.frame_interval, (w, h))

        for f in frames_with_annotation:
            out.write(f)

        out.release()
        return output_path
