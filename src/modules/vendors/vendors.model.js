import mongoose from 'mongoose';
const vendorSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        contactPerson: String,
        email: { type: String, lowercase: true, trim: true },
        phone: String,
        address: String,
        city: String,
        paymentTermsDays: { type: Number, default: 0, min: 0 }, // kitne din me payment
        notes: String,
        isActive: { type: Boolean, default: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);
export const Vendor = mongoose.model('Vendor', vendorSchema);
