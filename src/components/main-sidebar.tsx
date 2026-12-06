"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { GraduationCap, Sparkles } from "lucide-react"
import { LordIcon } from "@/components/lord-icon"
import { cn } from "@/lib/utils"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"

interface NavItemData {
  title: string
  url: string
  iconSrc: string
  trigger: "hover" | "morph"
  state: string
}

const overviewItems: NavItemData[] = [
  {
    title: "Dashboard",
    url: "/dashboard",
    iconSrc: "https://cdn.lordicon.com/jwhnlapi.json",
    trigger: "hover" as const,
    state: "hover-tubes",
  },
]

const programItems: NavItemData[] = [
  {
    title: "Courses",
    url: "/courses",
    iconSrc: "https://cdn.lordicon.com/hjrbjhnq.json",
    trigger: "morph" as const,
    state: "morph-book",
  },
  {
    title: "Offline Sessions",
    url: "/offline-sessions",
    iconSrc: "https://cdn.lordicon.com/kphwxuxr.json",
    trigger: "hover" as const,
    state: "hover-groups",
  },
  {
    title: "Online Training",
    url: "/online-training",
    iconSrc: "https://cdn.lordicon.com/svhkgnlk.json",
    trigger: "hover" as const,
    state: "hover-pin",
  },
  {
    title: "Exams & Certification",
    url: "/exams-certification",
    iconSrc: "https://cdn.lordicon.com/ofrdcast.json",
    trigger: "hover" as const,
    state: "hover-school",
  },
]

const recordsItems: NavItemData[] = [
  {
    title: "Students",
    url: "/students",
    iconSrc: "https://cdn.lordicon.com/bushiqea.json",
    trigger: "hover" as const,
    state: "hover-pinch",
  },
  {
    title: "Instructors",
    url: "/instructors",
    iconSrc: "https://cdn.lordicon.com/vzhmhcrq.json",
    trigger: "hover" as const,
    state: "hover-contacts",
  },
]

function SidebarNavItem({
  item,
  isActive,
}: {
  item: NavItemData
  isActive: boolean
}) {
  const [isHovered, setIsHovered] = React.useState(false)

  const iconColor = isActive
    ? "primary:#ffffff"
    : isHovered
      ? "primary:#F01B09"
      : "primary:#18181b"

  return (
    <SidebarMenuItem
      className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <SidebarMenuButton
        render={<Link href={item.url} />}
        isActive={isActive}
        tooltip={item.title}
        className={cn(
          "gap-3 transition-all cursor-pointer rounded-full px-3 group-data-[collapsible=icon]:px-0! group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:gap-0! group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:mx-auto",
          isActive
            ? "bg-red-primary text-white font-medium hover:bg-red-primary hover:text-white data-active:bg-red-primary data-active:text-white data-[active=true]:bg-red-primary data-[active=true]:text-white"
            : "text-black/90 hover:bg-red-primary/5 hover:text-red-primary"
        )}
      >
        <LordIcon
          src={item.iconSrc}
          trigger={item.trigger}
          state={item.state}
          colors={iconColor}
          size={18}
        />
        <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function MainSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="icon" className="border-r border-black/5 z-20" {...props}>
      {/* Brand Logo Header */}
      <SidebarHeader className="h-16 justify-center px-4">
        <Link href="/" className="flex items-center gap-3 group/logo">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md transition-transform group-hover/logo:scale-105">
            <GraduationCap className="size-5" />
          </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className=" text-lg leading-tight tracking-tight text-foreground">
              Learny
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator className="mx-0 bg-black/5" />

      <SidebarContent className="group-data-[collapsible=icon]:px-0 px-2">
        {/* Overview Group */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground/70 font-heading font-medium">
            Overview
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {overviewItems.map((item) => (
                <SidebarNavItem
                  key={item.title}
                  item={item}
                  isActive={pathname === item.url || (item.url === "/dashboard" && pathname === "/")}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Programs Group */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground/70 font-heading font-medium">
            Programs
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {programItems.map((item) => (
                <SidebarNavItem
                  key={item.title}
                  item={item}
                  isActive={pathname === item.url}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* People & Records Group */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground/70 font-heading font-medium">
            People & Records
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {recordsItems.map((item) => (
                <SidebarNavItem
                  key={item.title}
                  item={item}
                  isActive={pathname === item.url}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
