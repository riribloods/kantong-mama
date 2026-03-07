exports.handler = async function(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  try {
    const { prompt } = JSON.parse(event.body);

    console.log("API Key exists:", !!process.env.HF_API_KEY);
    console.log("Prompt:", prompt);

    const response = await fetch(
      "https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-2-1",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: prompt }),
      }
    );

    console.log("Response status:", response.status);
    console.log("Response type:", response.headers.get("content-type"));

    if (!response.ok) {
      const err = await response.text();
      console.log("Error body:", err);
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: `HF Error ${response.status}: ${err}` }),
      };
    }

    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    console.log("Image bytes:", buffer.byteLength);

    return {
      statusCode: 200,
      headers: { "Content-Type": "image/jpeg" },
      body: base64,
      isBase64Encoded: true,
    };

  } catch (err) {
    console.log("Exception:", err.message);
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message }),
    };
  }
};
```

---

Push:
```
cd C:\MyApps\kantong-mama
git add .
git commit -m "debug imagine"
git push