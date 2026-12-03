import pool from '../db/database.js'

const validStatuses = [
  'pending',
  'assigned',
  'in_progress',
  'paused',
  'waiting_parts',
  'waiting_approval',
  'review',
  'completed',
  'cancelled'
]

const technicalStatuses = [
  'in_progress',
  'paused',
  'waiting_parts',
  'waiting_approval',
  'review',
  'completed'
]

const allowedTransitions = {
  pending: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: [
    'paused',
    'waiting_parts',
    'waiting_approval',
    'review',
    'cancelled'
  ],
  paused: ['in_progress', 'cancelled'],
  waiting_parts: ['in_progress', 'cancelled'],
  waiting_approval: ['in_progress', 'cancelled'],
  review: ['in_progress', 'completed'],
  completed: [],
  cancelled: []
}

const isValidId = (value) => /^\d+$/.test(String(value)) && Number(value) >= 1

const getSessionById = async (sessionId, businessId, dbClient = pool, lock = false) => {
  const lockClause = lock ? ' FOR UPDATE OF ws' : ''
  const result = await dbClient.query(
    `SELECT ws.*
     FROM work_sessions ws
     INNER JOIN work_orders wo
       ON wo.id = ws.work_order_id
     WHERE ws.id = $1
       AND wo.business_id = $2${lockClause}`,
    [Number(sessionId), businessId]
  )

  return result.rows[0]
}

const createWorkSession = async (req, res) => {
  try {
    const { work_order_id, description } = req.body
    const businessId = req.user.business_id

    if (!isValidId(work_order_id) || typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({
        message: 'Un ID de orden válido y una descripción son obligatorios.'
      })
    }

    const orderResult = await pool.query(
      `SELECT id, mechanic_id
       FROM work_orders
       WHERE id = $1
         AND business_id = $2`,
      [Number(work_order_id), businessId]
    )

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        message: 'La orden no existe en este taller.'
      })
    }

    const orderMechanicId = orderResult.rows[0].mechanic_id
    const initialStatus = orderMechanicId ? 'assigned' : 'pending'

    const result = await pool.query(
      `INSERT INTO work_sessions (
        work_order_id,
        mechanic_id,
        description,
        status,
        created_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, NOW(), NOW())
      RETURNING *`,
      [Number(work_order_id), orderMechanicId, description.trim(), initialStatus]
    )

    return res.status(201).json({
      message: 'Sesión creada correctamente.',
      session: result.rows[0]
    })
  } catch (error) {
    console.error('Error al crear la sesión:', error)

    return res.status(500).json({
      message: 'Error interno al crear la sesión.'
    })
  }
}

const getWorkSessions = async (req, res) => {
  try {
    const businessId = req.user.business_id
    const { work_order_id } = req.query

    if (work_order_id !== undefined && !isValidId(work_order_id)) {
      return res.status(400).json({
        message: 'El parámetro work_order_id no es válido.'
      })
    }

    const values = [businessId]

    let query = `
      SELECT ws.*
      FROM work_sessions ws
      INNER JOIN work_orders wo
        ON wo.id = ws.work_order_id
      WHERE wo.business_id = $1
    `

    if (work_order_id) {
      values.push(Number(work_order_id))
      query += ` AND ws.work_order_id = $${values.length}`
    }

    query += ' ORDER BY ws.created_at DESC'

    const result = await pool.query(query, values)

    return res.status(200).json({
      sessions: result.rows
    })
  } catch (error) {
    console.error('Error al listar las sesiones:', error)

    return res.status(500).json({
      message: 'Error interno al listar las sesiones.'
    })
  }
}

const getWorkSessionById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: 'El ID de la sesión no es válido.'
      })
    }

    const session = await getSessionById(
      req.params.id,
      req.user.business_id
    )

    if (!session) {
      return res.status(404).json({
        message: 'Sesión no encontrada.'
      })
    }

    return res.status(200).json({ session })
  } catch (error) {
    console.error('Error al consultar la sesión:', error)

    return res.status(500).json({
      message: 'Error interno al consultar la sesión.'
    })
  }
}

