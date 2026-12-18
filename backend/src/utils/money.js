const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
function calculateTotals(items, discountPercent = 0, gstPercent = 18) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('At least one order item is required.');
  const clean = items.map((item, i) => {
    const product_name = String(item.product_name || '').trim();
    const quantity = Number(item.quantity);
    const unit_price = Number(item.unit_price);
    if (!product_name || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unit_price) || unit_price < 0)
      throw new Error(`Invalid product details at line ${i + 1}.`);
    return { product_name, quantity, unit_price: round2(unit_price), line_total: round2(quantity * unit_price) };
  });
  const subtotal = round2(clean.reduce((sum, x) => sum + x.line_total, 0));
  const discount = Number(discountPercent);
  const gst = Number(gstPercent);
  if (!Number.isFinite(discount) || discount < 0 || discount > 100) throw new Error('Discount must be between 0 and 100%.');
  if (!Number.isFinite(gst) || gst < 0 || gst > 100) throw new Error('GST must be between 0 and 100%.');
  const discount_amount = round2(subtotal * discount / 100);
  const taxable = round2(subtotal - discount_amount);
  const gst_amount = round2(taxable * gst / 100);
  return { items: clean, subtotal, discount_percent: discount, discount_amount, gst_percent: gst, gst_amount, grand_total: round2(taxable + gst_amount) };
}
module.exports = { round2, calculateTotals };
