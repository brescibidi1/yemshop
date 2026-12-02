import { defineEventHandler } from 'h3'
import { readAdminSession } from '../../../utils/admin-auth'

export default defineEventHandler(readAdminSession)
