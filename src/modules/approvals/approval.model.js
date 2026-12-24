import mongoose from 'mongoose';
import { money } from '../../utils/money.js';
const { Schema } = mongoose;
const approvalSchema = new Schema(
    {
        type: { type: String, required: true }, // PURCHASE_REQUEST, EXPENSE...
        refId: { type: Schema.Types.ObjectId, required: true },
        summary: { type: String, required: true },
        amount: money,
        requiredPermission: { type: String, required: true }, // kaun approve kar sakta hai
        status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
        requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        decidedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        decidedAt: Date,
        reason: String, // reject karne ki wajah
        // Approval history: har step ka record
        history: [
            {
                status: String,
                by: { type: Schema.Types.ObjectId, ref: 'User' },
                at: { type: Date, default: Date.now },
                note: String,
                _id: false,
            },
        ],
    },
    { timestamps: true }
);
export const Approval = mongoose.model('Approval', approvalSchema);