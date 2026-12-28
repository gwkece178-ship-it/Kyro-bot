
export const config = {
  maxDuration: 60
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Gunakan POST"
    });
  }

  try {
    const token = process.env.REPLICATE_API_TOKEN;

    if (!token) {
      return res.status(500).json({
        error: "REPLICATE_API_TOKEN belum dipasang di Vercel"
      });
    }

    const image = req.body?.image;

    if (
      typeof image !== "string" ||
      !image.startsWith("data:image/")
    ) {
      return res.status(400).json({
        error: "Foto tidak valid. Kirim foto dalam format gambar."
      });
    }

    if (image.length > 4_000_000) {
      return res.status(413).json({
        error: "Ukuran foto terlalu besar. Coba foto yang lebih kecil."
      });
    }

    let response = await fetch(
      "https://api.replicate.com/v1/models/nightmareai/real-esrgan/predictions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
          "Prefer": "wait=30"
        },
        body: JSON.stringify({
          input: {
            image,
            scale: 2,
            face_enhance: false
          }
        })
      }
    );

    let data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.detail || data.error || "Gagal mengirim foto ke AI"
      });
    }

    const deadline = Date.now() + 45000;

    while (
      data.status === "starting" ||
      data.status === "processing"
    ) {
      if (Date.now() >= deadline) {
        return res.status(504).json({
          error: "Proses AI terlalu lama. Silakan coba lagi nanti."
        });
      }

      await new Promise(resolve => setTimeout(resolve, 2000));

      response = await fetch(data.urls.get, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      data = await response.json();

      if (!response.ok) {
        return res.status(502).json({
          error: "Gagal mengambil hasil proses AI."
        });
      }
    }

    if (data.status !== "succeeded") {
      return res.status(500).json({
        error: data.error || "AI gagal memproses foto."
      });
    }

    const output = Array.isArray(data.output)
      ? data.output[0]
      : data.output;

    if (!output || typeof output !== "string") {
      return res.status(500).json({
        error: "Hasil foto HD tidak ditemukan."
      });
    }

    return res.status(200).json({
      success: true,
      output
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Terjadi kesalahan server."
    });
  }
}
