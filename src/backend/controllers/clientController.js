import pool from '../db/database.js'



export const getClients = async (req, res) => {
  try {
    const businessId = req.user.business_id

    const result = await pool.query(
      `SELECT id, business_id, name, plate, phone, user_id, created_at
       FROM customers
       WHERE business_id = $1
       ORDER BY created_at DESC`,
      [businessId]
    )

    return res.status(200).json({
      success: true,
      data: result.rows
    })
  } catch (error) {
    console.error('Error al obtener clientes:', error)
    return res.status(500).json({
      success: false,
      message: 'Error al obtener clientes.'
    })
  }
}

export const lookupCustomerByCode = async (req, res) => {
  try {
    const code = req.params.code?.trim().toUpperCase()

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Debes indicar un código de cliente.'
      })
    }

    const result = await pool.query(
      `SELECT id, name, email, customer_code
       FROM users
       WHERE customer_code = $1 AND role = 'customer' AND is_active = TRUE`,
      [code]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No existe ningún cliente activo con ese código.'
      })
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0]
    })
  } catch (error) {
    console.error('Error al buscar cliente por código:', error)
    return res.status(500).json({
      success: false,
      message: 'Error al buscar el código de cliente.'
    })
  }
}

export const createClient = async (req, res) => {
  try {
    const businessId = req.user.business_id
    const { name, plate, phone, customer_code } = req.body

    const normalizedPlate = typeof plate === 'string' ? plate.trim().toUpperCase() : ''
    const normalizedCode = typeof customer_code === 'string' ? customer_code.trim().toUpperCase() : ''
    const cleanPhone = typeof phone === 'string' ? phone.replace(/\D/g, '') : ''

    if (!normalizedPlate) {
      return res.status(400).json({
        success: false,
        message: 'La matrícula del vehículo es obligatoria.'
      })
    }

    let linkedUserId = null
    let finalName = typeof name === 'string' ? name.trim() : ''
    let finalPhone = cleanPhone || null

    if (normalizedCode) {
      const userResult = await pool.query(
        `SELECT id, name
         FROM users
         WHERE customer_code = $1 AND role = 'customer' AND is_active = TRUE`,
        [normalizedCode]
      )

      if (userResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'El código de cliente no existe o está inactivo.'
        })
      }

      const linkedUser = userResult.rows[0]
      linkedUserId = linkedUser.id

      const duplicateCheck = await pool.query(
        `SELECT id
         FROM customers
         WHERE business_id = $1 AND user_id = $2`,
        [businessId, linkedUserId]
      )

      if (duplicateCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Este cliente ya está registrado en tu taller. Selecciónalo en "Cliente registrado".'
        })
      }

      finalName = finalName || linkedUser.name
    } else {
      if (!finalName) {
        return res.status(400).json({
          success: false,
          message: 'El nombre del cliente es obligatorio.'
        })
      }

      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        return res.status(400).json({
          success: false,
          message: 'Para clientes sin código único, el número de WhatsApp válido (10 a 15 dígitos) es obligatorio.'
        })
      }
    }

    const result = await pool.query(
      `INSERT INTO customers (business_id, name, plate, phone, user_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, business_id, name, plate, phone, user_id, created_at`,
      [businessId, finalName, normalizedPlate, finalPhone, linkedUserId]
    )

    return res.status(201).json({
      success: true,
      data: result.rows[0]
    })
  } catch (error) {
    console.error('Error al crear cliente:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno al registrar el cliente.'
    })
  }
}

export const getClientsId = async (req, res) => {
    try {
        const businessId = req.user.business_id
        const { id } = req.params

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: 'El ID es invalido'
            })
        }


        const result = await pool.query(
            `SELECT id, name, plate, phone, created_at FROM customers WHERE id = $1 AND business_id = $2`,
            [id, businessId]
        )

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cliente no encontrado'
            })
        }

        return res.status(200).json({
            success: true,
            data: result.rows[0]
        })
    } catch (error) {
        console.error('Error al conseguir cliente', error)

        return res.status(500).json({
            success: false,
            message: 'Error al obtener cliente'
        })
    }
}


export default { getClients, getClientsId, createClient, lookupCustomerByCode }