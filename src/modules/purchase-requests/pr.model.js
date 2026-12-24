import mongoose from 'mongoose';
import { qty } from '../../utils/money.js';
const { Schema } = mongoose;
const purchaseRequestSchema = new Schema(
    {
        number: { type: String, unique: true },
        warehouse: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true }, // maal kahan chahiye
        items: [
            {
                product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
                qty,
                _id: false,
            },
        ],
        // draft -> pending (approval ke liye gaya) -> approved/rejected -> converted (PO ban gaya)
        status: {
            type: String,
            enum: ['draft', 'pending', 'approved', 'rejected', 'converted', 'cancelled'],
            default: 'draft',
        },
        source: { type: String, enum: ['manual', 'ai'], default: 'manual' }, // AI ne banaya ya insaan ne
        note: String,
        rejectionReason: String,
        approval: { type: Schema.Types.ObjectId, ref: 'Approval' },
        requestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);
export const PurchaseRequest = mongoose.model('PurchaseRequest', purchaseRequestSchema);