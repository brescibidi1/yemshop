import { defineEventHandler } from 'h3'
import { readWorkspaceDashboard } from '../../utils/admin-dashboard'

export default defineEventHandler(readWorkspaceDashboard)
