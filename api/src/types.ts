export interface Member {
  id: string
  name: string
}

export interface Share {
  id: string
  memberId: string
  amountCents: number
  paidAt: string | null
}

export interface Bill {
  id: string
  homeId: string
  title: string
  totalCents: number
  shares: Share[]
}
export interface PaymentShare extends Share {
  idempotencyKey: string | null
}

export interface Balance {
  memberId: string
  name: string
  outstandingCents: number
}

export interface Home {
  id: string
  name: string
}

export type Bindings = {
  DB: D1Database
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
}
export interface ReceiptExtraction {
  title: string | null
  amount: string | null
  currency: string | null
}
