export interface Home {
  id: string
  name: string
}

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

export interface Balance {
  memberId: string
  name: string
  outstandingCents: number
}

export interface CreateHomeInput {
  name: string
}

export interface CreateMemberInput {
  name: string
}

export interface CreateBillInput {
  title: string
  totalCents: number
}

export interface HomesResponse {
  homes: Home[]
}

export interface MembersResponse {
  members: Member[]
}

export interface BillsResponse {
  bills: Bill[]
}

export interface BalancesResponse {
  balances: Balance[]
}
