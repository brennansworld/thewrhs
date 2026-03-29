import { supabase } from '@/lib/supabase'
import type { ClaudeCardIdResult } from '@/types'

const MIN_CONFIDENCE = 0.4
const WARN_CONFIDENCE = 0.7

export type ScanStatus = 'success' | 'low-confidence' | 'failed'

export interface ScanResult {
  status: ScanStatus
  data: ClaudeCardIdResult | null
  message: string | null
}

// Convert File/Blob to base64
async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Strip the data URL prefix
      resolve(result.split(',')[1])
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export async function scanCard(imageFile: File): Promise<ScanResult> {
  // Validate file
  if (imageFile.size > 10 * 1024 * 1024) {
    return {
      status: 'failed',
      data: null,
      message: 'Image too large. Please use an image under 10MB.',
    }
  }

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(imageFile.type)) {
    return {
      status: 'failed',
      data: null,
      message: 'Unsupported file type. Please use JPG, PNG, or WebP.',
    }
  }

  try {
    const base64Image = await fileToBase64(imageFile)

    const { data, error } = await supabase.functions.invoke<ClaudeCardIdResult>(
      'claude-card-id',
      {
        body: {
          image_base64:  base64Image,
          image_type:    imageFile.type,
        },
      }
    )

    if (error) throw error
    if (!data) throw new Error('No identification data returned')

    // Evaluate confidence
    if (data.confidence_score < MIN_CONFIDENCE) {
      return {
        status: 'failed',
        data,
        message: 'Could not identify this card with enough confidence. Please enter details manually.',
      }
    }

    if (data.confidence_score < WARN_CONFIDENCE) {
      return {
        status: 'low-confidence',
        data,
        message: 'Some details may be incorrect. Please review before continuing.',
      }
    }

    return { status: 'success', data, message: null }
  } catch (err) {
    return {
      status: 'failed',
      data: null,
      message: err instanceof Error ? err.message : 'Scan failed. Please try again or enter manually.',
    }
  }
}
