const crypto = require('crypto');

function verifyHmac(query, apiSecret) {
  const { hmac, signature, ...params } = query; // shopify sends hmac
  const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');

  const generated = crypto.createHmac('sha256', apiSecret).update(sorted).digest('hex');

  // timing-safe compare
  const bufferA = Buffer.from(generated, 'utf8');
  const bufferB = Buffer.from(hmac || '', 'utf8');
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}

module.exports = verifyHmac;