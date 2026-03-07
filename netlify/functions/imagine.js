export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { prompt } = await req.json();
    console.log("Prompt received:", prompt);
    console.log("HF Key exists:", !!process.env.HF_API_KEY);

    const response = await fetch(
      "https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-2-1",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            negative_prompt: "ugly, blurry, low quality, deformed, nsfw",
            num_inference_steps: 20,
            guidance_scale: 7.5,
          },
        }),
      }
    );

    console.log("HF response status:", response.status);

    if (!response.ok) {
      const err = await response.text();
      console.log("HF error body:", err);
      throw new Error(`Status ${response.status}: ${err}`);
    }

    const imageBuffer = await response.arrayBuffer();
    console.log("Image size:", imageBuffer.byteLength);

    return new Response(imageBuffer, {
      status: 200,
      headers: { "Content-Type": "image/jpeg" },
    });

  } catch (err) {
    console.log("Caught error:", err.message);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};

export const config = { path: "/api/imagine" };
```

---

Setelah save, push:
```
git add .
git commit -m "add debug logging"
git push