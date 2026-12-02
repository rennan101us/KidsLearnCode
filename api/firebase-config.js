/**
 * Vercel Serverless Function: /api/firebase-config
 * Serve a configuração pública do Firebase Web SDK lendo FIREBASE_API_KEY das
 * Vercel Environment Variables (nenhuma API Key fica hardcoded no repositório Git).
 */

export default function handler(req, res) {
  const apiKey = process.env.FIREBASE_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: 'FIREBASE_API_KEY não configurada nas variáveis de ambiente do Vercel.'
    });
    return;
  }

  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
  res.status(200).json({
    apiKey,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || 'kidslearncode-f3a53.firebaseapp.com',
    projectId: process.env.FIREBASE_PROJECT_ID || 'kidslearncode-f3a53',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'kidslearncode-f3a53.firebasestorage.app',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '123006736235',
    appId: process.env.FIREBASE_APP_ID || '1:123006736235:web:cf958cd685392ad1fbde2e'
  });
}
