import { defineEventHandler } from 'h3'
import { readAdminCategories } from '../../../utils/categories'
export default defineEventHandler(readAdminCategories)
