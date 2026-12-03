import express from 'express'

import { login } from '../controllers/authController.js'
import { register, registerCustomer } from '../controllers/registerController.js'

const router = express.Router()

router.post('/login', login)
router.post('/register', register)
router.post('/register-customer', registerCustomer)

export default router