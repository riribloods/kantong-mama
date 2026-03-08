exports.handler = async function(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  try {
    const { prompt } = JSON.parse(event.body);

    // Step 1: Translate ke English via Groq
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
            content: "Translate the image description to English for anime image generation. Be specific about gender if mentioned. Return ONLY the translated prompt, nothing else."
          },
          { role: "user", content: prompt }
        ],
      }),
    });

    const td = await translateRes.json();
    const engPrompt = td.choices?.[0]?.message?.content?.trim() || prompt;

    // Step 2: Generate via Pollinations (gratis, tanpa API key)
    const encodedPrompt = encodeURIComponent(engPrompt + ", anime style, high quality");
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&nologo=true`;

    const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 25000);
const imageRes = await fetch(imageUrl, { signal: controller.signal });
clearTimeout(timeout);
    if (!imageRes.ok) throw new Error("Gagal generate gambar");

    const buffer = await imageRes.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");

    return {
      statusCode: 200,
      headers: { "Content-Type": "image/jpeg" },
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
