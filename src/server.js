import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { downloadImageFromIpfs, uploadImageToIpfs } from "./ipfsService.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const gatewayBase = process.env.IPFS_GATEWAY_URL || "https://ipfs.io/ipfs";
const maxSizeMb = Number(process.env.MAX_IMAGE_SIZE_MB || 10);

app.use(cors());
app.use(express.json());
app.use(express.static("src/public"));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxSizeMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed."));
      return;
    }

    cb(null, true);
  },
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/images", upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Missing image file in form field 'image'." });
      return;
    }

    const cid = await uploadImageToIpfs({
      buffer: req.file.buffer,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    res.status(201).json({
      cid,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      gatewayUrl: `${gatewayBase}/${cid}`,
      apiDownloadUrl: `/api/images/${cid}`,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/images/:cid", async (req, res, next) => {
  try {
    const { cid } = req.params;
    const image = await downloadImageFromIpfs(cid);

    res.setHeader("Content-Type", image.mimeType);
    res.setHeader("Content-Disposition", `inline; filename="${image.filename}"`);
    res.send(image.buffer);
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  const message = error?.message || "Unexpected server error.";

  if (message.toLowerCase().includes("file too large")) {
    res.status(413).json({ error: `File exceeds ${maxSizeMb}MB size limit.` });
    return;
  }

  if (message.toLowerCase().includes("only image files")) {
    res.status(415).json({ error: message });
    return;
  }

  res.status(500).json({ error: message });
});

app.listen(port, () => {
  console.log(`IPFS image transfer server listening on http://localhost:${port}`);
});
