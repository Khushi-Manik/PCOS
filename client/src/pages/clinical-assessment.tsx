import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Activity, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";

const clinicalFormSchema = z.object({
  age: z.coerce.number().min(12).max(100),
  weight: z.coerce.number().min(20).max(300),
  height: z.coerce.number().min(100).max(250),
  cycleLength: z.preprocess(
    (val) => val === '' || val === null || val === undefined ? undefined : Number(val),
    z.number().min(15).max(90).optional()
  ),
  cycleRegularity: z.enum(["regular", "irregular"]),
  hairGrowth: z.boolean().default(false),
  pimples: z.boolean().default(false),
  hairLoss: z.boolean().default(false),
  weightGain: z.boolean().default(false),
  skinDarkening: z.boolean().default(false),
  marriageStatus: z.preprocess(
    (val) => val === '' || val === null || val === undefined ? undefined : Number(val),
    z.number().min(0).max(50).optional()
  ),
  fastFood: z.boolean().default(false),
});

type ClinicalFormData = z.infer<typeof clinicalFormSchema>;

export default function ClinicalAssessment() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<any>(null);

  const form = useForm<ClinicalFormData>({
    resolver: zodResolver(clinicalFormSchema),
    defaultValues: {
      age: 25,
      weight: 60,
      height: 165,
      cycleLength: undefined,
      cycleRegularity: "regular",
      hairGrowth: false,
      pimples: false,
      hairLoss: false,
      weightGain: false,
      skinDarkening: false,
      marriageStatus: undefined,
      fastFood: false,
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: ClinicalFormData) => {
      const response = await apiRequest("POST", "/api/clinical/predict", data);
      const result = await response.json();
      console.log('API Response:', result);
      console.log('BMI:', result.bmi);
      console.log('Cycle Regularity:', result.cycleRegularity);
      console.log('Has PCOS:', result.hasPcos);
      console.log('Confidence:', result.confidence);
      return result;
    },
    onSuccess: (data) => {
      console.log('Setting results:', data);
      setResults(data);
      setShowResults(true);
      queryClient.invalidateQueries({ queryKey: ["/api/assessments/recent"] });
      toast({
        title: "Assessment Complete",
        description: "Your clinical assessment has been analyzed successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to analyze assessment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ClinicalFormData) => {
    mutation.mutate(data);
  };

  if (showResults && results) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Button
            variant="ghost"
            className="mb-6"
            onClick={() => setShowResults(false)}
            data-testid="button-back-to-form"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Form
          </Button>

          <Card className="border-2">
            <CardHeader className="text-center pb-6">
              <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${
                results.hasPcos ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'
              }`}>
                <Activity className={`w-10 h-10 ${
                  results.hasPcos ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                }`} />
              </div>
              <CardTitle className="text-3xl font-heading mb-2">
                {results.hasPcos ? 'PCOS Indicators Detected' : 'No PCOS Indicators'}
              </CardTitle>
              <CardDescription className="text-base">
                Based on the clinical data provided
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {results.confidence !== null && results.confidence !== undefined && (
                <div className="bg-muted/50 p-6 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Confidence Score</span>
                    <span className="text-2xl font-bold">{(results.confidence * 100).toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-background rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-primary h-full transition-all duration-500"
                      style={{ width: `${results.confidence * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-card border rounded-lg">
                  <div className="text-2xl font-bold mb-1">
                    {results.bmi !== null && results.bmi !== undefined ? results.bmi.toFixed(1) : 'N/A'}
                  </div>
                  <div className="text-sm text-muted-foreground">BMI</div>
                </div>
                <div className="p-4 bg-card border rounded-lg">
                  <div className="text-2xl font-bold mb-1 capitalize">
                    {results.cycleRegularity || 'N/A'}
                  </div>
                  <div className="text-sm text-muted-foreground">Cycle Regularity</div>
                </div>
              </div>

              <div className="p-6 bg-muted/30 rounded-lg border-l-4 border-primary">
                <h3 className="font-semibold mb-2">Next Steps</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {results.hasPcos
                    ? 'Consider uploading an ultrasound image for further analysis and consult with a healthcare provider for a comprehensive evaluation.'
                    : 'While no PCOS indicators were detected, if you have concerns, please consult with a healthcare provider for a comprehensive evaluation.'}
                </p>
                <div className="flex gap-3">
                  <Link href="/ultrasound">
                    <Button data-testid="button-upload-ultrasound">Upload Ultrasound</Button>
                  </Link>
                  <Link href="/chat">
                    <Button variant="outline" data-testid="button-chat-now">Get Lifestyle Guidance</Button>
                  </Link>
                </div>
              </div>

              <div className="text-xs text-muted-foreground p-4 bg-muted/30 rounded">
                <strong>Disclaimer:</strong> This is a screening tool and not a diagnostic tool. Results should be discussed with a qualified healthcare provider.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="mb-4" data-testid="button-back-home">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-4xl font-bold font-heading mb-2">Clinical Assessment</h1>
          <p className="text-muted-foreground">
            Complete this PCOS risk assessment with 13 key health parameters.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-heading">Basic Information</CardTitle>
                <CardDescription>Your personal health metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="age"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Age *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="25"
                            {...field}
                            data-testid="input-age"
                          />
                        </FormControl>
                        <FormDescription>years</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="60"
                            {...field}
                            data-testid="input-weight"
                          />
                        </FormControl>
                        <FormDescription>kg</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Height *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="165"
                            {...field}
                            data-testid="input-height"
                          />
                        </FormControl>
                        <FormDescription>cm</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Menstrual Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-heading">Menstrual Information</CardTitle>
                <CardDescription>Information about your menstrual cycle</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="cycleLength"
                    render={({ field: { value, onChange, ...field } }) => (
                      <FormItem>
                        <FormLabel>Cycle Length</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="28"
                            value={value ?? ''}
                            onChange={onChange}
                            {...field}
                            data-testid="input-cycle-length"
                          />
                        </FormControl>
                        <FormDescription>days (optional)</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="cycleRegularity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cycle Regularity *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-cycle-regularity">
                              <SelectValue placeholder="Select regularity" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="regular">Regular (R)</SelectItem>
                            <SelectItem value="irregular">Irregular (I)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Clinical Symptoms */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-heading">Clinical Symptoms</CardTitle>
                <CardDescription>Check all symptoms that apply to you</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="hairGrowth"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-hair-growth"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Excessive Hair Growth (Hirsutism)</FormLabel>
                        <FormDescription>
                          Abnormal hair growth on face, chest, or back
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pimples"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-pimples"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Pimples/Acne</FormLabel>
                        <FormDescription>
                          Persistent acne or pimples
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="hairLoss"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-hair-loss"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Hair Loss</FormLabel>
                        <FormDescription>
                          Thinning or hair loss (especially male-pattern baldness)
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="weightGain"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-weight-gain"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Unexplained Weight Gain</FormLabel>
                        <FormDescription>
                          Recent or persistent weight gain without change in diet
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="skinDarkening"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-skin-darkening"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Skin Darkening</FormLabel>
                        <FormDescription>
                          Dark patches of skin (especially in neck, armpits, groin)
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="fastFood"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-fast-food"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Regular Fast Food Consumption</FormLabel>
                        <FormDescription>
                          Do you consume fast food regularly (3+ times per week)?
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Lifestyle Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-heading">Lifestyle Information</CardTitle>
                <CardDescription>Additional lifestyle factors</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="marriageStatus"
                  render={({ field: { value, onChange, ...field } }) => (
                    <FormItem>
                      <FormLabel>Years Since Marriage</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          value={value ?? ''}
                          onChange={onChange}
                          {...field}
                          data-testid="input-marriage-status"
                        />
                      </FormControl>
                      <FormDescription>Optional - Leave blank if not applicable</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-assessment"
            >
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mutation.isPending ? 'Analyzing...' : 'Analyze Assessment'}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
