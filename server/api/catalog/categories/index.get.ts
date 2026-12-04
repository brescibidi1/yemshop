import { defineEventHandler } from 'h3'
import { readPublicCategories } from '../../../utils/categories'
export default defineEventHandler(readPublicCategories)
