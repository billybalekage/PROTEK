import { Construction } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

// Page temporaire pour les routes pas encore construites
export function PlaceholderPage({ title }) {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <Empty className="flex-1 border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Construction />
          </EmptyMedia>
          <EmptyTitle>Bientôt disponible</EmptyTitle>
          <EmptyDescription>Cette page est en cours de construction.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}