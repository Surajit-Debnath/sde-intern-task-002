import type {
  BalancesResponse,
  Bill,
  BillsResponse,
  CreateBillInput,
  CreateHomeInput,
  CreateMemberInput,
  Home,
  HomesResponse,
  Member,
  MembersResponse,
  Share,
} from '../types'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)

  if (options.body) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_URL}/api${endpoint}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)

    throw new Error(data?.error || `Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

export const api = {
  getHomes: () => request<HomesResponse>('/homes'),

  getHome: (homeId: string) => request<Home>(`/homes/${homeId}`),

  createHome: (data: CreateHomeInput) =>
    request<Home>('/homes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMembers: (homeId: string) => request<MembersResponse>(`/homes/${homeId}/members`),

  addMember: (homeId: string, data: CreateMemberInput) =>
    request<Member & { homeId: string }>(`/homes/${homeId}/members`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getBills: (homeId: string) => request<BillsResponse>(`/homes/${homeId}/bills`),

  createBill: (homeId: string, data: CreateBillInput) =>
    request<Bill>(`/homes/${homeId}/bills`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getBalances: (homeId: string) => request<BalancesResponse>(`/homes/${homeId}/balances`),

  payShare: (billId: string, shareId: string, idempotencyKey: string) =>
    request<Share>(`/bills/${billId}/shares/${shareId}/pay`, {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }),
  deleteHome: (homeId: string) =>
    request<{ message: string; id: string }>(`/homes/${homeId}`, {
      method: 'DELETE',
    }),
}
