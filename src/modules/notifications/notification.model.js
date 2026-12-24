import mongoose from 'mongoose';
const notificationSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        type: { type: String, default: 'info' }, // info, approval, low_stock, payment...
        title: { type: String, required: true },
        message: String,
        refModel: String, // kis cheez se judi hai (Approval, Product...)
        refId: mongoose.Schema.Types.ObjectId,
        isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
);
export const Notification = mongoose.model('Notification', notificationSchema);