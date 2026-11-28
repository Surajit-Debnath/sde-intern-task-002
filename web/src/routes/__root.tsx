import { createRootRoute, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <p className="text-center text-sm text-slate-500">
          SplitShare — Simplifying shared expenses.
        </p>
      </footer>
    </div>
  )
}
