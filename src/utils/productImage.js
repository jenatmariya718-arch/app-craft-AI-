export const getProductImage = product => {
  const productName = product?.name || 'product';
  const category = product?.category || 'store item';
  const prompt = `accurate photorealistic ecommerce product photo of exactly ${productName}, ${category}, the named product must be clearly visible, one item only, centered, clean white studio background, no text, no logo`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=640&nologo=true&seed=${encodeURIComponent(productName)}`;
};

export const getProductImageFallback = product => {
  return getProductImagePlaceholder(product);
};

export const getProductImagePlaceholder = product => {
  const label = (product?.name || 'Product').slice(0, 24);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="#f1f5f9"/><circle cx="320" cy="250" r="110" fill="#cbd5e1"/><path d="M190 500c18-100 75-150 130-150s112 50 130 150" fill="#94a3b8"/><text x="320" y="575" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="#475569">${label.replace(/[<&>]/g, '')}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};
