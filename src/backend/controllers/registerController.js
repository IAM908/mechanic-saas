import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import pool from '../db/database.js'
import bcrypt from 'bcrypt'

const generateCustomerCode = () => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `MEC-${randomPart}`
}

export const registerCustomer = async (req, res) => {
  const { name, email, password } = req.body

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return res.status(400).json({
      message: 'Nombre, correo y contraseña de al menos 8 caracteres son obligatorios'
    })
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      message: 'La contraseña supera el límite permitido'
    })
  }

  try {
    const normalizedEmail = email.trim().toLowerCase()

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [normalizedEmail]
    )

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        message: 'Este correo ya está registrado'
      })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const customerCode = generateCustomerCode()

    const result = await pool.query(
      `INSERT INTO users (business_id, name, email, password_hash, role, customer_code, is_active)
       VALUES (NULL, $1, $2, $3, 'customer', $4, TRUE)
       RETURNING id, business_id, name, email, role, customer_code`,
      [name.trim(), normalizedEmail, passwordHash, customerCode]
    )

    const user = result.rows[0]

    const token = jwt.sign(
      {
        id: user.id,
        business_id: user.business_id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    )

    return res.status(201).json({
      message: 'Cuenta de cliente creada correctamente',
      token,
      user
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'El correo o código ya existe, intenta nuevamente'
      })
    }

    console.error('Error al registrar cliente:', error)
    return res.status(500).json({
      message: 'Error interno del servidor'
    })
  }
}


export const register = async (req, res) => {
    const { business_name, business_phone, name, email, password } = req.body
    const cleanBusinessPhone =
        typeof business_phone === 'string'
            ? business_phone.replace(/\D/g, '')
            : ''

    if (
        typeof business_name !== 'string' ||
        !business_name.trim() ||
        cleanBusinessPhone.length < 10 ||
        cleanBusinessPhone.length > 15 ||
        typeof name !== 'string' ||
        !name.trim() ||
        typeof email !== 'string' ||
        !email.trim() ||
        typeof password !== 'string' ||
        password.length < 8
    ) {
        return res.status(400).json({
            message: 'Completa todos los campos, incluye un número móvil con WhatsApp válido (10 a 15 dígitos) y una contraseña de al menos 8 caracteres'
        })
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({
            message: 'La contraseña supera el límite permitido'
        })
    }

    let client
    let transactionStarted = false

    try {
        client = await pool.connect()

        await client.query('BEGIN')
        transactionStarted = true

        const normalizedEmail = email.trim().toLowerCase()

        const existingUser = await client.query(
            'SELECT id FROM users WHERE email = $1',
            [normalizedEmail]
        )

        if (existingUser.rows.length > 0) {
            await client.query('ROLLBACK')
            transactionStarted = false

            return res.status(409).json({
                message: 'Este correo ya está registrado'
            })
        }

        const businessResult = await client.query(
            `INSERT INTO businesses (name, phone)
             VALUES ($1, $2)
             RETURNING id`,
            [business_name.trim(), cleanBusinessPhone]
        )

        const businessId = businessResult.rows[0].id

        const passwordHash = await bcrypt.hash(password, 10)

        const userResult = await client.query(
            `INSERT INTO users
                (business_id, name, email, password_hash, role)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, business_id, name, email, role`,
            [
                businessId,
                name.trim(),
                normalizedEmail,
                passwordHash,
                'owner'
            ]
        )

        await client.query('COMMIT')
        transactionStarted = false

        return res.status(201).json({
            message: 'Taller registrado correctamente',
            user: userResult.rows[0]
        })

    } catch (error) {
        if (transactionStarted) {
            try {
                await client.query('ROLLBACK')
            } catch (rollbackError) {
                console.error('Error al revertir transacción:', rollbackError)
            }
        }

        console.error('Error al registrar taller:', error)

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Este correo ya está registrado'
            })
        }

        return res.status(500).json({
            message: 'Error interno del servidor'
        })

    } finally {
        if (client) {
            client.release()
        }
    }
}