import { Bookmark, Briefcase, Settings, User as UserIcon, type LucideIcon } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator
} from '@/components/ui/sidebar'

export type Page = 'vagas' | 'selecionadas' | 'perfil' | 'configuracoes'

interface NavItem {
  page: Page
  label: string
  icon: LucideIcon
}

const mainNav: NavItem[] = [
  { page: 'vagas', label: 'Vagas', icon: Briefcase },
  { page: 'selecionadas', label: 'Selecionadas', icon: Bookmark }
]

const accountNav: NavItem[] = [
  { page: 'perfil', label: 'Perfil', icon: UserIcon },
  { page: 'configuracoes', label: 'Configurações', icon: Settings }
]

export const NAV_ITEMS = [...mainNav, ...accountNav]

interface AppSidebarProps {
  page: Page
  onNavigate: (page: Page) => void
}

export function AppSidebar({ page, onNavigate }: AppSidebarProps) {
  const renderItems = (items: NavItem[]) => (
    <SidebarMenu>
      {items.map(({ page: itemPage, label, icon: Icon }) => (
        <SidebarMenuItem key={itemPage}>
          <SidebarMenuButton
            isActive={page === itemPage}
            tooltip={label}
            onClick={() => onNavigate(itemPage)}
            className="data-[active=true]:text-sidebar-primary"
          >
            <Icon />
            <span>{label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex h-12 items-center gap-2.5 px-1 group-data-[collapsible=icon]:px-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Briefcase className="size-4" />
              </div>
              <span className="truncate font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
                MVP Vagas
              </span>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>{renderItems(mainNav)}</SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="mx-0" />

        <SidebarGroup>
          <SidebarGroupContent>{renderItems(accountNav)}</SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
