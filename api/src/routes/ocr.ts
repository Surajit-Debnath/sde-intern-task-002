import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { convertToUSD } from '../services/currency'
import { extractReceipt } from '../services/gemini'
import type { Bindings } from '../types'

const ocr = new Hono<{ Bindings: Bindings }>()

const MAX_FILE_SIZE = 10 * 1024 * 1024

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

ocr.post(
  '/extract',

  bodyLimit({
    maxSize: MAX_FILE_SIZE + 64 * 1024,

    onError: (c) => {
      return c.json({ error: 'Request is too large' }, 413)
    },
  }),

  async (c) => {
    if (!c.env.GEMINI_API_KEY) {
      return c.json({ error: 'AI scanner is not configured' }, 503)
    }

    let formData: FormData

    try {
      formData = await c.req.formData()
    } catch {
      return c.json({ error: 'Invalid form data' }, 400)
    }

    const file = formData.get('image')

    if (!(file instanceof File)) {
      return c.json({ error: 'Receipt image is required' }, 400)
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return c.json({ error: 'Unsupported image format' }, 415)
    }

    if (file.size === 0) {
      return c.json({ error: 'Image cannot be empty' }, 400)
    }

    if (file.size > MAX_FILE_SIZE) {
      return c.json({ error: 'Image must not exceed 10 MB' }, 413)
    }

    try {
      // Step 1: Extract receipt details using Gemini
      const result = await extractReceipt(
        file,
        c.env.GEMINI_API_KEY,
        c.env.GEMINI_MODEL || 'gemini-flash-latest',
      )

      // Step 2: Validate detected amount
      if (!result.amount) {
        return c.json(
          {
            error: 'Could not identify the bill total. Please enter it manually.',
          },
          422,
        )
      }

      // Step 3: Validate detected currency
      if (!result.currency) {
        return c.json(
          {
            error: 'Could not identify the receipt currency. Please enter the USD amount manually.',
          },
          422,
        )
      }

      // Step 4: Convert detected currency to USD
      try {
        const conversion = await convertToUSD(result.amount, result.currency)

        console.log(
          `Currency conversion: ${conversion.originalAmount} ${conversion.originalCurrency} -> ${conversion.convertedAmount} USD`,
        )

        // Step 5: Return converted receipt details
        return c.json(
          {
            title: result.title,
            amount: conversion.convertedAmount,
            currency: 'USD',
            conversion,
          },
          200,
        )
      } catch (error) {
        console.error(
          'Currency conversion failed:',
          error instanceof Error ? error.message : 'Unknown error',
        )

        return c.json(
          {
            error: 'Currency conversion failed. Please enter the USD amount manually.',
          },
          502,
        )
      }
    } catch (error) {
      console.error(
        'Receipt extraction failed:',
        error instanceof Error ? error.message : 'Unknown error',
      )

      return c.json(
        {
          error:
            'AI scanner is temporarily unavailable. Please try again or enter the bill manually.',
        },
        502,
      )
    }
  },
)

export default ocr
