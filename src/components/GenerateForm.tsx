import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Sparkles, Loader2 } from "lucide-react";

interface GenerateFormProps {
  onJobCreated: () => void;
}

const GenerateForm = ({ onJobCreated }: GenerateFormProps) => {
  const [mainKeyword, setMainKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [language, setLanguage] = useState("english");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("content_jobs")
        .insert({
          user_id: user.id,
          main_keyword: mainKeyword,
          secondary_keywords: secondaryKeywords || null,
          language,
          status: "queued",
        });

      if (error) throw error;

      toast.success("Content generation started!");
      setMainKeyword("");
      setSecondaryKeywords("");
      onJobCreated();
    } catch (error: any) {
      toast.error(error.message || "Failed to create job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          Generate Content
        </CardTitle>
        <CardDescription>
          Enter your keywords and let AI create SEO-optimized content
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mainKeyword">Main Keyword *</Label>
            <Input
              id="mainKeyword"
              placeholder="e.g., Best AI Tools 2025"
              value={mainKeyword}
              onChange={(e) => setMainKeyword(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="secondaryKeywords">Secondary Keywords (Optional)</Label>
            <Input
              id="secondaryKeywords"
              placeholder="e.g., artificial intelligence, automation, productivity"
              value={secondaryKeywords}
              onChange={(e) => setSecondaryKeywords(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="language">Language *</Label>
            <Select value={language} onValueChange={setLanguage} disabled={loading}>
              <SelectTrigger id="language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="english">English</SelectItem>
                <SelectItem value="polish">Polish</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating job...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Article
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default GenerateForm;
