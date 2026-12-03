import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true }, // shirts, t-shirts, jeans, sneakers...
    gender: { type: String, enum: ['men', 'women', 'unisex'], default: 'unisex' },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    images: [{ type: String }],
    // Per-colour photo sets so switching the colour swatch on the product
    // page shows a photo that actually matches the selected colour, e.g.
    // { Black: ['url1', 'url2'], Green: ['url3'] }. Falls back to `images`
    // when a colour has no dedicated photos.
    colorImages: { type: Object, default: {} },
    colors: [{ type: String }], // available colours across stores
    sizes: [{ type: String }], // available sizes across stores
    searchCount: { type: Number, default: 0 }, // analytics: most searched
    reservedCount: { type: Number, default: 0 }, // analytics: most reserved
    // Who added this product to the shared catalogue. Used to scope
    // store_owner edit/delete rights so one owner can't modify or remove
    // another owner's catalogue listings. Null for originally-seeded data
    // (admin-managed).
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

// Text index to support keyword search across name/brand/category/description
productSchema.index({ name: 'text', brand: 'text', category: 'text', description: 'text' });

export default mongoose.model('Product', productSchema);
