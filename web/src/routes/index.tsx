import { createFileRoute } from '@tanstack/react-router'
import { House, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import HomeCard from '../components/dashboard/HomeCard'
import HomeSearch from '../components/dashboard/HomeSearch'
import HomeSummary from '../components/dashboard/HomeSummary'
import CreateHomeForm from '../components/forms/CreateHomeForm'
import ErrorState from '../components/ui/ErrorState'
import Loading from '../components/ui/Loading'
import Pagination from '../components/ui/Pagination'
import { api } from '../services/api'
import type { Home } from '../types'

export const Route = createFileRoute('/')({
  component: Dashboard,
})

const HOMES_PER_PAGE = 6

function Dashboard() {
  // Home data states
  const [homes, setHomes] = useState<Home[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  // Dashboard states
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [showCreateForm, setShowCreateForm] = useState(false)

  // Fetch all homes
  // biome-ignore lint/correctness/useExhaustiveDependencies: retry intentionally triggers a fresh API request
  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')

    api
      .getHomes()
      .then((data) => {
        if (!active) return

        setHomes(data.homes)
      })
      .catch((err: unknown) => {
        if (!active) return

        setError(err instanceof Error ? err.message : 'Failed to load homes')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [retry])

  // Filter homes by search query
  const filteredHomes = homes.filter((home) =>
    home.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(filteredHomes.length / HOMES_PER_PAGE))

  const activePage = Math.min(currentPage, totalPages)

  const startIndex = (activePage - 1) * HOMES_PER_PAGE

  const visibleHomes = filteredHomes.slice(startIndex, startIndex + HOMES_PER_PAGE)

  // Handle search
  function handleSearch(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  // Handle successful home creation
  function handleHomeCreated(home: Home) {
    setHomes((previous) => [home, ...previous])
    setShowCreateForm(false)
    setSearch('')
    setCurrentPage(1)
  }

  // Handle successful home deletion
  function handleDeleteHome(homeId: string) {
    setHomes((previous) => previous.filter((home) => home.id !== homeId))

    setCurrentPage(1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page heading */}
      <section className="mb-8">
        <p className="mb-2 text-sm font-semibold tracking-wide text-primary-600">YOUR WORKSPACE</p>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Your Homes</h1>

        <p className="mt-2 text-slate-500">
          Manage households and split shared expenses effortlessly.
        </p>
      </section>

      {/* Loading and error handling */}
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setRetry((value) => value + 1)} />
      ) : (
        <div className="space-y-6">
          {/* Total homes and Add Home button */}
          <HomeSummary
            totalHomes={homes.length}
            onAddHome={() => setShowCreateForm((value) => !value)}
          />

          {/* Home creation form */}
          {showCreateForm && (
            <CreateHomeForm
              onSuccess={handleHomeCreated}
              onClose={() => setShowCreateForm(false)}
            />
          )}

          {/* Search bar */}
          <HomeSearch value={search} onChange={handleSearch} />

          {/* Empty dashboard */}
          {homes.length === 0 ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <House size={48} className="mx-auto mb-4 text-primary-600" />

              <h2 className="text-xl font-semibold">No homes yet</h2>

              <p className="mt-2 text-sm text-slate-500">
                Add your first home to start sharing expenses.
              </p>

              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="mt-5 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
              >
                Add Your First Home
              </button>
            </section>
          ) : filteredHomes.length === 0 ? (
            /* No search results */
            <section className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <SearchX size={42} className="mx-auto mb-4 text-slate-400" />

              <h2 className="text-lg font-semibold">No matching homes</h2>

              <p className="mt-2 text-sm text-slate-500">Try searching with a different name.</p>

              <button
                type="button"
                onClick={() => handleSearch('')}
                className="mt-4 text-sm font-semibold text-primary-600 hover:underline"
              >
                Clear search
              </button>
            </section>
          ) : (
            <>
              {/* Search results information */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-800">All Homes</h2>

                <p className="text-sm text-slate-500">
                  Showing {startIndex + 1}–
                  {Math.min(startIndex + HOMES_PER_PAGE, filteredHomes.length)} of{' '}
                  {filteredHomes.length} homes
                </p>
              </div>

              {/* Responsive home card grid */}
              <section className="grid items-stretch gap-6 md:grid-cols-2">
                {visibleHomes.map((home) => (
                  <HomeCard key={home.id} home={home} onDelete={handleDeleteHome} />
                ))}
              </section>

              {/* Pagination */}
              <div className="pt-4">
                <Pagination
                  currentPage={activePage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
