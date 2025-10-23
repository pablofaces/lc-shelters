import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useNavigate } from "react-router-dom"

const Index = () => {
  const navigate = useNavigate()

  return (
    <PageLayout>
      {/* Hero Section */}
      <section className="py-20 text-center">
        <h1 className="text-4xl font-bold mb-4 text-black">
          Faces Bus Shelter Portal
        </h1>
        <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
          Streamline bus shelter applications across Malta councils
        </p>
        <div className="flex gap-4 justify-center">
          <Button onClick={() => navigate("/login")}>Get Started</Button>
          <Button variant="secondary" onClick={() => navigate("/faqs")}>
            Learn More
          </Button>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16">
        <h2 className="text-3xl font-semibold text-center mb-12 text-black">
          How It Works
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="p-6 border-gray-100">
            <h3 className="text-xl font-semibold mb-2 text-black">
              1. Submit Application
            </h3>
            <p className="text-gray-400">
              Councils submit bus shelter applications with required documentation
            </p>
          </Card>
          <Card className="p-6 border-gray-100">
            <h3 className="text-xl font-semibold mb-2 text-black">
              2. Track Progress
            </h3>
            <p className="text-gray-400">
              Monitor application status through automated workflow stages
            </p>
          </Card>
          <Card className="p-6 border-gray-100">
            <h3 className="text-xl font-semibold mb-2 text-black">
              3. Install Shelter
            </h3>
            <p className="text-gray-400">
              Receive approval and coordinate shelter installation
            </p>
          </Card>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="py-16">
        <h2 className="text-3xl font-semibold text-center mb-12 text-black">
          Common Questions
        </h2>
        <div className="max-w-2xl mx-auto space-y-4">
          <Card className="p-6 border-gray-100">
            <h3 className="font-semibold mb-2 text-black">
              What documents are required?
            </h3>
            <p className="text-gray-400">
              You'll need site surveys, eligibility assessments, and council approvals.
            </p>
          </Card>
          <Card className="p-6 border-gray-100">
            <h3 className="font-semibold mb-2 text-black">
              How long does approval take?
            </h3>
            <p className="text-gray-400">
              Typical processing time is 4-6 weeks depending on project complexity.
            </p>
          </Card>
        </div>
        <div className="text-center mt-8">
          <Button variant="secondary" onClick={() => navigate("/faqs")}>
            View All FAQs
          </Button>
        </div>
      </section>
    </PageLayout>
  )
}

export default Index
