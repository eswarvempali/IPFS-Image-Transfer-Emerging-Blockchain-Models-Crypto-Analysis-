# IPFS Image Transfer

This project uploads images to IPFS and retrieves them by CID.

## Features

- Upload image files via `/api/images`
- Persist image payload in IPFS
- Download image by CID via `/api/images/:cid`
- Simple browser UI for manual testing

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create environment file:
   ```bash
   copy .env.example .env
   ```
3. If you use Infura IPFS (default in this project), set credentials in `.env`:
   ```env
   IPFS_PROJECT_ID=your_infura_project_id
   IPFS_PROJECT_SECRET=your_infura_project_secret
   ```
4. Start server:
   ```bash
   npm run dev
   ```
5. Open:
   ```
   http://localhost:3000
   ```

## API

### `POST /api/images`

Form-data field: `image`

Response example:

```json
{
  "cid": "bafy...",
  "filename": "cat.png",
  "mimeType": "image/png",
  "size": 13244,
  "gatewayUrl": "https://ipfs.io/ipfs/bafy...",
  "apiDownloadUrl": "/api/images/bafy..."
}
```

### `GET /api/images/:cid`

Returns original image content streamed from IPFS payload.