const updateWorkSession = async (req, res) => {
  const sessionId = req.params.id
  const businessId = req.user.business_id
  const { role, id: currentUserId } = req.user

  if (!isValidId(sessionId)) {
    return res.status(400).json({
      message: 'El ID de la sesión no es válido.'
    })
  }

  const { description, mechanic_id, status } = req.body

  if (status !== undefined && !validStatuses.includes(status)) {
    return res.status(400).json({
      message: 'Estado no válido.',
      validStatuses
    })
  }

  if (description !== undefined && (typeof description !== 'string' || !description.trim())) {
    return res.status(400).json({
      message: 'La descripción no puede estar vacía.'
    })
  }

  const client = await pool.connect()
  let transactionStarted = false

  try {
    await client.query('BEGIN')
    transactionStarted = true

    const session = await getSessionById(sessionId, businessId, client, true)

    if (!session) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({
        message: 'Sesión no encontrada.'
      })
    }

    if (session.status === 'completed' || session.status === 'cancelled') {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({
        message: 'La sesión ya terminó y no puede modificarse.'
      })
    }

    if (role === 'mechanic') {
      if (String(session.mechanic_id) !== String(currentUserId)) {
        await client.query('ROLLBACK')
        transactionStarted = false
        return res.status(403).json({
          message: 'Solo el mecánico asignado puede modificar esta sesión.'
        })
      }

      if (mechanic_id !== undefined) {
        await client.query('ROLLBACK')
        transactionStarted = false
        return res.status(403).json({
          message: 'No tienes permisos para reasignar mecánicos.'
        })
      }
    }

    if ((role === 'owner' || role === 'admin') && status !== undefined && technicalStatuses.includes(status)) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(403).json({
        message: 'Solo el mecánico asignado puede cambiar el estado técnico de la reparación.'
      })
    }

    if (
      status !== undefined &&
      status !== session.status &&
      !allowedTransitions[session.status].includes(status)
    ) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({
        message: `Transición no permitida: ${session.status} → ${status}.`,
        allowedNextStatuses: allowedTransitions[session.status]
      })
    }

    if (mechanic_id !== undefined && mechanic_id !== null) {
      if (!isValidId(mechanic_id)) {
        await client.query('ROLLBACK')
        transactionStarted = false
        return res.status(400).json({
          message: 'El identificador del mecánico no es válido.'
        })
      }

      const mechanicCheck = await client.query(
        `SELECT id
         FROM users
         WHERE id = $1 AND business_id = $2 AND role = 'mechanic' AND is_active = TRUE`,
        [Number(mechanic_id), businessId]
      )

      if (mechanicCheck.rows.length === 0) {
        await client.query('ROLLBACK')
        transactionStarted = false
        return res.status(400).json({
          message: 'El mecánico no pertenece a este taller o está inactivo.'
        })
      }
    }

    const nextMechanicId =
      mechanic_id !== undefined
        ? (mechanic_id === null ? null : Number(mechanic_id))
        : session.mechanic_id

    let nextStatus = status ?? session.status

    if (
      mechanic_id !== undefined &&
      mechanic_id !== null &&
      session.status === 'pending' &&
      status === undefined
    ) {
      nextStatus = 'assigned'
    }

    if (nextStatus === 'assigned' && !nextMechanicId) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({
        message: 'Debes asignar un mecánico para pasar a assigned.'
      })
    }

    if (
      nextStatus !== session.status &&
      !allowedTransitions[session.status].includes(nextStatus)
    ) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({
        message: `Transición no permitida: ${session.status} → ${nextStatus}.`,
        allowedNextStatuses: allowedTransitions[session.status]
      })
    }

    const fields = []
    const values = []

    const addField = (column, value) => {
      values.push(value)
      fields.push(`${column} = $${values.length}`)
    }

    if (description !== undefined) {
      addField('description', description.trim())
    }

    if (mechanic_id !== undefined) {
      addField('mechanic_id', nextMechanicId)
    }

    if (nextStatus !== session.status) {
      addField('status', nextStatus)
    }

    if (nextStatus === 'in_progress' && !session.started_at) {
      fields.push('started_at = NOW()')
    }

    if (nextStatus === 'completed' || nextStatus === 'cancelled') {
      fields.push('ended_at = NOW()')
    } else if (nextStatus !== session.status) {
      fields.push('ended_at = NULL')
    }

    if (fields.length === 0) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({
        message: 'No se proporcionaron cambios.'
      })
    }

    fields.push('updated_at = NOW()')

    values.push(Number(sessionId))
    const sessionPosition = values.length

    values.push(businessId)
    const businessPosition = values.length

    const result = await client.query(
      `UPDATE work_sessions AS ws
       SET ${fields.join(', ')}
       FROM work_orders AS wo
       WHERE ws.id = $${sessionPosition}
         AND ws.work_order_id = wo.id
         AND wo.business_id = $${businessPosition}
       RETURNING ws.*`,
      values
    )

    if (result.rows.length === 0) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({
        message: 'No se pudo encontrar la sesión.'
      })
    }

    await client.query(
      `UPDATE work_orders
       SET mechanic_id = $1,
           status = $2,
           updated_at = NOW()
       WHERE id = $3 AND business_id = $4`,
      [nextMechanicId, nextStatus, session.work_order_id, businessId]
    )

    await client.query('COMMIT')
    transactionStarted = false

    return res.status(200).json({
      message: 'Sesión actualizada correctamente.',
      session: result.rows[0]
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
    }
    console.error('Error al actualizar la sesión:', error)

    return res.status(500).json({
      message: 'Error interno al actualizar la sesión.'
    })
  } finally {
    client.release()
  }
}

