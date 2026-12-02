/**
 * Vercel Serverless Function: /api/turn-credentials
 * Fornece servidores ICE (STUN + TURN) para conexões WebRTC P2P em redes restritivas
 * (escolas, Wi-Fi corporativo, 4G/5G com NAT simétrico).
 *
 * Suporta duas configurações via Vercel Environment Variables:
 * 1) Cloudflare Calls TURN (recomendado - gera credenciais efêmeras):
 *    - CLOUDFLARE_TURN_TOKEN_ID
 *    - CLOUDFLARE_TURN_API_TOKEN
 * 2) Servidor TURN genérico (Metered, Coturn, Twilio, etc.):
 *    - TURN_URLS (separados por vírgula, ex: "turn:a.relay.metered.ca:80,turns:a.relay.metered.ca:443")
 *    - TURN_USERNAME
 *    - TURN_CREDENTIAL
 */

const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' }
];

export default async function handler(req, res) {
  const iceServers = [...DEFAULT_STUN_SERVERS];
  let hasTurn = false;

  // 1. Cloudflare Calls TURN (credenciais efêmeras com TTL de 12h)
  const cfTokenId = process.env.CLOUDFLARE_TURN_TOKEN_ID;
  const cfApiToken = process.env.CLOUDFLARE_TURN_API_TOKEN;
  if (cfTokenId && cfApiToken) {
    try {
      const cfRes = await fetch(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(cfTokenId)}/credentials/generate-ice-servers`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfApiToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ttl: 43200 })
        }
      );
      if (cfRes.ok) {
        const cfData = await cfRes.json();
        const cfServers = Array.isArray(cfData?.iceServers)
          ? cfData.iceServers
          : (cfData?.iceServers ? [cfData.iceServers] : []);
        if (cfServers.length > 0) {
          iceServers.push(...cfServers);
          hasTurn = true;
        }
      }
    } catch (_) {}
  }

  // 2. TURN genérico via variáveis de ambiente (Coturn / Metered / etc.)
  const rawTurnUrls = process.env.TURN_URLS;
  const turnUsername = process.env.TURN_USERNAME;
  const turnCredential = process.env.TURN_CREDENTIAL;
  if (rawTurnUrls && turnUsername && turnCredential) {
    const urls = rawTurnUrls
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    if (urls.length > 0) {
      iceServers.push({
        urls,
        username: turnUsername,
        credential: turnCredential
      });
      hasTurn = true;
    }
  }

  res.setHeader('Cache-Control', 'private, max-age=300');
  res.status(200).json({
    iceServers,
    iceCandidatePoolSize: 6,
    hasTurn
  });
}
