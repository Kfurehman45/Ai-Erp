import { Router } from 'express';
import { Approval } from './approval.model.js';
import { decideApproval } from './approval.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ok } from '../../utils/respond.js';
import { can } from '../../config/permissions.js';
const router = Router();
router.use(authenticate);
// GET /api/approvals?status=pending -> jo main approve kar sakta hoon
// GET /api/approvals?mine=true -> jo maine maangi hain
router.get('/', asyncHandler(async (req, res) => {
    const filter = {};
    if (typeof req.query.status === 'string') filter.status = req.query.status;
    if (req.query.mine === 'true') {
        filter.requestedBy = req.user._id;
        return ok(res, await Approval.find(filter).sort('-createdAt').limit(100));
    }
    const all = await Approval.find(filter).sort('-createdAt').limit(200).populate('requestedBy', 'name role');
    ok(res, all.filter((a) => can(req.user.role, a.requiredPermission)));
}));
router.get('/:id', asyncHandler(async (req, res) => {
    const approval = await Approval.findById(req.params.id)
        .populate('requestedBy', 'name role')
        .populate('history.by', 'name');
    if (!approval) throw new ApiError(404, 'Approval nahi mili');
    ok(res, approval);
}));
router.post('/:id/approve', asyncHandler(async (req, res) => {
    const a = await decideApproval({ approvalId: req.params.id, user: req.user, decision: 'approved' });
    ok(res, a, 'Approve ho gaya');
}));
router.post('/:id/reject', asyncHandler(async (req, res) => {
    const a = await decideApproval({
        approvalId: req.params.id, user: req.user, decision: 'rejected', reason: req.body.reason,
    });
    ok(res, a, 'Reject ho gaya');
}));
export const path = '/approvals';
export default router;
