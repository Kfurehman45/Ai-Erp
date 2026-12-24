import { ApiError } from '../../utils/ApiError.js';
import { can, rolesWithPermission } from '../../config/permissions.js';
import { Approval } from './approval.model.js';
import { getApprovalHandler } from './approval.registry.js';
import { notifyRoles, notifyUser } from '../notifications/notification.service.js';
// Koi bhi module is function se approval maangta hai
export async function requestApproval({ type, refId, summary, amount = 0, requestedBy }) {
    const handler = getApprovalHandler(type);
    if (!handler) throw new ApiError(500, `Approval handler register nahi hai: ${type}`);
    const approval = await Approval.create({
        type, refId, summary, amount, requestedBy,
        requiredPermission: handler.permission,
        history: [{ status: 'pending', by: requestedBy, note: 'Approval maangi gayi' }],
    });
    await notifyRoles(rolesWithPermission(handler.permission), {
        type: 'approval',
        title: 'Approval chahiye',
        message: summary,
        refModel: 'Approval',
        refId: approval._id,
    });
    return approval;
}
export async function decideApproval({ approvalId, user, decision, reason }) {
    const approval = await Approval.findById(approvalId);
    if (!approval) throw new ApiError(404, 'Approval nahi mili');
    if (approval.status !== 'pending') throw new ApiError(400, `Ye pehle hi ${approval.status} ho chuki hai`);
    if (!can(user.role, approval.requiredPermission)) {
        throw new ApiError(403, `Aap approve nahi kar sakte (${approval.requiredPermission} chahiye)`);
    }
    // Apni request khud approve nahi (sirf super admin ko test ke liye chhoot)
    if (String(approval.requestedBy) === String(user._id) && user.role !== 'super_admin') {
        throw new ApiError(403, 'Apni khud ki request approve/reject nahi kar sakte');
    }
    if (decision === 'rejected' && !reason) throw new ApiError(400, 'Reject karne ki wajah (reason) likho');
    approval.status = decision;
    approval.decidedBy = user._id;
    approval.decidedAt = new Date();
    approval.reason = reason;
    approval.history.push({ status: decision, by: user._id, note: reason || '' });
    await approval.save();
    const handler = getApprovalHandler(approval.type);
    if (decision === 'approved') await handler.onApproved(approval);
    else await handler.onRejected(approval);
    await notifyUser(approval.requestedBy, {
        type: 'approval',
        title: `Request ${decision}`,
        message: approval.summary + (reason ? ` - ${reason}` : ''),
        refModel: 'Approval',
        refId: approval._id,
    });
    return approval;
}