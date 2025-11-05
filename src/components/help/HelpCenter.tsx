import * as React from "react"
import { useState, useEffect } from "react"
import { supabase } from "@/integrations/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { 
  Search, 
  HelpCircle, 
  Users, 
  Shield, 
  FileText, 
  Settings,
  Building2,
  Bell,
  TrendingUp,
  Lock,
  ThumbsUp,
  ThumbsDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"

interface FAQItem {
  question: string
  answer: string
  category: string
  tags: string[]
  actionLink?: {
    label: string
    href: string
  }
}

const faqDataFallback: FAQItem[] = [
  // User Management
  {
    question: "How do I invite a new user to my council?",
    answer: "Go to Admin → Users, click 'Invite User', enter their email and select their role (Mayor, Executive Secretary, Councillor, etc.). They'll receive an email with a magic link to set their password and join.",
    category: "User Management",
    tags: ["invite", "users", "email", "onboarding"],
    actionLink: {
      label: "Go to User Management",
      href: "/app/admin/users"
    }
  },
  {
    question: "Can I have multiple Mayors or Executive Secretaries?",
    answer: "No, each council can only have one active Mayor and one active Executive Secretary. This is enforced by the system to maintain proper organizational structure.",
    category: "User Management",
    tags: ["mayor", "executive secretary", "roles", "constraints"]
  },
  {
    question: "How do I bulk invite multiple users?",
    answer: "Use the 'Import Users' feature in the Users page. Upload a CSV file with user details, and the system will send invitations to all users at once. You can also select multiple users and use 'Invite Selected' for bulk operations.",
    category: "User Management",
    tags: ["bulk", "import", "csv", "multiple users"],
    actionLink: {
      label: "Go to User Management",
      href: "/app/admin/users"
    }
  },
  {
    question: "What's the difference between roles?",
    answer: "Mayor: Chief executive (max 1). Executive Secretary: Administrative head (max 1). Councillor: Elected members. Department Head: Department leaders. Team Lead: Team managers. Staff: General employees.",
    category: "User Management",
    tags: ["roles", "permissions", "hierarchy"]
  },
  {
    question: "How do I deactivate a user?",
    answer: "In the Users list, click the three dots menu next to the user and select 'Deactivate'. This will revoke their access while preserving their data. You can reactivate them later if needed.",
    category: "User Management",
    tags: ["deactivate", "remove", "access"]
  },

  // Profile & Photos
  {
    question: "How do I upload a profile photo?",
    answer: "Go to your Profile page, scroll to the Profile Photo section, click 'Upload Photo', select an image (max 5MB), and click save. Your photo will appear across the platform.",
    category: "Profile & Settings",
    tags: ["photo", "avatar", "profile", "image"],
    actionLink: {
      label: "Go to My Profile",
      href: "/app/profile"
    }
  },
  {
    question: "What photo formats are supported?",
    answer: "You can upload JPG, PNG, GIF, and WebP images up to 5MB in size. The system will automatically optimize them for display.",
    category: "Profile & Settings",
    tags: ["photo", "format", "size", "upload"]
  },

  // Security & 2FA
  {
    question: "How do I enable Two-Factor Authentication?",
    answer: "Go to Profile → Security section, toggle on 2FA, scan the QR code with Google Authenticator or Authy, enter the 6-digit code to verify, and save your backup codes in a safe place.",
    category: "Security",
    tags: ["2fa", "security", "authentication", "totp"],
    actionLink: {
      label: "Go to Security Settings",
      href: "/app/profile"
    }
  },
  {
    question: "What if I lose my authenticator app?",
    answer: "Use one of your 10 backup codes to log in. Each code can only be used once. If you've lost your backup codes, contact your administrator to disable 2FA on your account.",
    category: "Security",
    tags: ["2fa", "backup codes", "lost", "recovery"]
  },
  {
    question: "Can I require 2FA for all users?",
    answer: "Yes, administrators can enforce 2FA for all users or just for admins in the tenant settings. Users will be prompted to set up 2FA on their next login.",
    category: "Security",
    tags: ["2fa", "enforce", "policy", "admin"]
  },

  // Departments & Teams
  {
    question: "How do I create a department?",
    answer: "Go to Admin → Departments & Teams, click 'Add Department', enter the name and description, optionally select a parent department for hierarchy, and assign a department head.",
    category: "Organization",
    tags: ["department", "create", "hierarchy"]
  },
  {
    question: "What's the difference between departments and teams?",
    answer: "Departments are organizational units (e.g., Finance, HR). Teams are working groups within departments (e.g., Payroll Team in Finance). Users can belong to multiple teams but typically one department.",
    category: "Organization",
    tags: ["department", "team", "structure"]
  },

  // Analytics & Reports
  {
    question: "How do I export user data?",
    answer: "Go to Admin → Users → Analytics tab → Exports. You can export user data as CSV or generate an engagement report. The CSV includes all user details and roles.",
    category: "Analytics",
    tags: ["export", "csv", "report", "data"],
    actionLink: {
      label: "Go to Analytics",
      href: "/app/admin/users"
    }
  },
  {
    question: "What metrics are tracked?",
    answer: "The system tracks: total users, active/inactive users, pending invites, recent registrations, acceptance rates, users by role, login history, activity logs, and engagement metrics.",
    category: "Analytics",
    tags: ["metrics", "analytics", "tracking", "statistics"]
  },
  {
    question: "How far back does activity history go?",
    answer: "Login history and activity logs are retained for 90 days. Analytics dashboards show the last 30 days by default, but you can export historical data for longer periods.",
    category: "Analytics",
    tags: ["history", "logs", "retention", "data"]
  },

  // Communication
  {
    question: "How do I send an announcement?",
    answer: "Go to Admin → Communication, click 'New Announcement', write your message, set priority, choose target audience (all users, admins only, or specific roles), and publish or save as draft.",
    category: "Communication",
    tags: ["announcement", "message", "broadcast", "notification"]
  },
  {
    question: "Can I require users to acknowledge announcements?",
    answer: "Yes, when creating an announcement, enable 'Require Acknowledgment'. Users will need to confirm they've read it before it's marked as complete.",
    category: "Communication",
    tags: ["announcement", "acknowledgment", "confirmation"]
  },

  // Projects & Workflow - Bus Shelters
  {
    question: "How do I apply for a new bus shelter?",
    answer: "Go to Applications → New Application. Select 'Bus Shelter' as the project type, enter the location details, bus stop information, and upload required documents. The council will review your application and may request a site survey.",
    category: "Bus Shelter Applications",
    tags: ["bus shelter", "apply", "new", "application", "start"],
    actionLink: {
      label: "Create New Application",
      href: "/app/projects/new"
    }
  },
  {
    question: "What is the complete bus shelter approval process?",
    answer: "The process: 1) Council submits application → 2) Faces preliminary review → 3) Site survey requested → 4) Surveyor submits measurements → 5) Faces evaluates site → 6) Technical pack preparation → 7) Final approval → 8) Installation. Each stage has specific requirements and timelines.",
    category: "Bus Shelter Applications",
    tags: ["workflow", "process", "stages", "approval", "timeline"]
  },
  {
    question: "What documents do I need for a bus shelter application?",
    answer: "Required: Application form, site location plan, photos from all directions (North, South, East, West). Optional but recommended: Block plan, topographical survey, CAD drawings. All documents can be uploaded in the application form.",
    category: "Bus Shelter Applications",
    tags: ["documents", "requirements", "upload", "forms"]
  },
  {
    question: "How long does the bus shelter approval process take?",
    answer: "Typical timeline: Preliminary review (5-7 days) → Survey request (immediate) → Survey completion (30 days) → Site evaluation (7-10 days) → Technical pack review (14-21 days) → Final approval (7-14 days). Total: approximately 2-3 months.",
    category: "Bus Shelter Applications",
    tags: ["timeline", "duration", "how long", "waiting"]
  },
  {
    question: "What happens during the site survey?",
    answer: "A professional surveyor visits the site to measure dimensions, clearances, utilities, tree locations, and assess compliance with regulations. They have 30 days to complete and submit the survey. You'll be notified when the survey is scheduled.",
    category: "Bus Shelter Applications",
    tags: ["survey", "site visit", "measurements", "surveyor"]
  },
  {
    question: "What are the key requirements for bus shelter placement?",
    answer: "Minimum 2.5m footpath width after installation, 2.2m minimum height clearance, 1.5m clear zone around shelter, no obstruction of driveways or utilities, compliance with accessibility standards, and Transport Malta approval for road-adjacent installations.",
    category: "Bus Shelter Applications",
    tags: ["requirements", "regulations", "compliance", "standards"]
  },
  {
    question: "Can I track my bus shelter application status?",
    answer: "Yes! Go to Applications and click on your project. You'll see the current status, timeline, required actions, and all communications. You'll receive email notifications for status changes and action requests.",
    category: "Bus Shelter Applications",
    tags: ["status", "track", "progress", "notifications"],
    actionLink: {
      label: "View My Applications",
      href: "/app/projects"
    }
  },
  {
    question: "What if my site doesn't meet the requirements?",
    answer: "Faces will provide a detailed site evaluation report explaining any issues. You may be able to modify the design, choose an alternative location, or request a variance. The report includes specific recommendations for next steps.",
    category: "Bus Shelter Applications",
    tags: ["rejection", "issues", "problems", "alternatives"]
  },
  {
    question: "Who can submit a bus shelter application?",
    answer: "Local council representatives with appropriate roles (Mayor, Executive Secretary, Councillor, or Department Head) can submit applications. Staff members can prepare drafts but need approval from authorized personnel.",
    category: "Bus Shelter Applications",
    tags: ["permissions", "who", "access", "roles"]
  },
  {
    question: "How do I upload survey documents?",
    answer: "In your application, go to the Documents tab. Select the document category (Survey CAD Files, Survey Reports, Photos, etc.), choose your files, and upload. Supported formats: PDF, DWG, DXF, GeoJSON, photos (JPG, PNG).",
    category: "Bus Shelter Applications",
    tags: ["upload", "survey", "documents", "cad", "files"]
  },

  // Documents
  {
    question: "What document formats can I upload?",
    answer: "PDF, DOC, DOCX, XLS, XLSX, JPG, PNG, ZIP, DXF, DWG, GeoJSON, and Shapefile formats are supported. Maximum file size is 50MB per file.",
    category: "Documents",
    tags: ["documents", "upload", "format", "files"]
  },
  {
    question: "How do I organize documents by category?",
    answer: "When uploading, select the appropriate category: Application Forms, Technical Drawings, Survey Reports, CAD Files, Photos, or Other. Documents are automatically grouped by category.",
    category: "Documents",
    tags: ["documents", "category", "organize", "files"]
  },

  // Troubleshooting
  {
    question: "Why can't I see all users?",
    answer: "Regular users see only users in their tenant. Faces admins have a toggle to 'View All Tenants' in the Users page to see system-wide users.",
    category: "Troubleshooting",
    tags: ["visibility", "permissions", "access", "users"]
  },
  {
    question: "My invitation email didn't arrive. What should I do?",
    answer: "Check your spam folder. If still not found, ask your administrator to resend the invitation. Invitations expire after 7 days and need to be resent.",
    category: "Troubleshooting",
    tags: ["invitation", "email", "spam", "not received"]
  },
  {
    question: "How do I reset my password?",
    answer: "Click 'Forgot Password' on the login page, enter your email, and you'll receive a password reset link. The link expires after 1 hour.",
    category: "Troubleshooting",
    tags: ["password", "reset", "forgot", "login"]
  }
]

