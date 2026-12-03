import mongoose from 'mongoose';

const storeSchema = new mongoose.Schema(
  {
    storeName: { type: String, required: true, trim: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    brand: { type: String, trim: true }, // primary brand this store stocks
    address: { type: String, required: true },
    area: { type: String, required: true }, // e.g. Koramangala
    city: { type: String, required: true, default: 'Bengaluru' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    phone: { type: String },
    openingHours: { type: String, default: '10:00 AM - 9:00 PM' },
    rating: { type: Number, default: 4.2, min: 0, max: 5 },
    visitsCount: { type: Number, default: 0 }, // for analytics
  },
  { timestamps: true }
);

storeSchema.index({ city: 1, area: 1 });

export default mongoose.model('Store', storeSchema);
