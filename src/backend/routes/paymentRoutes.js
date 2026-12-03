import express from 'express'
import {
  getPaymentsByOrder,
  createPayment
} from '../controllers/paymentController.js'
import authenticate from '../middleware/authenticate.js'
import requireRoles from '../middleware/requireRoles.js'

const router = express.Router()

router.get(
  '/order/:workOrderId',
  authenticate,
  requireRoles('owner', 'admin', 'mechanic', 'customer'),
  getPaymentsByOrder
)

router.post(
  '/',
  authenticate,
  requireRoles('owner', 'admin'),
  createPayment
)

export default router