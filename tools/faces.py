"""Finds Sai's face in every photo under images/ and writes data/faces.js, so the store
crops every photo towards his face whatever shape it is shown in.

    pip install opencv-python-headless    (once)
    python3 tools/faces.py

Run it after every new render. One line per photo: [x, y, bytes], the middle of the face
in percent of the photo's width and height, and the file's size (tools/check.mjs uses it to
spot a photo that changed since). No face found: no line, and the photo stays centred.
Can't run Python? Write the lines by eye in the same shape; bytes is `wc -c < images/<file>`.
The detector is YuNet (tools/yunet.onnx, OpenCV Zoo, MIT licence)."""
import os, sys, json
import cv2

try: cv2.utils.logging.setLogLevel(cv2.utils.logging.LOG_LEVEL_ERROR)
except AttributeError: pass

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model = os.path.join(root, "tools", "yunet.onnx")
out = {}
det = cv2.FaceDetectorYN.create(model, "", (320, 320), 0.7)
for d, _, names in os.walk(os.path.join(root, "images")):
    for n in sorted(names):
        if not n.lower().endswith((".webp", ".jpg", ".jpeg", ".png")): continue
        f = os.path.join(d, n); rel = os.path.relpath(f, root).replace(os.sep, "/")
        im = cv2.imread(f)
        if im is None: continue
        h, w = im.shape[:2]; s = min(1.0, 1280 / max(h, w))
        sm = cv2.resize(im, (max(1, int(w * s)), max(1, int(h * s))))
        det.setInputSize((sm.shape[1], sm.shape[0]))
        _, faces = det.detect(sm)
        if faces is None or not len(faces): continue
        x, y, fw, fh = max(faces, key=lambda r: r[2] * r[3] * r[-1])[:4]
        out[rel] = [round((x + fw / 2) / sm.shape[1] * 100), round((y + fh / 2) / sm.shape[0] * 100), os.path.getsize(f)]

lines = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in sorted(out.items()))
with open(os.path.join(root, "data", "faces.js"), "w") as fh:
    fh.write("/* Where Sai's face is in each photo: [x %, y %, file bytes]. Written by python3 tools/faces.py.\n"
             "   The store crops every photo towards this point. */\nwindow.FACES = {\n" + lines + "\n};\n")
print(f"data/faces.js: {len(out)} faces")
