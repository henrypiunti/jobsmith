import { useState } from 'react'
import { Bookmark, Bot, Briefcase, ChevronRight, Settings, User as UserIcon, type LucideIcon } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'

// 'navegador' não aparece na sidebar: é aberto pelo botão da tela de Vagas
export type Page = 'vagas' | 'selecionadas' | 'perfil' | 'agentes' | 'configuracoes' | 'navegador'

interface NavItem {
  page: Page
  label: string
  icon: LucideIcon
  /** Sub-itens exibidos dentro do item, na sidebar */
  children?: NavItem[]
}

const mainNav: NavItem[] = [
  { page: 'vagas', label: 'Vagas', icon: Briefcase },
  { page: 'selecionadas', label: 'Selecionadas', icon: Bookmark }
]

const accountNav: NavItem[] = [
  { page: 'perfil', label: 'Perfil', icon: UserIcon },
  {
    page: 'configuracoes',
    label: 'Configurações',
    icon: Settings,
    children: [{ page: 'agentes', label: 'Agentes', icon: Bot }]
  }
]

// Lista plana (inclui sub-itens) para achar o título e o ícone da página atual
export const NAV_ITEMS = [...mainNav, ...accountNav].flatMap((item) => [
  item,
  ...(item.children ?? [])
])

interface AppSidebarProps {
  page: Page
  onNavigate: (page: Page) => void
}

export function AppSidebar({ page, onNavigate }: AppSidebarProps) {
  // Grupos com sub-itens abertos manualmente; o grupo da página atual fica sempre aberto
  const [openGroups, setOpenGroups] = useState<Page[]>([])

  const toggleGroup = (group: Page) =>
    setOpenGroups((current) =>
      current.includes(group) ? current.filter((g) => g !== group) : [...current, group]
    )

  const renderItems = (items: NavItem[]) => (
    <SidebarMenu>
      {items.map(({ page: itemPage, label, icon: Icon, children }) => {
        const childActive = children?.some((child) => child.page === page) ?? false
        const open = childActive || openGroups.includes(itemPage)

        return (
          <SidebarMenuItem key={itemPage}>
            <SidebarMenuButton
              isActive={page === itemPage}
              tooltip={label}
              aria-expanded={children ? open : undefined}
              onClick={() => {
                onNavigate(itemPage)
                if (children && !childActive) toggleGroup(itemPage)
              }}
              className="data-[active=true]:text-sidebar-primary"
            >
              <Icon />
              <span>{label}</span>
              {children && (
                <ChevronRight
                  className={cn('ml-auto transition-transform duration-200', open && 'rotate-90')}
                />
              )}
            </SidebarMenuButton>

            {children && open && (
              <SidebarMenuSub>
                {children.map(({ page: childPage, label: childLabel, icon: ChildIcon }) => (
                  <SidebarMenuSubItem key={childPage}>
                    <SidebarMenuSubButton
                      asChild
                      isActive={page === childPage}
                      className="data-[active=true]:text-sidebar-primary"
                    >
                      <button type="button" className="w-full" onClick={() => onNavigate(childPage)}>
                        <ChildIcon />
                        <span>{childLabel}</span>
                      </button>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            )}
          </SidebarMenuItem>
        )
      })}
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
