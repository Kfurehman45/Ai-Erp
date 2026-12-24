import { ApiError } from '../../utils/ApiError.js';
import { nextNumber } from '../../utils/counter.js';
import { Product } from '../product/products.model.js';
import { Warehouse } from '../organization/organization.model.js';
import { PurchaseRequest } from './pr.model.js';
export async function checkItems(items) {
    if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Kam se kam ek item do');
    const ids = items.map((i) => i.product);
    if (new Set(ids.map(String)).size !== ids.length) throw new ApiError(400, 'Ek product do baar mat do');
    const found = await Product.countDocuments({ _id: { $in: ids }, isActive: true });
    if (found !== ids.length) throw new ApiError(400, 'Koi product mila nahi ya inactive hai');
}
// DRAFT banata hai. (Day 20 me AI bhi yahi function use karega - AI sirf draft bana sakta hai)
export async function createDraftRequest({ warehouse, items, note, source = 'manual', userId }) {
    if (!(await Warehouse.exists({ _id: warehouse }))) throw new ApiError(404, 'Warehouse nahi mila');
    await checkItems(items);
    return PurchaseRequest.create({
        number: await nextNumber('PR'),
        warehouse,
        items: items.map((i) => ({ product: i.product, qty: i.qty })),
        note,
        source,
        requestedBy: userId,
    });
}