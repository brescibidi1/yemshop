import { defineEventHandler } from 'h3'
import { serveCategoryMedia } from '../../../../../utils/categories'
export default defineEventHandler(event => serveCategoryMedia(event, true))
