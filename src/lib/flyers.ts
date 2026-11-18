//whole file added during US-3.3.1
import { supabase } from '@/lib/supabase'

// Deletes a flyer image from the "flyers" bucket, given its public URL.
// Does nothing if the URL isn't from our bucket or isn't owned by this user.
// Never throws, so a storage hiccup can't break saving an event.
export async function deleteFlyerFile(url: string | null | undefined, ownerId: string) {
  if (!url) return
  const prefix = `${process.env.SUPABASE_URL}/storage/v1/object/public/flyers/`
  if (!url.startsWith(prefix)) return
  const path = decodeURIComponent(url.slice(prefix.length).split('?')[0])
  // Uploads are saved under the poster's own id, so only delete files in that folder
  if (!path.startsWith(`${ownerId}/`)) return
  const { error } = await supabase.storage.from('flyers').remove([path])
  if (error) console.error('Could not delete flyer file:', error.message)
}