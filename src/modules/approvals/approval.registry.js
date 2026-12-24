const handlers = {};
export function registerApprovalHandler(type, { permission, onApproved, onRejected }) {
    handlers[type] = { permission, onApproved, onRejected };
}
export const getApprovalHandler = (type) => handlers[type];