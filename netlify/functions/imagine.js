exports.handler = async function(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  try {
    const { prompt } = JSON.parse(event.body);

    // Step 1: Translate prompt ke English via Groq
    const translateRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 200,
        messages: [
          {
            role: "system",
            content: "You are a prompt translator for image generation. Translate the user's image description to English. Be very specific about gender - if user says 'pria/laki-laki/cowok' use 'handsome man, male character, masculine'. If user says 'wanita/perempuan/cewek' use 'beautiful woman, female character'. Make the prompt detailed and vivid. Return ONLY the translated prompt, nothing else."
          },
          {
            role: "user",
            content: prompt
          }
        ],
      }),
    });

    const translateData = await translateRes.json();
    const englishPrompt = translateData.choices?.[0]?.message?.content?.trim() || prompt;

    console.log("English prompt:", englishPrompt);

    // Step 2: Generate image dengan prompt English
    const response = await fetch(
      "https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-xl-base-1.0",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: englishPrompt,
          parameters: {
            negative_prompt: "ugly, blurry, low quality, deformed, nsfw, text, watermark",
            num_inference_steps: 25,
            guidance_scale: 8,
          },
        }),
      }
    );

    const contentType = response.headers.get("content-type") || "";

    if (!response.ok || contentType.includes("application/json")) {
      const err = await response.text();
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: `Error ${response.status}: ${err}` }),
      };
    }

    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");

    return {
      statusCode: 200,
      headers: { "Content-Type": "image/png" },
      body: base64,
      isBase64Encoded: true,
    };

  } catch (err) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message }),
    };
  }
};
