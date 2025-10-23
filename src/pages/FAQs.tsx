import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Card } from "@/components/ui/card"

export default function FAQs() {
  const faqs = [
    {
      question: "What is this platform?",
      answer: "This is a comprehensive document management system designed to streamline your workflow. It provides tools for organizing, tracking, and managing documents with multi-tenant support."
    },
    {
      question: "How do I get started?",
      answer: "Simply sign up for an account, and you'll be guided through the setup process. You can create your first project and start uploading documents immediately."
    },
    {
      question: "What file types are supported?",
      answer: "We support a wide range of file formats including PDF, DOC, DOCX, XLS, XLSX, and various image formats. All files are scanned for viruses before storage."
    },
    {
      question: "Is my data secure?",
      answer: "Yes, security is our top priority. All data is encrypted in transit and at rest. We implement industry-standard security practices and regular security audits."
    },
    {
      question: "Can I collaborate with my team?",
      answer: "Absolutely! Our platform supports multi-tenant access with role-based permissions. You can invite team members and control their access levels."
    },
    {
      question: "What are the different user roles?",
      answer: "We offer multiple roles including Owner, Admin, and Member. Each role has specific permissions to ensure secure collaboration."
    },
    {
      question: "How does the notification system work?",
      answer: "You'll receive notifications for important events like document uploads, status changes, and deadline reminders. Notifications can be customized in your settings."
    },
    {
      question: "Can I track document history?",
      answer: "Yes, we maintain a complete activity log for all documents and projects. You can see who made changes and when they occurred."
    },
    {
      question: "What happens if I forget my password?",
      answer: "Use the 'Forgot Password' link on the login page to receive a password reset email. You can also use magic link authentication for password-free access."
    },
    {
      question: "How do I switch between tenants?",
      answer: "If you're a member of multiple organizations, use the tenant selector in the header to switch between them. Your current context will be saved."
    },
    {
      question: "Are there any file size limits?",
      answer: "Individual file uploads are limited based on your plan. Contact support for enterprise-level storage requirements."
    },
    {
      question: "How can I get support?",
      answer: "You can reach our support team through the contact form or by emailing support. Premium users have access to priority support channels."
    }
  ]

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-muted-foreground text-lg">
            Find answers to common questions about our platform
          </p>
        </div>

        <Card className="p-6">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground mb-4">
            Still have questions?
          </p>
          <a
            href="mailto:support@example.com"
            className="text-foreground hover:underline font-medium"
          >
            Contact our support team
          </a>
        </div>
      </div>
    </PageLayout>
  )
}
