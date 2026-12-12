function response(status) {
  return Response.json({ accepted: status === 200 }, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return response(405);
    if (request.headers.get("Origin") !== "https://intres.fi") return response(403);
    if (request.headers.get("Content-Type") !== "application/json") return response(415);

    const size = Number(request.headers.get("Content-Length"));
    if (!size || size > 2048) return response(413);

    const { success } = await env.CONTACT_LIMIT.limit({
      key: request.headers.get("CF-Connecting-IP") || "unknown"
    });
    if (!success) return response(429);

    const data = await request.json().catch(() => null);
    if (typeof data?.email !== "string" || typeof data.phone !== "string") return response(400);
    const email = data.email.trim();
    const phone = data.phone.trim();
    if (!email && !phone) return response(400);
    if (email && (email.length > 254 || !/^[^\s@<>\x00-\x1f]+@[^\s@<>\x00-\x1f]+\.[^\s@<>\x00-\x1f]+$/.test(email))) {
      return response(400);
    }
    const digits = phone.replace(/\D/g, "");
    if (phone && (phone.length > 32 || !/^\+?[0-9 ().-]+$/.test(phone) || digits.length < 5 || digits.length > 15)) {
      return response(400);
    }

    const lines = ["Yhteydenottopyyntö sivulta intres.fi", ""];
    if (email) lines.push("Sähköposti: " + email);
    if (phone) lines.push("Puhelin: " + phone);
    try {
      await env.EMAIL.send({
        from: "office@contact.intres.fi",
        to: "helsinki@intres.fi",
        subject: "Intres – yhteydenottopyyntö",
        text: lines.join("\n"),
        ...(email && { replyTo: email })
      });
    } catch (error) {
      console.error("Email delivery failed", error.code || "unknown");
      return response(502);
    }
    return response(200);
  }
};
