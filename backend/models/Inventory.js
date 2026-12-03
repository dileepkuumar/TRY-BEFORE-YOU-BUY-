import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    size: { type: String, required: true },
    color: { type: String, required: true },
    stock: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true }
);

// One inventory row per store/product/size/color combination
inventorySchema.index({ storeId: 1, productId: 1, size: 1, color: 1 }, { unique: true });
inventorySchema.index({ productId: 1 });

export default mongoose.model('Inventory', inventorySchema);
