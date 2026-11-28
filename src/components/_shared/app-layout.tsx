import { Outlet } from 'react-router'
import { AppSidebar, MobileNav } from './app-sidebar'
import { BrandMark } from './brand-mark'
import { UserMenu } from './user-menu'

export function AppLayout() {
  return (
    <div className="flex min-h-svh">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b bg-sidebar px-4 py-2 md:hidden">
          <BrandMark className="text-lg" />
          <div className="w-44">
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-24 sm:px-8 md:pb-12">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  )
}
