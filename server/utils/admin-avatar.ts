import type { SupabaseClient } from '@supabase/supabase-js'

export const adminAvatarBucket = 'admin-avatars'
export const adminAvatarPath = (id: string) => `${id}/avatar.webp`

export async function readAvatarVersion(db: SupabaseClient, id: string): Promise<string | null | undefined> {
  try {
    const { data, error } = await db.storage.from(adminAvatarBucket).info(adminAvatarPath(id))
    if (error) {
      return 'status' in error && Number(error.status) === 404 ? null : undefined
    }
    return data.version || data.lastModified || data.updatedAt || data.id
  } catch { return undefined }
}
