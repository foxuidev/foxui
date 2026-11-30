// Sayt va MCP App uçun bitta pasportdan variant sahnalari.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function variantlar(meta) {
  const kartalar = [];
  for (const [oq, o] of Object.entries(meta?.options || {})) {
    const values = (o.values || []).filter(v => v.ai || v.qulf);
    if (values.length < 2) continue;
    kartalar.push({
      oq, attr: o.attr, default: o.default,
      values: values.map(({ value, nom, farq, ai, demo, pro, qulf }) => ({
        value, nom, farq, ...(pro ? { pro: true } : {}),
        ...(qulf ? { qulf: true } : { ai, html: demo || o.sahna.replace(/\sdata-karta(?=[\s>])/g, value === o.default ? '' : ` ${o.attr}="${esc(value)}"`) }),
      })),
    });
  }
  return kartalar;
}

export function bepulVariantPasport(meta) {
  return { ...meta, options: Object.fromEntries(Object.entries(meta.options || {}).map(([key, axis]) => [
    key, { ...axis, values: axis.values.map(v => v.pro === true
      ? { value: v.value, nom: v.nom, farq: v.farq, pro: true, qulf: true }
      : v) }
  ])) };
}
