import { Router } from 'express';
import { Notification } from './notification.model.js';
import { authenticate } from '../../middleware/authenticate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ok } from '../../utils/respond.js';
import { parsePage, paged } from '../../utils/query.js';
const router = Router();
router.use(authenticate); // notifications sirf apni hoti hain, alag permission nahi chahiye
// GET /api/notifications?unread=true
router.get('/', asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePage(req.query);
    const filter = { user: req.user._id };
    if (req.query.unread === 'true') filter.isRead = false;
    const [items, total] = await Promise.all([
        Notification.find(filter).sort('-createdAt').skip(skip).limit(limit),
        Notification.countDocuments(filter),
    ]);
    paged(res, items, total, page, limit);
}));
router.get('/unread-count', asyncHandler(async (req, res) => {
    ok(res, { count: await Notification.countDocuments({ user: req.user._id, isRead: false }) });
}));
router.patch('/read-all', asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    ok(res, null, 'Sab read mark ho gaye');
}));
router.patch('/:id/read', asyncHandler(async (req, res) => {
    const n = await Notification.findOneAndUpdate(
        { _id: req.params.id, user: req.user._id },
        { isRead: true },
        { new: true }
    );
    if (!n) throw new ApiError(404, 'Notification nahi mili');
    ok(res, n);
}));
export const path = '/notifications';
export default router;
