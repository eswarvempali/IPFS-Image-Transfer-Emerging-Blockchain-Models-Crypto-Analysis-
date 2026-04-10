import { create } from "ipfs-http-client";

const ipfsApiUrl = process.env.IPFS_API_URL || "https://ipfs.infura.io:5001/api/v0";
const projectId =
  process.env.IPFS_PROJECT_ID?.trim() ||
  process.env.INFURA_IPFS_PROJECT_ID?.trim() ||
  process.env.INFURA_PROJECT_ID?.trim();
const projectSecret =
  process.env.IPFS_PROJECT_SECRET?.trim() ||
  process.env.INFURA_IPFS_PROJECT_SECRET?.trim() ||
  process.env.INFURA_PROJECT_SECRET?.trim();

function isPlaceholder(value) {
  if (!value) {
    return true;
  }

  const normalized = value.toLowerCase();
  return (
    normalized.includes("replace_with_") ||
    normalized.includes("your_infura_") ||
    normalized === "changeme"
  );
}

const clientConfig = {
  url: ipfsApiUrl,
};

if (projectId && projectSecret) {
  const authToken = Buffer.from(`${projectId}:${projectSecret}`).toString("base64");
  clientConfig.headers = {
    authorization: `Basic ${authToken}`,
  };
}

function ensureInfuraCredentials() {
  const usesInfura = ipfsApiUrl.toLowerCase().includes("infura.io");

  if (usesInfura && (isPlaceholder(projectId) || isPlaceholder(projectSecret))) {
    throw new Error(
      "Infura IPFS requires real credentials. Set IPFS_PROJECT_ID and IPFS_PROJECT_SECRET in .env (not placeholder values), then restart the server."
    );
  }
}

function normalizeIpfsError(error) {
  const message = (error?.message || "").toLowerCase();

  if (
    message.includes("fetch failed") ||
    message.includes("econnrefused") ||
    message.includes("unable to connect")
  ) {
    return new Error(
      `Unable to reach IPFS API at ${ipfsApiUrl}. Start your local IPFS daemon or use a reachable provider endpoint.`
    );
  }

  return error;
}

const ipfsClient = create(clientConfig);

export async function uploadImageToIpfs({ buffer, filename, mimeType }) {
  ensureInfuraCredentials();

  try {
    const payload = JSON.stringify({
      filename,
      mimeType,
      data: buffer.toString("base64"),
    });

    const result = await ipfsClient.add(payload, { pin: true });

    return result.cid.toString();
  } catch (error) {
    throw normalizeIpfsError(error);
  }
}

export async function downloadImageFromIpfs(cid) {
  ensureInfuraCredentials();

  try {
    const chunks = [];

    for await (const chunk of ipfsClient.cat(cid)) {
      chunks.push(chunk);
    }

    const jsonPayload = Buffer.concat(chunks).toString("utf-8");
    const parsed = JSON.parse(jsonPayload);

    if (!parsed?.data || !parsed?.mimeType) {
      throw new Error("Invalid IPFS payload format.");
    }

    return {
      filename: parsed.filename || `${cid}.bin`,
      mimeType: parsed.mimeType,
      buffer: Buffer.from(parsed.data, "base64"),
    };
  } catch (error) {
    throw normalizeIpfsError(error);
  }
}
