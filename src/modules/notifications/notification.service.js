import { Notification } from './notification.model.js';
import { User } from '../users/user.model.js';
export async function notifyUser(userId, { type = 'info', title, message = '', refModel, refId }) {
    return Notification.create({ user: userId, type, title, message, refModel, refId });
}
// Kisi bhi role wale sab active users ko bhejo
export async function notifyRoles(roles, payload) {
    const users = await User.find({ role: { $in: roles }, isActive: true }).select('_id');
    if (!users.length) return [];
    return Notification.insertMany(
        users.map((u) => ({ user: u._id, type: 'info', message: '', ...payload }))
    );
}