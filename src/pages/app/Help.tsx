import { PageLayout } from "@/components/layout/PageLayout"
import { HelpCenter } from "@/components/help/HelpCenter"

export default function Help() {
  return (
    <PageLayout>
      <div className="max-w-5xl mx-auto py-6">
        <HelpCenter />
      </div>
    </PageLayout>
  )
}