export function HelpCenter() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [faqData, setFaqData] = useState<FAQItem[]>([])
  const [loading, setLoading] = useState(true)
  const [feedbackGiven, setFeedbackGiven] = useState<Set<number>>(new Set())
  const { toast } = useToast()

  // Load FAQs from database
  useEffect(() => {
    loadFAQs()
  }, [])

  const loadFAQs = async () => {
    try {
      const { data, error } = await supabase
        .from('faq_items')
        .select('*')
        .eq('is_active', true)
        .order('display_order')

      if (error) throw error

      // Transform database format to component format
      const transformedData: FAQItem[] = (data || []).map(item => ({
        question: item.question,
        answer: item.answer,
        category: item.category,
        tags: item.tags || [],
        actionLink: item.action_link_label && item.action_link_href ? {
          label: item.action_link_label,
          href: item.action_link_href
        } : undefined
      }))

      setFaqData(transformedData)
    } catch (error) {
      console.error('Error loading FAQs:', error)
      // Fall back to hardcoded data if database fails
      setFaqData(faqDataFallback)
    } finally {
      setLoading(false)
    }
  }

  // Track search
  const trackSearch = async (term: string, resultsCount: number) => {
    try {
      await supabase.from('faq_search_terms').insert([{
        search_term: term,
        results_count: resultsCount
      }])
    } catch (error) {
      console.error('Error tracking search:', error)
    }
  }

  // Track FAQ feedback
  const handleFeedback = async (faqIndex: number, isHelpful: boolean) => {
    if (feedbackGiven.has(faqIndex)) return

    try {
      // Get the FAQ from database to get its ID
      const faq = filteredFAQs[faqIndex]
      const { data: faqItem } = await supabase
        .from('faq_items')
        .select('id')
        .eq('question', faq.question)
        .single()

      if (faqItem) {
        await supabase.from('faq_feedback').insert([{
          faq_id: faqItem.id,
          is_helpful: isHelpful
        }])

        setFeedbackGiven(prev => new Set(prev).add(faqIndex))
        toast({
          title: "Thank you!",
          description: "Your feedback helps us improve"
        })
      }
    } catch (error) {
      console.error('Error submitting feedback:', error)
    }
  }

  // Track action link click
  const handleActionClick = async (faq: FAQItem) => {
    try {
      const { data: faqItem } = await supabase
        .from('faq_items')
        .select('id')
        .eq('question', faq.question)
        .single()

      if (faqItem && faq.actionLink) {
        await supabase.from('faq_action_clicks').insert([{
          faq_id: faqItem.id,
          action_href: faq.actionLink.href
        }])
      }
    } catch (error) {
      console.error('Error tracking action click:', error)
    }
  }

  // Filter FAQs based on search and category
  const filteredFAQs = faqData.filter(faq => {
    const matchesSearch = searchQuery === "" || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    
    const matchesCategory = selectedCategory === "all" || faq.category === selectedCategory
    
    return matchesSearch && matchesCategory
  })

  // Get unique categories
  const categories = ["all", ...Array.from(new Set(faqData.map(faq => faq.category)))]

  // Category icons
  const categoryIcons: Record<string, any> = {
    "User Management": Users,
    "Profile & Settings": Settings,
    "Security": Shield,
    "Organization": Building2,
    "Analytics": TrendingUp,
    "Communication": Bell,
    "Bus Shelter Applications": FileText,
    "Documents": FileText,
    "Troubleshooting": HelpCircle
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading help center...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Help Center</h1>
        <p className="text-muted-foreground">
          Find answers to common questions and learn how to use the platform
        </p>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search for help... (e.g., 'how to invite users', '2fa', 'export data')"
              value={searchQuery}
              onChange={(e) => {
                const value = e.target.value
                setSearchQuery(value)
                // Track search after user stops typing (debounced)
                if (value.length >= 3) {
                  setTimeout(() => {
                    const results = faqData.filter(faq =>
                      faq.question.toLowerCase().includes(value.toLowerCase()) ||
                      faq.answer.toLowerCase().includes(value.toLowerCase()) ||
                      faq.tags.some(tag => tag.toLowerCase().includes(value.toLowerCase()))
                    ).length
                    trackSearch(value, results)
                  }, 1000)
                }
              }}
              className="pl-10 text-base"
            />
          </div>
        </CardContent>
      </Card>

      {/* Categories */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => {
          const Icon = category === "all" ? HelpCircle : categoryIcons[category]
          const count = category === "all" 
            ? faqData.length 
            : faqData.filter(f => f.category === category).length
          
          return (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                selectedCategory === category
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background hover:bg-muted border-border'
              }`}
            >
              {Icon && <Icon className="h-4 w-4" />}
              <span className="font-medium">
                {category === "all" ? "All Topics" : category}
              </span>
              <Badge variant="secondary" className="ml-1">
                {count}
              </Badge>
            </button>
          )
        })}
      </div>

      {/* Results */}
      <Card>
        <CardHeader>
          <CardTitle>
            {searchQuery ? `Search Results (${filteredFAQs.length})` : 
             selectedCategory === "all" ? "All Questions" : selectedCategory}
          </CardTitle>
          <CardDescription>
            {searchQuery 
              ? `Showing results for "${searchQuery}"`
              : "Browse frequently asked questions"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredFAQs.length === 0 ? (
            <div className="text-center py-12">
              <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No results found</p>
              <p className="text-sm text-muted-foreground">
                Try different keywords or browse all topics
              </p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {filteredFAQs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">
                    <div className="flex items-start gap-3 flex-1">
                      <HelpCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="font-medium">{faq.question}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {faq.category}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="pl-8 space-y-3">
                      <p className="text-muted-foreground">{faq.answer}</p>
                      
                      {/* Action Link */}
                      {faq.actionLink && (
                        <a
                          href={faq.actionLink.href}
                          onClick={() => handleActionClick(faq)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium"
                        >
                          {faq.actionLink.label}
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </a>
                      )}
                      
                      {/* Feedback Buttons */}
                      <div className="flex items-center gap-2 pt-2 border-t">
                        <span className="text-sm text-muted-foreground">Was this helpful?</span>
                        {feedbackGiven.has(index) ? (
                          <span className="text-sm text-green-600">✓ Thanks for your feedback!</span>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleFeedback(index, true)}
                              className="gap-1"
                            >
                              <ThumbsUp className="h-4 w-4" />
                              Yes
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleFeedback(index, false)}
                              className="gap-1"
                            >
                              <ThumbsDown className="h-4 w-4" />
                              No
                            </Button>
                          </>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap gap-1">
                        {faq.tags.map((tag, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {/* Quick Links */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Links</CardTitle>
          <CardDescription>Common tasks and resources</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <a href="/app/admin/users" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">User Management</p>
                <p className="text-xs text-muted-foreground">Invite and manage users</p>
              </div>
            </a>
            <a href="/app/profile" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors">
              <Settings className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Profile Settings</p>
                <p className="text-xs text-muted-foreground">Update your profile and photo</p>
              </div>
            </a>
            <a href="/app/profile" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors">
              <Lock className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Security & 2FA</p>
                <p className="text-xs text-muted-foreground">Enable two-factor authentication</p>
              </div>
            </a>
            <a href="/app/projects" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Projects</p>
                <p className="text-xs text-muted-foreground">View and manage projects</p>
              </div>
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Contact Support */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="text-center">
            <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">Still need help?</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Can't find what you're looking for? Contact your administrator or Faces support team.
            </p>
            <div className="flex justify-center gap-2">
              <Badge variant="outline">support@faces.mt</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
