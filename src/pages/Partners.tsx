import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Header } from '@/components/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { 
  ShieldCheck, 
  Handshake, 
  Store, 
  CheckCircle2,
  ArrowLeft
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

const partnershipGoals = [
  { id: 'freshness', label: 'Improve product freshness performance' },
  { id: 'waste', label: 'Reduce food waste across your supply or retail channels' },
  { id: 'trust', label: 'Strengthen customer trust and transparency' },
  { id: 'analytics', label: 'Access anonymous aggregate freshness analytics' },
  { id: 'sustainability', label: 'Promote healthy eating and sustainability' },
  { id: 'recalls', label: 'Recall alert integration' },
  { id: 'comarketing', label: 'Co-marketing opportunities' },
  { id: 'other', label: 'Other' },
];

const insightPreferences = [
  { id: 'benchmarking', label: 'Freshness duration benchmarking' },
  { id: 'brand-comparisons', label: 'Brand comparisons' },
  { id: 'recall-responsiveness', label: 'Recall responsiveness' },
  { id: 'waste-analytics', label: 'Waste reduction analytics' },
  { id: 'buying-patterns', label: 'Consumer buying patterns' },
  { id: 'regional-breakdowns', label: 'Store-level or region-level breakdowns' },
];

const potentialPartners = [
  { name: 'Grocery Chains', emoji: '🏪' },
  { name: 'Organic Brands', emoji: '🌱' },
  { name: 'Health Orgs', emoji: '🏥' },
  { name: 'Gov Programs', emoji: '🏛️' },
];

