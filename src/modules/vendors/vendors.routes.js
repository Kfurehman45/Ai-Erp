import { Router } from 'express';
import { createCrud, mountCrud } from '../../utils/crud.js';
import { Vendor } from './vendors.model.js';
const router = Router();
mountCrud(router, '', createCrud(Vendor, {
    writeFields: ['name', 'contactPerson', 'email', 'phone', 'address', 'city', 'paymentTermsDays', 'notes', 'isActive']
    ,
    required: ['name'],
    searchFields: ['name', 'contactPerson', 'phone', 'email'],
}), { read: 'vendors.read', write: 'vendors.write' });
export const path = '/vendors';
export default router;