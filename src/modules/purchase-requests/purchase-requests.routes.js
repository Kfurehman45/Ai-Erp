import { Router } from 'express';
import { PurchaseRequest } from './pr.model.js';
import { createDraftRequest, checkItems } from './pr.service.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ok, created } from '../../utils/respond.js';
import { need } from '../../utils/validate.js';
import { parsePage, paged } from '../../utils/query.js';
import { registerApprovalHandler } from '../approvals/approval.registry.js';
import { requestApproval } from '../approvals/approval.service.js';
// Approval ka result aane par kya karna hai - approvals module ko batao
registerApprovalHandler('PURCHASE_REQUEST', {
    permission: 'purchase.approve',
    onApproved: (a) => PurchaseRequest.findByIdAndUpdate(a.refId, { status: 'approved' }),
    onRejected: (a) =>
        PurchaseRequest.findByIdAndUpdate(a.refId, { status: 'rejected', rejectionReason: a.reason }),
});
const router = Router();
router.use(authenticate);
const populate = [
    { path: 'items.product', select: 'name sku' },
    { path: 'warehouse', select: 'name' },
    { path: 'requestedBy', select: 'name' },
];
router.get('/', authorize('purchase.read'), asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePage(req.query);
    const filter = {};
    for (const f of ['status', 'source', 'warehouse']) {
        if (typeof req.query[f] === 'string') filter[f] = req.query[f];
    }
    const [items, total] = await Promise.all([
        PurchaseRequest.find(filter).populate(populate).sort('-createdAt').skip(skip).limit(limit),
        PurchaseRequest.countDocuments(filter),
    ]);
    paged(res, items, total, page, limit);
}));
router.get('/:id', authorize('purchase.read'), asyncHandler(async (req, res) => {
    const pr = await PurchaseRequest.findById(req.params.id).populate(populate);
    if (!pr) throw new ApiError(404, 'Purchase request nahi mili');
    ok(res, pr);
}));
// id', authorize('purchase.read'), asyncHandler(async (req, res) => {
// const pr = await PurchaseRequest.findById(req.params.id).populate(populate);
// if (!pr) throw new ApiError(404, 'Purchase request nahi mili');
// ok(res, pr);
// }));
// POST /api/purchase-requests body: { warehouse, items: [{product, qty}], note }
router.post('/', authorize('purchase.write'), asyncHandler(async (req, res) => {
    need(req.body, ['warehouse', 'items']);
    const pr = await createDraftRequest({ ...req.body, userId: req.user._id });
    created(res, pr, 'Draft purchase request ban gayi');
}));
// PATCH: sirf draft me items badal sakte hain
router.patch('/:id', authorize('purchase.write'), asyncHandler(async (req, res) => {
    const pr = await PurchaseRequest.findById(req.params.id);
    if (!pr) throw new ApiError(404, 'Purchase request nahi mili');
    if (pr.status !== 'draft') throw new ApiError(400, 'Sirf draft edit ho sakti hai');
    if (req.body.items) {
        await checkItems(req.body.items);
        pr.items = req.body.items.map((i) => ({ product: i.product, qty: i.qty }));
    }
    if (req.body.note !== undefined) pr.note = req.body.note;
    await pr.save();
    ok(res, pr, 'Update ho gaya');
}));
// POST /api/purchase-requests/:id/submit -> approval ke liye bhejo
router.post('/:id/submit', authorize('purchase.write'), asyncHandler(async (req, res) => {
    const pr = await PurchaseRequest.findById(req.params.id);
    if (!pr) throw new ApiError(404, 'Purchase request nahi mili');
    if (pr.status !== 'draft') throw new ApiError(400, 'Sirf draft submit hoti hai');
    const approval = await requestApproval({
        type: 'PURCHASE_REQUEST',
        refId: pr._id,
        summary: `Purchase request ${pr.number} (${pr.items.length} items)`,
        requestedBy: req.user._id,
    });
    pr.status = 'pending';
    pr.approval = approval._id;
    await pr.save();
    ok(res, pr, 'Approval ke liye bhej di');
}));
router.post('/:id/cancel', authorize('purchase.write'), asyncHandler(async (req, res) => {
    const pr = await PurchaseRequest.findById(req.params.id);
    if (!pr) throw new ApiError(404, 'Purchase request nahi mili');
    if (['converted', 'cancelled'].includes(pr.status)) throw new ApiError(400, `Ab cancel nahi ho sakti (${pr.status})`
    );
    pr.status = 'cancelled';
    await pr.save();
    ok(res, pr, 'Cancel ho gayi');
}));
export const path = '/purchase-requests';
export default router;