import { StockLevel } from './stock.model.js';
import { Product } from '../product/products.model.js';
import { Notification } from '../notifications/notification.model.js';
import { notifyRoles } from '../notifications/notification.service.js';
const ALERT_ROLES = ['inventory_manager', 'purchase_manager', 'branch_manager', 'super_admin'];
// Stock nikalne ke baad call hota hai: available <= minStock ho to alert bhejo
export async function alertIfLow(productId, warehouseId) {
    // Alert fail ho jaye to bhi stock ka kaam rukna nahi chahiye - isliye try/catch
    try {
        await checkAndNotify(productId, warehouseId);
    } catch (err) {
        console.error('Low stock alert fail:', err.message);
    }
}
async function checkAndNotify(productId, warehouseId) {
    const [product, level] = await Promise.all([
        Product.findById(productId),
        StockLevel.findOne({ product: productId, warehouse: warehouseId }),
    ]);
    if (!product || !level || product.minStock <= 0) return;
    const available = level.onHand - level.reserved;
    if (available > product.minStock) return;
    // Spam nahi: is product ka unread low-stock alert pehle se hai to dobara nahi
    const already = await Notification.exists({ type: 'low_stock', refId: product._id, isRead: false });
    if (already) return;
    await notifyRoles(ALERT_ROLES, {
        type: 'low_stock',
        title: `Low stock: ${product.name}`,
        message: `Available ${available}, minimum ${product.minStock}`,
        refModel: 'Product',
        refId: product._id,
    });
}
