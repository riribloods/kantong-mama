export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { prompt } = await req.json();

    const response = await fetch(
      "https://api-inference.huggingface.co/models/Lykon/dreamshaper-8",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            negative_prompt: "ugly, blurry, low quality, deformed, nsfw, violence",
            num_inference_steps: 25,
            guidance_scale: 7.5,
            width: 512,
            height: 512,
          },
        }),
      }
    );

    if (!response.ok) {
      const err = await response.text();
      // Model mungkin sedang loading (cold start), tunggu dan coba lagi
      if (response.status === 503) {
        return new Response(JSON.stringify({ error: "Model sedang loading, coba lagi dalam 20 detik" }), {
          status: 503, headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error(`HF error: ${err}`);
    }

    const imageBuffer = await response.arrayBuffer();
    return new Response(imageBuffer, {
      status: 200,
      headers: { "Content-Type": "image/jpeg" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const config = { path: "/api/imagine" };
