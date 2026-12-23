import express from 'express';
import { sendCustomerEnquiry } from '../controllers/contactController.js';

const router = express.Router();

router.post('/', sendCustomerEnquiry);

export default router;
