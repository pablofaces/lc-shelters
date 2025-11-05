import { PageLayout } from "@/components/layout/PageLayout"
import { FAQManagement as FAQManagementComponent } from "@/components/admin/FAQManagement"

export default function FAQManagement() {
  return (
    <PageLayout>
      <div className="max-w-6xl mx-auto py-6">
        <FAQManagementComponent />
      </div>
    </PageLayout>
  )
}