const finishWorkSession = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      message: 'El ID de la sesión no es válido.'
    })
  }

  const client = await pool.connect()
  let transactionStarted = false

  try {
    await client.query('BEGIN')
    transactionStarted = true

    const session = await getSessionById(
      req.params.id,
      req.user.business_id,
      client,
      true
    )

    if (!session) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({
        message: 'Sesión no encontrada.'
      })
    }

    if (
      req.user.role !== 'mechanic' ||
      String(session.mechanic_id) !== String(req.user.id)
    ) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(403).json({
        message: 'Solo el mecánico asignado puede finalizar esta sesión.'
      })
    }

    if (session.status !== 'review') {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({
        message: 'La sesión debe estar en revisión antes de completarse.',
        currentStatus: session.status
      })
    }

    const result = await client.query(
      `UPDATE work_sessions AS ws
       SET status = 'completed',
           ended_at = NOW(),
           updated_at = NOW()
       FROM work_orders AS wo
       WHERE ws.id = $1
         AND ws.work_order_id = wo.id
         AND wo.business_id = $2
         AND ws.status = 'review'
       RETURNING ws.*`,
      [Number(req.params.id), req.user.business_id]
    )

    if (result.rows.length === 0) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(409).json({
        message: 'La sesión cambió de estado. Consulta su estado actual.'
      })
    }

    await client.query(
      `UPDATE work_orders
       SET status = 'completed',
           updated_at = NOW()
       WHERE id = $1 AND business_id = $2`,
      [session.work_order_id, req.user.business_id]
    )

    await client.query('COMMIT')
    transactionStarted = false

    return res.status(200).json({
      message: 'Sesión completada correctamente.',
      session: result.rows[0]
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
    }
    console.error('Error al finalizar la sesión:', error)

    return res.status(500).json({
      message: 'Error interno al finalizar la sesión.'
    })
  } finally {
    client.release()
  }
}

export {
  createWorkSession,
  getWorkSessions,
  getWorkSessionById,
  updateWorkSession,
  finishWorkSession
}

export default {
  createWorkSession,
  getWorkSessions,
  getWorkSessionById,
  updateWorkSession,
  finishWorkSession
}