const formSchema = z.object({
  companyName: z.string().min(2, 'Company name is required'),
  organizationType: z.string().min(1, 'Please select an organization type'),
  websiteUrl: z.string().url('Please enter a valid URL').or(z.literal('')),
  headquarters: z.string().min(2, 'Headquarters location is required'),
  partnershipGoals: z.array(z.string()).min(1, 'Select at least one goal'),
  challenges: z.string().min(10, 'Please describe your challenges'),
  integrationApproach: z.string().min(1, 'Please select an integration approach'),
  insightPreferences: z.array(z.string()).min(1, 'Select at least one insight preference'),
  privacyRequirements: z.string(),
  timeline: z.string().min(1, 'Please select a timeline'),
  decisionMaker: z.string().min(2, 'Please enter the decision-maker name'),
  fullName: z.string().min(2, 'Full name is required'),
  title: z.string().min(2, 'Title is required'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function Partners() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      companyName: '',
      organizationType: '',
      websiteUrl: '',
      headquarters: '',
      partnershipGoals: [],
      challenges: '',
      integrationApproach: '',
      insightPreferences: [],
      privacyRequirements: '',
      timeline: '',
      decisionMaker: '',
      fullName: '',
      title: '',
      email: '',
      phone: '',
    },
  });

  const onSubmit = (data: FormData) => {
    console.log('Partner form submitted:', data);
    setIsSubmitted(true);
    toast({
      title: "Interest submitted",
      description: "We'll review your information and reach out soon.",
    });
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen gradient-hero">
        <Header />
        <main className="container px-4 py-16">
          <div className="max-w-2xl mx-auto text-center">
            <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12 text-primary" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Thank You
            </h1>
            <p className="text-lg text-muted-foreground mb-6">
              Your interest has been received. Our team will review your information and reach out with next steps. No personal data is stored beyond this submission.
            </p>
            <Link to="/">
              <Button variant="outline" size="lg">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero">
      <Header />
      
      <main className="container px-4 py-12">
        {/* Header Section */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <Link to="/" className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          
          <Badge variant="outline" className="mb-4">
            <Handshake className="w-3.5 h-3.5 mr-1.5" />
            Partnership Program
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Join the Fresh Food Movement
          </h1>
          <p className="text-lg text-muted-foreground">
            Connect with millions of consumers who care about freshness, sustainability, and smart spending.
          </p>
        </div>

        {/* Privacy Highlight */}
        <div className="max-w-2xl mx-auto mb-10 p-6 rounded-2xl bg-gradient-to-br from-primary/5 to-fresh/5 border border-primary/10">
          <div className="flex items-center gap-3 mb-3">
            <ShieldCheck className="w-6 h-6 text-primary" />
            <h3 className="font-bold text-foreground">Privacy-First Partnership Model</h3>
          </div>
          <p className="text-muted-foreground text-sm leading-relaxed">
            We act as a trusted middle layer. Partners receive <strong>anonymous, aggregate insights</strong> — 
            never individual user data. Users control what's shared. This builds trust and ensures compliance 
            with privacy regulations worldwide.
          </p>
        </div>

        {/* Partner Types */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-12">
          {potentialPartners.map((partner) => (
            <div 
              key={partner.name}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border text-sm"
            >
              <span>{partner.emoji}</span>
              <span className="text-muted-foreground">{partner.name}</span>
            </div>
          ))}
        </div>

        {/* Form Section */}
        <Card className="max-w-4xl mx-auto shadow-card">
          <CardContent className="p-8">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-3">
                <Store className="w-6 h-6 text-primary" />
                <h2 className="text-2xl font-bold text-foreground">Partner Interest Form</h2>
              </div>
              <p className="text-muted-foreground">
                Tell us a bit about your organization and your goals. This helps us assess alignment and recommend the best integration path. All information submitted is confidential and never shared.
              </p>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
                
                {/* Section 1: Organization Information */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Organization Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your company name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="organizationType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Organization Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="grocery-chain">Grocery Chain</SelectItem>
                              <SelectItem value="organic-brand">Organic Brand</SelectItem>
                              <SelectItem value="health-org">Health Organization</SelectItem>
                              <SelectItem value="gov-program">Government Program</SelectItem>
                              <SelectItem value="producer">Producer / Farm Co-op</SelectItem>
                              <SelectItem value="sustainability">Sustainability Initiative</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="websiteUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Website URL</FormLabel>
                          <FormControl>
                            <Input placeholder="https://example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="headquarters"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Headquarters Location</FormLabel>
                          <FormControl>
                            <Input placeholder="City, Country" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Section 2: Partnership Goals */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Partnership Goals
                  </h3>
                  
                  <FormField
                    control={form.control}
                    name="partnershipGoals"
                    render={() => (
                      <FormItem>
                        <FormLabel>What is your primary goal for partnering with FreshTrack?</FormLabel>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                          {partnershipGoals.map((goal) => (
                            <FormField
                              key={goal.id}
                              control={form.control}
                              name="partnershipGoals"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(goal.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, goal.id])
                                          : field.onChange(field.value?.filter((value) => value !== goal.id));
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal cursor-pointer">
                                    {goal.label}
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="challenges"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Describe the challenges you're trying to solve</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Tell us about your current challenges and what you hope to achieve..." 
                            className="min-h-[120px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Section 3: Data & Integration Preferences */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Data & Integration Preferences
                  </h3>
                  
                  <FormField
                    control={form.control}
                    name="integrationApproach"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred integration approach</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select approach" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="email-alerts">Email alerts</SelectItem>
                            <SelectItem value="api-feed">API data feed</SelectItem>
                            <SelectItem value="monthly-summary">Monthly analytics summary</SelectItem>
                            <SelectItem value="display-integration">In-store or digital display integration</SelectItem>
                            <SelectItem value="exploration">Exploration only</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="insightPreferences"
                    render={() => (
                      <FormItem>
                        <FormLabel>Which insights matter most?</FormLabel>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                          {insightPreferences.map((insight) => (
                            <FormField
                              key={insight.id}
                              control={form.control}
                              name="insightPreferences"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(insight.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, insight.id])
                                          : field.onChange(field.value?.filter((value) => value !== insight.id));
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal cursor-pointer">
                                    {insight.label}
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Section 4: Compliance & Timeline */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Compliance & Timeline
                  </h3>
                  
                  <FormField
                    control={form.control}
                    name="privacyRequirements"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Existing data privacy requirements we should know about</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="e.g., GDPR compliance, HIPAA, specific regional requirements..." 
                            className="min-h-[100px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="timeline"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expected partnership timeline</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select timeline" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="immediate">Immediate</SelectItem>
                              <SelectItem value="30-days">30 days</SelectItem>
                              <SelectItem value="60-90-days">60–90 days</SelectItem>
                              <SelectItem value="6-months">6 months</SelectItem>
                              <SelectItem value="exploring">Exploring only</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="decisionMaker"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Decision-maker or primary contact</FormLabel>
                          <FormControl>
                            <Input placeholder="Name of decision-maker" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Section 5: Contact Details */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Contact Details
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your full name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input placeholder="Your job title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="you@company.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone (optional)</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="+1 (555) 000-0000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <Button type="submit" variant="hero" size="lg" className="w-full">
                  Submit Partnership Interest
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Privacy Footer */}
        <div className="max-w-4xl mx-auto mt-8 text-center">
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            FreshTrack only uses anonymous, aggregate insights. Individual user data is never shared.
          </p>
        </div>
      </main>
    </div>
  );
}
