import { useState } from 'react'
import { Anvil, Bookmark, Bot, Briefcase, ChevronRight, Settings, User as UserIcon, type LucideIcon } from 'lucide-react'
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

// 'navegador' e 'adaptacao' não aparecem na sidebar: o navegador é aberto pelo botão da tela
// de Vagas e a revisão do currículo adaptado (adaptacao), pela tela Selecionadas
export type Page =
  | 'vagas'
  | 'selecionadas'
  | 'perfil'
  | 'agentes'
  | 'configuracoes'
  | 'navegador'
  | 'adaptacao'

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
              className="transition-[width,height,padding,color,background-color] duration-150 data-[active=true]:[&>svg:first-child]:text-sidebar-primary"
            >
              <Icon />
              <span>{label}</span>
              {children && (
                <ChevronRight
                  className={cn(
                    'ml-auto transition-transform duration-300 ease-out-expo',
                    open && 'rotate-90'
                  )}
                />
              )}
            </SidebarMenuButton>

            {/* Sub-itens abrem e fecham deslizando (grid de 0fr para 1fr); fechados, saem do foco */}
            {children && (
              <div
                inert={!open}
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-300 ease-out-expo',
                  open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <SidebarMenuSub>
                    {children.map(({ page: childPage, label: childLabel, icon: ChildIcon }) => (
                      <SidebarMenuSubItem key={childPage}>
                        <SidebarMenuSubButton
                          asChild
                          isActive={page === childPage}
                          className="data-[active=true]:font-medium data-[active=true]:[&>svg]:text-sidebar-primary"
                        >
                          <button
                            type="button"
                            className="w-full transition-colors duration-200"
                            onClick={() => onNavigate(childPage)}
                          >
                            <ChildIcon />
                            <span>{childLabel}</span>
                          </button>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </div>
              </div>
            )}
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-12 arrasta-janela justify-center border-b border-sidebar-border py-0">
        <SidebarMenu>
          <SidebarMenuItem>
            {/* Marca: bigorna na cor de destaque + nome em mono */}
            <div className="flex h-9 items-center gap-2 px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <Anvil className="size-4 shrink-0 text-sidebar-primary" aria-hidden="true" />
              <span className="truncate font-mono text-sm font-medium tracking-tight group-data-[collapsible=icon]:hidden">
                jobsmith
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
