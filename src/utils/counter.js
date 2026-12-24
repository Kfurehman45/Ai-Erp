import mongoose from 'mongoose';
const counterSchema = new mongoose.Schema({
    key: { type: String, unique: true },
    seq: { type: Number, default: 0 },
});
const Counter = mongoose.model('Counter', counterSchema);
// nextNumber('PR') -> "PR-00001", "PR-00002"...
// findOneAndUpdate + $inc atomic hai: do log ek saath maangen to bhi alag number milega
export async function nextNumber(prefix) {
    const c = await Counter.findOneAndUpdate(
        { key: prefix },
        { $inc: { seq: 1 } },
        { upsert: true, new: true }
    );
    return `${prefix}-${String(c.seq).padStart(5, '0')}`;
}
