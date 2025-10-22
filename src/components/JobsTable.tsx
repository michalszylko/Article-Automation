import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Eye, RotateCcw, Download, Loader2, FileText } from "lucide-react";
import { format } from "date-fns";

interface Job {
  id: string;
  main_keyword: string;
  secondary_keywords: string | null;
  language: string;
  status: "queued" | "processing" | "completed" | "error";
  content: string | null;
  error_message: string | null;
  created_at: string;
}

interface JobsTableProps {
  jobs: Job[];
  onJobRetry: () => void;
  onViewContent: (job: Job) => void;
}

const JobsTable = ({ jobs, onJobRetry, onViewContent }: JobsTableProps) => {
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const getStatusBadge = (status: Job["status"]) => {
    const variants = {
      queued: "secondary",
      processing: "default",
      completed: "default",
      error: "destructive",
    } as const;

    const colors = {
      queued: "bg-warning text-warning-foreground",
      processing: "bg-primary text-primary-foreground animate-pulse",
      completed: "bg-success text-success-foreground",
      error: "bg-destructive text-destructive-foreground",
    };

    return (
      <Badge className={colors[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const handleRetry = async (job: Job) => {
    setRetrying(job.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("content_jobs")
        .insert({
          user_id: user.id,
          main_keyword: job.main_keyword,
          secondary_keywords: job.secondary_keywords,
          language: job.language,
          status: "queued",
        });

      if (error) throw error;
      toast.success("Job resubmitted successfully!");
      onJobRetry();
    } catch (error: any) {
      toast.error(error.message || "Failed to retry job");
    } finally {
      setRetrying(null);
    }
  };

  const handleDownloadCSV = async () => {
    setDownloading(true);
    try {
      const completedJobs = jobs.filter(
        (job) => job.status === "completed" && selectedJobs.includes(job.id)
      );

      if (completedJobs.length === 0) {
        toast.error("Please select completed jobs to download");
        return;
      }

      const csvContent = [
        ["Date", "Main Keyword", "Secondary Keywords", "Language", "Content"].join(","),
        ...completedJobs.map((job) =>
          [
            format(new Date(job.created_at), "yyyy-MM-dd HH:mm"),
            `"${job.main_keyword}"`,
            `"${job.secondary_keywords || ""}"`,
            job.language,
            `"${(job.content || "").replace(/"/g, '""')}"`,
          ].join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `content-jobs-${format(new Date(), "yyyy-MM-dd")}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success("CSV downloaded successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to download CSV");
    } finally {
      setDownloading(false);
    }
  };

  const toggleJobSelection = (jobId: string) => {
    setSelectedJobs((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  const toggleAllJobs = () => {
    const completedJobIds = jobs.filter((job) => job.status === "completed").map((job) => job.id);
    setSelectedJobs((prev) =>
      prev.length === completedJobIds.length ? [] : completedJobIds
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Content Jobs
            </CardTitle>
            <CardDescription>View and manage your content generation jobs</CardDescription>
          </div>
          <Button
            onClick={handleDownloadCSV}
            disabled={downloading || selectedJobs.length === 0}
            size="sm"
          >
            {downloading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Download CSV ({selectedJobs.length})
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {jobs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No jobs yet. Create your first content generation job!</p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        jobs.filter((job) => job.status === "completed").length > 0 &&
                        selectedJobs.length ===
                          jobs.filter((job) => job.status === "completed").length
                      }
                      onCheckedChange={toggleAllJobs}
                    />
                  </TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Main Keyword</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedJobs.includes(job.id)}
                        onCheckedChange={() => toggleJobSelection(job.id)}
                        disabled={job.status !== "completed"}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {format(new Date(job.created_at), "MMM dd, yyyy HH:mm")}
                    </TableCell>
                    <TableCell>{job.main_keyword}</TableCell>
                    <TableCell className="capitalize">{job.language}</TableCell>
                    <TableCell>{getStatusBadge(job.status)}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {job.status === "completed" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onViewContent(job)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      )}
                      {job.status === "error" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRetry(job)}
                          disabled={retrying === job.id}
                        >
                          {retrying === job.id ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <RotateCcw className="w-4 h-4 mr-1" />
                          )}
                          Retry
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default JobsTable;
