const form = document.getElementById("upload-form");
const fileInput = document.getElementById("image");
const result = document.getElementById("result");
const preview = document.getElementById("preview");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = fileInput.files?.[0];

  if (!file) {
    result.textContent = "Please choose an image first.";
    return;
  }

  const data = new FormData();
  data.append("image", file);

  result.textContent = "Uploading image to IPFS...";
  preview.hidden = true;

  try {
    const response = await fetch("/api/images", {
      method: "POST",
      body: data,
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "Upload failed.");
    }

    result.innerHTML = [
      `<strong>CID:</strong> ${payload.cid}`,
      `<code>Gateway URL: ${payload.gatewayUrl}</code>`,
      `<code>API URL: ${payload.apiDownloadUrl}</code>`,
    ].join("");

    preview.src = payload.apiDownloadUrl;
    preview.hidden = false;
  } catch (error) {
    result.textContent = error.message;
    preview.hidden = true;
  }
});
