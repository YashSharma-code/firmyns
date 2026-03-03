import { useState } from "react";
import { AGREEMENT_TEMPLATES, type AgreementTemplate } from "@/lib/agreement-templates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Download, Wand2, ArrowLeft, ArrowRight, Copy, CheckCircle2 } from "lucide-react";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";

export default function AgreementTemplatesTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [selected, setSelected] = useState<AgreementTemplate | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0); // 0 = fields, 1 = preview
  const [copied, setCopied] = useState(false);

  const openWizard = (template: AgreementTemplate) => {
    setSelected(template);
    setValues({
      company_name: company?.name || "",
      company_address: "",
      effective_date: new Date().toISOString().split("T")[0],
    });
    setStep(0);
    setWizardOpen(true);
  };

  const openPreview = (template: AgreementTemplate) => {
    setSelected(template);
    setValues({
      company_name: company?.name || "",
      effective_date: new Date().toISOString().split("T")[0],
    });
    setPreviewOpen(true);
  };

  const generatedContent = selected ? selected.generateContent(values) : "";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedContent);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selected?.id || "agreement"}-draft.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "Open in any text editor or paste into Google Docs/Word." });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4">
        <p className="text-sm text-amber-800 dark:text-amber-200">
          <strong>⚠️ Legal Disclaimer:</strong> These templates are provided for reference purposes only and do not constitute legal advice. 
          Please review all agreements with a qualified legal professional before signing.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {AGREEMENT_TEMPLATES.map(t => (
          <Card key={t.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-base">{t.title}</CardTitle>
                <Badge variant="outline" className="text-xs">{t.category}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">{t.description}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openPreview(t)} className="gap-1.5">
                  <FileText className="h-3.5 w-3.5" /> View Template
                </Button>
                <Button size="sm" onClick={() => openWizard(t)} className="gap-1.5">
                  <Wand2 className="h-3.5 w-3.5" /> Fill & Generate
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Interactive Wizard */}
      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{selected?.title} — {step === 0 ? "Fill Details" : "Preview & Download"}</DialogTitle>
          </DialogHeader>

          {step === 0 && selected && (
            <ScrollArea className="flex-1 max-h-[60vh] pr-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                {selected.fields.map(f => (
                  <div key={f.key} className={`space-y-1.5 ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
                    <Label className="text-sm">
                      {f.label} {f.required && <span className="text-destructive">*</span>}
                    </Label>
                    {f.type === "select" ? (
                      <Select value={values[f.key] || ""} onValueChange={v => setValues(prev => ({ ...prev, [f.key]: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                        <SelectContent>
                          {f.options?.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    ) : f.type === "textarea" ? (
                      <Textarea
                        value={values[f.key] || ""}
                        onChange={e => setValues(prev => ({ ...prev, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                        rows={3}
                      />
                    ) : (
                      <Input
                        type={f.type}
                        value={values[f.key] || ""}
                        onChange={e => setValues(prev => ({ ...prev, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                      />
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          {step === 1 && (
            <ScrollArea className="flex-1 max-h-[60vh] pr-4">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{generatedContent}</ReactMarkdown>
              </div>
            </ScrollArea>
          )}

          <div className="flex justify-between items-center pt-4 border-t">
            {step === 0 ? (
              <>
                <div />
                <Button onClick={() => setStep(1)} className="gap-1.5">
                  Preview <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setStep(0)} className="gap-1.5">
                  <ArrowLeft className="h-4 w-4" /> Edit
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleCopy} className="gap-1.5">
                    {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                  <Button onClick={handleDownload} className="gap-1.5">
                    <Download className="h-4 w-4" /> Download
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Static Preview */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{selected?.title} — Template Preview</DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 max-h-[70vh] pr-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown>{generatedContent}</ReactMarkdown>
            </div>
          </ScrollArea>
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={handleCopy} className="gap-1.5">
              {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              Copy
            </Button>
            <Button onClick={() => { setPreviewOpen(false); if (selected) openWizard(selected); }} className="gap-1.5">
              <Wand2 className="h-4 w-4" /> Customize
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
