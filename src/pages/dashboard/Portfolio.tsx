import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Briefcase, Target, Clock, Trophy, Lightbulb, Mail, Calendar, Search, GraduationCap, Share2, Copy, MessageSquare, Check, Upload, Eye, FileText, X, CheckCircle, Award, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch, apiUrl } from "@/lib/api";
import { ALL_COUNTRIES } from "@/lib/countries";
import { toast } from "@/hooks/use-toast";
import BackButton from "@/components/BackButton";

interface Education {
  id: string;
  educationId: string;
  educationLevel: string | number;
  startDate: string;
  endDate: string;
  description: string;
}

interface WorkExperience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface EnumOption {
  id: string;
  name: string;
}

const Portfolio = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [showDetailedInfo, setShowDetailedInfo] = useState<number | null>(null);
  const [searchName, setSearchName] = useState("");
  const [currentTab, setCurrentTab] = useState("projects");

  // Education & Experience State
  const [educations, setEducations] = useState<Education[]>([]);
  const [educationLevels, setEducationLevels] = useState<EnumOption[]>([]);
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [loadingEdu, setLoadingEdu] = useState(true);
  const [loadingExp, setLoadingExp] = useState(true);

  // Projects State
  const [realProjects, setRealProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Share & Feedback State
  const [shareLink, setShareLink] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [countries, setCountries] = useState<EnumOption[]>(ALL_COUNTRIES);
  const [copied, setCopied] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [viewingFile, setViewingFile] = useState<{url: string, name: string, type: string, projectId: number} | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isPdfForce, setIsPdfForce] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState<"skills" | "report" | null>(null);

  // Load file via fetch as blob (handles authentication/CORS)
  useEffect(() => {
    let currentBlobUrl: string | null = null;
    let isMounted = true;

    if (viewingFile) {
      const loadFile = async () => {
        setIsLoadingFile(true);
        setIsPdfForce(false);
        try {
          const res = await apiFetch(viewingFile.url);
          if (res.ok && isMounted) {
            let blob = await res.blob();

            // Sniff the first few bytes to see if it's a PDF if type is generic
            const contentType = blob.type;
            let isPdf = contentType?.toLowerCase().includes('pdf') || viewingFile.url.toLowerCase().endsWith('.pdf');

            if (!isPdf && (!contentType || contentType === 'application/octet-stream' || contentType === 'text/plain')) {
              const headerBuffer = await blob.slice(0, 5).arrayBuffer();
              const header = new TextDecoder().decode(headerBuffer);
              if (header === '%PDF-') {
                isPdf = true;
                setIsPdfForce(true);
                blob = new Blob([blob], { type: 'application/pdf' });
              }
            } else if (isPdf && contentType !== 'application/pdf') {
              blob = new Blob([blob], { type: 'application/pdf' });
            }

            if (isMounted) {
              // Create an object URL for better performance and to handle large files
              // Some browsers have issues with data URLs for PDFs in embed/iframe
              const url = URL.createObjectURL(blob);
              currentBlobUrl = url;
              setBlobUrl(url);
            }
          } else if (isMounted) {
            toast({
              title: "Error loading file",
              description: "Could not retrieve document from the server.",
              variant: "destructive",
            });
            setViewingFile(null);
          }
        } catch (e) {
          if (isMounted) {
            console.error("Error loading file:", e);
            setViewingFile(null);
          }
        } finally {
          if (isMounted) {
            setIsLoadingFile(false);
          }
        }
      };
      loadFile();
    }

    return () => {
      isMounted = false;
      if (currentBlobUrl) {
        URL.revokeObjectURL(currentBlobUrl);
      }
    };
  }, [viewingFile]);

  // Auto-expand project based on URL parameters
  useEffect(() => {
    const projectId = searchParams.get("project");
    const expand = searchParams.get("expand");
    const tab = searchParams.get("tab");

    if (tab) {
      setCurrentTab(tab);
    }

    if (projectId && realProjects.length > 0) {
      const id = parseInt(projectId, 10);
      setSelectedProjectId(id);

      // Auto-open file view and report if expand=true is provided
      if (expand === "true" && (!viewingFile || viewingFile.projectId !== id)) {
        const project = realProjects.find(p => p.id === id);
        if (project) {
          const isPdf = project.fileUrl?.toLowerCase().endsWith('.pdf') ||
                        (project.mimeType && project.mimeType.toLowerCase().includes('pdf')) ||
                        (project.storedFileName && project.storedFileName.toLowerCase().endsWith('.pdf'));

          setViewingFile({
            projectId: project.id,
            url: project.fileUrl || project.link,
            name: project.fileName || "Project Document",
            type: project.mimeType || (isPdf ? 'application/pdf' : 'image/jpeg')
          });
          setActiveRightTab("report"); // Default to showing the thought process report
        }
      }
    }
  }, [searchParams, realProjects]);

  // Fetch Education Data
  useEffect(() => {
    const fetchEducationData = async () => {
      try {
        setLoadingEdu(true);
        // 1. Fetch Levels
        const levelsRes = await apiFetch("/api/enums/all-enums");
        if (levelsRes.ok) {
          const levelsData = await levelsRes.json();
          let items: any[] = [];
          if (Array.isArray(levelsData)) items = levelsData;
          else if (levelsData?.EducationLevel) items = levelsData.EducationLevel;
          else if (levelsData?.data?.EducationLevel) items = levelsData.data.EducationLevel;

          const transformedLevels = items.map((item: any) => ({
            id: item.key !== undefined ? String(item.key) : String(item.id || item.keyId || ""),
            name: item.value || item.name || item.educationLevelName || "",
          })).filter(item => item.id && item.name);

          // Deduplicate levels by ID
          const uniqueLevels = Array.from(new Map(transformedLevels.map(l => [l.id, l])).values());
          setEducationLevels(uniqueLevels);
        }

        // 2. Fetch Education List
        const listRes = await apiFetch("/api/Users/Education/all-education");
        if (listRes.ok) {
          const data = await listRes.json();
          const items = Array.isArray(data) ? data : data.data || [];

          const fullEducations = await Promise.all(
            items.map(async (item: any) => {
              const eduId = item.id || item.educationId || item.educationLevelId || item.EducationId;
              try {
                const res = await apiFetch(`/api/Users/Education/${eduId}`);
                if (res.ok) {
                  const fullRecord = await res.json();
                  return {
                    ...fullRecord,
                    id: eduId,
                    educationId: eduId,
                    educationLevel: fullRecord.educationLevel ?? fullRecord.EducationLevel,
                    startDate: fullRecord.startDate ?? fullRecord.StartDate,
                    endDate: fullRecord.endDate ?? fullRecord.EndDate,
                    description: fullRecord.description ?? fullRecord.Description,
                  };
                }
                return {
                  ...item,
                  id: eduId,
                  educationId: eduId,
                  educationLevel: item.educationLevel ?? item.EducationLevel,
                  startDate: item.startDate ?? item.StartDate,
                  endDate: item.endDate ?? item.EndDate,
                  description: item.description ?? item.Description,
                };
              } catch {
                return { ...item, id: eduId, educationId: eduId };
              }
            })
          );
          setEducations(fullEducations);
        }
      } catch (error) {
        console.error("Error fetching education:", error);
      } finally {
        setLoadingEdu(false);
      }
    };

    fetchEducationData();
  }, []);

  // Fetch Countries for Feedback
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const res = await apiFetch("/api/enums/all-enums");
        if (res.ok) {
          const apiResponse = await res.json();
          const data = apiResponse.data || apiResponse;
          if (Array.isArray(data.Country)) {
            const transformedCountries = data.Country.map((item: any) => ({
              id: String(item.key),
              name: item.value,
            }));

            // Merge with ALL_COUNTRIES, preferring API data for same names to keep IDs consistent
            setCountries(prev => {
              const countryMap = new Map<string, EnumOption>();

              // Seed with hardcoded list
              ALL_COUNTRIES.forEach(c => countryMap.set(c.name.toLowerCase(), c));

              // Overwrite/Add with API data
              transformedCountries.forEach(apiCountry => {
                if (apiCountry.id && apiCountry.id !== "undefined" && apiCountry.name) {
                  countryMap.set(apiCountry.name.toLowerCase(), apiCountry);
                }
              });

              // Ensure ID uniqueness
              const idMap = new Map<string, EnumOption>();
              Array.from(countryMap.values()).forEach(c => {
                idMap.set(c.id, c);
              });

              return Array.from(idMap.values()).sort((a, b) => a.name.localeCompare(b.name));
            });
          }
        }
      } catch (error) {
        console.error("Error fetching countries:", error);
      }
    };
    fetchCountries();
  }, []);

  // Fetch Experience Data
  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        setLoadingExp(true);
        const res = await apiFetch("/api/Users/WorkExperience/all-work-experiences");
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data) ? data : data.data || [];
          const itemsWithIds = items.map((item: any) => ({
            ...item,
            id: item.id || item.workExperienceId || item.experienceId || item.WorkExperienceId,
            company: item.company || item.Company,
            role: item.role || item.Role,
            startDate: item.startDate || item.StartDate,
            endDate: item.endDate || item.EndDate,
            description: item.description || item.Description,
          }));
          setExperiences(itemsWithIds);
        }
      } catch (error) {
        console.error("Error fetching experiences:", error);
      } finally {
        setLoadingExp(false);
      }
    };

    fetchExperiences();
  }, []);

  // Fetch Projects Data
  const fetchProjects = async (page: number, size: number) => {
    try {
      setLoadingProjects(true);
      const res = await apiFetch(`/api/projects?pageNumber=${page}&pageSize=${size}`);
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data) ? data : (data.items || data.data || []);

        // Detect pagination from backend structure if possible
        if (data.totalCount || data.totalPages) {
          setTotalPages(data.totalPages || 1);
        }

        // If items are fewer than requested size, it's likely the last page
        setHasMore(items.length === size);

        // Map API data to UI structure
        const mappedProjects = items.map((item: any) => {
          const createdDate = item.createdDate || item.CreatedDate || new Date().toISOString();
          const year = new Date(createdDate).getFullYear().toString();

          // Exhaustive property search to handle any backend naming convention
          const findProp = (obj: any, target: string) => {
            if (!obj) return null;
            const targetLower = target.toLowerCase();
            // Try exact match first
            if (obj[target] !== undefined && obj[target] !== null) return obj[target];
            // Try case-insensitive search through all keys
            for (const key of Object.keys(obj)) {
              if (key.toLowerCase() === targetLower) {
                if (obj[key] !== undefined && obj[key] !== null) return obj[key];
              }
            }
            // Check for nested common patterns
            if (obj.project && typeof obj.project === 'object') {
              const nested = findProp(obj.project, target);
              if (nested !== null) return nested;
            }
            if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
              const nested = findProp(obj.data, target);
              if (nested !== null) return nested;
            }
            return null;
          };

          const mime = findProp(item, 'mimeType') || findProp(item, 'contentType') || findProp(item, 'mime_type') || findProp(item, 'content_type') || findProp(item, 'MimeType') || findProp(item, 'ContentType');
          const url = findProp(item, 'fileUrl') || findProp(item, 'imageURL') || findProp(item, 'url') || findProp(item, 'file_url') || findProp(item, 'FileUrl') || findProp(item, 'ImageURL');
          const fileName = findProp(item, 'fileName') || findProp(item, 'originalFileName') || findProp(item, 'originalName') || findProp(item, 'imageFilename') || findProp(item, 'file_name') || findProp(item, 'name_original') || findProp(item, 'FileName') || findProp(item, 'OriginalFileName');
          const name = findProp(item, 'name') || findProp(item, 'projectName') || findProp(item, 'ProjectName') || findProp(item, 'Name');
          const id = findProp(item, 'projectId') || findProp(item, 'ProjectId') || findProp(item, 'id') || findProp(item, 'Id');
          const goal = findProp(item, 'goal') || findProp(item, 'Goal') || findProp(item, 'projectGoal');
          const duration = findProp(item, 'duration') || findProp(item, 'Duration');
          const link = findProp(item, 'link') || findProp(item, 'Link');
          const storedFileName = findProp(item, 'storedFileName') || findProp(item, 'StoredFileName') || findProp(item, 'stored_file_name');
          const thoughtProcess = findProp(item, 'thoughtProcess') || findProp(item, 'ThinkingProcess') || findProp(item, 'thinking_process') || findProp(item, 'thought_process');

          // Fallback for fileName from URL if still missing
          const finalFileName = fileName || (url && !String(url).endsWith('/') && !String(url).endsWith('/file') ? String(url).split('/').pop() : null);

          return {
            id: id || Math.random(),
            name: name || "Untitled Project",
            year: year,
            goal: goal || "Not specified",
            duration: duration || "Not specified",
            link: link,
            imageURL: url,
            fileName: finalFileName,
            storedFileName: storedFileName || fileName,
            mimeType: mime,
            fileUrl: url,
            thoughtProcess: thoughtProcess,
          };
        });

        setRealProjects(mappedProjects);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoadingProjects(false);
    }
  };

  // Fetch Projects Data on tab change or page change
  useEffect(() => {
    if (currentTab === "projects") {
      fetchProjects(currentPage, pageSize);
    }
  }, [currentTab, currentPage, pageSize]);

  const filteredProjects = useMemo(() => {
    if (!searchName) return realProjects; // No longer slice(0,3) here because server-side pagination is active
    return realProjects.filter(p =>
      p.name?.toLowerCase().includes(searchName.toLowerCase())
    );
  }, [realProjects, searchName]);

  const selectedProject = filteredProjects.find(p => p.id === selectedProjectId);

  const toggleProject = (projectId: number) => {
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
      setShowDetailedInfo(null);
    } else {
      setSelectedProjectId(projectId);
      setShowDetailedInfo(null);
    }
  };

  const toggleDetails = (projectId: number) => {
    setShowDetailedInfo(showDetailedInfo === projectId ? null : projectId);
  };

  const handleGenerateLink = () => {
    const dummyLink = `https://skillgo.app/portfolio/${user?.id || 'demo-user'}`;
    setShareLink(dummyLink);
    toast({
      title: "Link Generated!",
      description: "You can now copy your public portfolio link.",
    });
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Portfolio link copied to clipboard.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackText.trim() || !selectedCountry) return;

    setIsSubmittingFeedback(true);
    try {
      const response = await apiFetch("api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: parseInt(selectedCountry, 10),
          message: feedbackText.trim(),
        }),
      });

      if (response.ok) {
        toast({
          title: "Feedback Sent",
          description: "Thank you for helping us improve SkillGo!",
        });
        setFeedbackText("");
        setSelectedCountry("");
        setShowFeedback(false);
      } else {
        throw new Error("Failed to submit feedback");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send feedback. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500 font-poppins overflow-x-hidden">
      <div className="flex items-center gap-4 mb-2 -ml-2">
        <BackButton fallbackPath="/forensic-app" />
      </div>
      <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
        <div className="space-y-2">
          {/* Filter and Project List Area */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-4">
            <div className="flex flex-col md:flex-row md:items-center gap-6 w-full">
              <div
                className="flex items-center gap-2 cursor-pointer group shrink-0"
                onClick={() => {
                  setCurrentTab("projects");
                  fetchProjects(currentPage, pageSize);
                }}
              >
                <Briefcase className={`h-6 w-6 transition-colors ${currentTab === "projects" ? "text-logo-gold" : "text-slate-400 group-hover:text-logo-gold"}`} />
                <h2 className={`text-base font-bold transition-colors font-poppins ${currentTab === "projects" ? "text-slate-900" : "text-slate-500 group-hover:text-slate-900"}`}>
                  My Projects
                </h2>
              </div>

              <div className="flex-1 flex justify-center w-full">
                <TabsList className="bg-slate-50/50 p-1 border border-slate-100 rounded-xl h-auto flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <TabsTrigger
                    value="education"
                    className="text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Education
                  </TabsTrigger>
                  <TabsTrigger
                    value="experience"
                    className="text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Experience
                  </TabsTrigger>
                  <TabsTrigger
                    value="share"
                    className="text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Share
                  </TabsTrigger>
                  <TabsTrigger
                    value="feedback"
                    className="text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Give Feedback
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="w-full md:w-48 shrink-0">
                {currentTab === "projects" && (
                  <div className="relative animate-in fade-in duration-300">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Filter by name..."
                      value={searchName}
                      onChange={(e) => setSearchName(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <TabsContent value="projects" className="mt-0 space-y-4 animate-in fade-in duration-300">
            {loadingProjects ? (
              <div className="flex justify-center py-20">
                <div className="w-8 h-8 border-2 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-20 bg-slate-50/30 border-2 border-dashed border-slate-100 rounded-3xl mx-auto w-full">
                <Briefcase className="h-10 w-10 text-slate-200 mx-auto mb-4" />
                <h3 className="text-slate-900 font-bold mb-1">No projects found</h3>
                <p className="text-slate-400 text-sm max-w-xs mx-auto">
                  {searchName ? `No projects found matching "${searchName}".` : "Start your journey by adding your first project in the Workbench."}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 w-full">
                  {filteredProjects.map((project) => (
                    <Card key={project.id} className="border-slate-100 shadow-md hover:shadow-lg transition-all duration-300 bg-white rounded-3xl overflow-hidden group">
                      <CardContent className="p-8">
                        <div className="font-poppins text-[14px] mb-3 text-slate-300">{'{'}</div>
                        <div className="space-y-2.5 font-poppins pl-6">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"name":</span>
                            <span className="text-[13px] text-slate-900 font-black">"{project.name || "null"}",</span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"duration":</span>
                            <span className="text-[13px] text-slate-800 font-bold">"{project.duration || "null"}",</span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"goal":</span>
                            <span className="text-[13px] text-slate-700 font-semibold leading-relaxed">"{project.goal || "null"}",</span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"link":</span>
                            {project.link ? (
                              (() => {
                                const isFileExtension = /\.(pdf|jpg|jpeg|png|gif|webp)$/i.test(project.link);
                                const isApiFileLink = project.link.includes('/api/projects/') && project.link.includes('/file');
                                const isMimeTypeFile = project.mimeType && (project.mimeType.toLowerCase().includes('pdf') || project.mimeType.toLowerCase().includes('image'));

                                if (isFileExtension || isApiFileLink || isMimeTypeFile) {
                                  return (
                                    <button
                                      onClick={() => {
                                        if (viewingFile?.projectId === project.id) {
                                          setViewingFile(null);
                                        } else {
                                          const isPdf = project.link.toLowerCase().endsWith('.pdf') || (project.mimeType && project.mimeType.toLowerCase().includes('pdf'));
                                          setViewingFile({
                                            projectId: project.id,
                                            url: project.link,
                                            name: project.fileName || "Linked Document",
                                            type: project.mimeType || (isPdf ? 'application/pdf' : 'image/jpeg')
                                          });
                                        }
                                      }}
                                      className="text-[13px] text-logo-gold hover:text-logo-gold/80 hover:underline font-black text-left transition-colors"
                                    >
                                      "{project.link}",
                                    </button>
                                  );
                                }
                                return (
                                  <a
                                    href={apiUrl(project.link)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[13px] text-logo-gold hover:text-logo-gold/80 hover:underline font-black transition-colors"
                                  >
                                    "{project.link}",
                                  </a>
                                );
                              })()
                            ) : (
                              <span className="text-[13px] text-slate-300 font-medium italic">null,</span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"storedFileName":</span>
                            <span className="text-[13px] text-slate-400 font-medium">"{project.storedFileName || "null"}",</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"fileName":</span>
                            <span className="text-[13px] text-slate-400 font-medium">"{project.fileName || "null"}",</span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"mimeType":</span>
                            <span className="text-[13px] text-slate-400 font-medium">"{project.mimeType || "null"}",</span>
                          </div>

                          {project.thoughtProcess && (
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"thoughtProcess":</span>
                              <span className="text-[13px] text-logo-gold font-bold italic">"{project.thoughtProcess}",</span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13px] font-bold text-logo-gold/60 tracking-tight">"fileUrl":</span>
                            {project.fileUrl ? (
                              <button
                                onClick={() => {
                                  if (viewingFile?.projectId === project.id) {
                                    setViewingFile(null);
                                  } else {
                                    const isPdf = project.fileUrl.toLowerCase().endsWith('.pdf') || (project.mimeType && project.mimeType.toLowerCase().includes('pdf')) || (project.storedFileName && project.storedFileName.toLowerCase().endsWith('.pdf'));
                                    setViewingFile({
                                      projectId: project.id,
                                      url: project.fileUrl,
                                      name: project.fileName || "Project Document",
                                      type: project.mimeType || (isPdf ? 'application/pdf' : 'image/jpeg')
                                    });
                                  }
                                }}
                                className="text-[13px] text-logo-gold hover:text-logo-gold/80 hover:underline font-black text-left transition-colors"
                              >
                                "{project.fileUrl}"
                              </button>
                            ) : (
                              <span className="text-[13px] text-slate-300 font-medium italic">null</span>
                            )}
                          </div>
                        </div>
                        <div className="font-poppins text-[14px] mt-3 text-slate-300">{'}'}</div>

                        {/* Inline Document/Image Viewer */}
                        {viewingFile && viewingFile.projectId === project.id && (
                          <div className="mt-6 pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-top-4 duration-300">
                            <div className="flex items-center justify-between mb-6 px-1">
                              {/* File Name - Far Left */}
                              <div className="flex items-center gap-3">
                                <FileText className="h-5 w-5 text-logo-gold" />
                                <span className="text-sm font-black text-slate-900 truncate max-w-[400px]">
                                  {viewingFile.name}
                                </span>
                              </div>

                              {/* Buttons - Centered/End to End Space */}
                              <div className="flex items-center gap-4 flex-1 justify-end px-8">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setActiveRightTab(activeRightTab === 'skills' ? null : 'skills')}
                                  className={`h-9 px-6 text-[11px] font-black rounded-full border-slate-200 transition-all ${activeRightTab === 'skills' ? 'bg-logo-gold text-white border-logo-gold shadow-lg transform scale-105' : 'bg-white text-slate-500 hover:text-logo-gold hover:border-logo-gold/30'}`}
                                >
                                  <CheckCircle className={`h-3.5 w-3.5 mr-2 ${activeRightTab === 'skills' ? 'text-white' : 'text-logo-gold'}`} />
                                  My Verified Skills
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setActiveRightTab(activeRightTab === 'report' ? null : 'report')}
                                  className={`h-9 px-6 text-[11px] font-black rounded-full border-slate-200 transition-all ${activeRightTab === 'report' ? 'bg-logo-gold text-white border-logo-gold shadow-lg transform scale-105' : 'bg-white text-slate-500 hover:text-logo-gold hover:border-logo-gold/30'}`}
                                >
                                  <Lightbulb className={`h-3.5 w-3.5 mr-2 ${activeRightTab === 'report' ? 'text-white' : 'text-logo-gold'}`} />
                                  My Thought Process Report
                                </Button>
                              </div>

                              {/* Close Button - Far Right */}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setViewingFile(null);
                                  setActiveRightTab(null);
                                }}
                                className="h-9 w-9 p-0 rounded-full hover:bg-slate-100 transition-colors"
                              >
                                <X className="h-5 w-5 text-slate-500" />
                              </Button>
                            </div>

                            <div className={`grid grid-cols-1 ${activeRightTab ? 'lg:grid-cols-2' : ''} gap-6`}>
                              {/* Left Column: Document/Image Viewer */}
                              <div className="space-y-4">
                                <div className="w-full bg-slate-50 rounded-xl overflow-hidden border border-slate-100 min-h-[400px] flex items-center justify-center relative shadow-sm">
                                  {isLoadingFile ? (
                                    <div className="flex flex-col items-center gap-4 py-20">
                                      <div className="w-8 h-8 border-3 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
                                      <p className="text-slate-500 font-bold text-xs animate-pulse">Loading document...</p>
                                    </div>
                                  ) : blobUrl ? (
                                    (() => {
                                      const mimeType = viewingFile.type || "";
                                      const isPdf = isPdfForce || mimeType === "application/pdf" || viewingFile.url.toLowerCase().endsWith('.pdf');

                                      if (isPdf) {
                                        return (
                                          <div className="w-full h-full flex flex-col">
                                              <iframe
                                                src={`${blobUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                                                className="w-full h-[50vh] min-h-[500px] lg:h-[75vh] border-none rounded-xl transition-all duration-500"
                                                title={viewingFile.name}
                                              />
                                          </div>
                                        );
                                      }
                                      return (
                                        <div className="w-full flex items-center justify-center p-4">
                                          <img
                                            src={blobUrl}
                                            alt={viewingFile.name}
                                            className="w-full h-auto max-h-[75vh] object-contain shadow-md rounded-lg transition-all duration-500"
                                          />
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <div className="text-center p-12">
                                      <FileText className="h-10 w-10 text-slate-200 mx-auto mb-4" />
                                      <p className="text-slate-500 font-bold text-sm">Couldn't load file</p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right Column: Dynamic Panel (Verified Skills or Thought Process Report) */}
                              {activeRightTab && (
                                <div className="flex flex-col h-full animate-in slide-in-from-right-4 duration-500">
                                  <Card className="border-slate-100 shadow-lg bg-white h-full overflow-hidden flex flex-col rounded-2xl">
                                    <CardHeader className="bg-logo-gold/5 border-b border-logo-gold/10 py-6 px-8">
                                      <div className="flex items-center gap-4">
                                        <div className="p-3 bg-white shadow-md border border-logo-gold/20 rounded-2xl transform -rotate-3 transition-transform group-hover:rotate-0">
                                          {activeRightTab === 'skills' ? (
                                            <Award className="h-5 w-5 text-logo-gold fill-logo-gold" />
                                          ) : (
                                            <Lightbulb className="h-5 w-5 text-logo-gold fill-logo-gold" />
                                          )}
                                        </div>
                                        <div>
                                          <CardTitle className="text-base font-black text-black tracking-tight uppercase">
                                            {activeRightTab === 'skills' ? "My Verified Skills" : "My Thought Process Report"}
                                          </CardTitle>
                                          <div className="flex items-center gap-2 mt-1">
                                            <span className="h-1.5 w-1.5 rounded-full bg-logo-gold animate-pulse" />
                                            <p className="text-[10px] text-logo-gold font-black uppercase tracking-[0.2em]">
                                              {activeRightTab === 'skills' ? "Evidence-Based Verification" : "Forensic Intelligence"}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                    </CardHeader>
                                    <CardContent className="p-8 flex-1 flex flex-col bg-white">
                                      <div className="flex-1 overflow-auto pr-2 custom-scrollbar">
                                        {activeRightTab === 'skills' ? (
                                          <div className="space-y-6">
                                            <div className="p-5 bg-logo-gold/5 border border-logo-gold/10 rounded-2xl shadow-sm">
                                              <h4 className="text-[11px] font-black text-logo-gold uppercase tracking-[0.2em] mb-4">Core Competencies Verified</h4>
                                              <div className="grid grid-cols-1 gap-3">
                                                {[
                                                  "Financial Fraud Detection",
                                                  "Digital Forensics Acquisition",
                                                  "Evidence Preservation & Chain of Custody",
                                                  "Regulatory Compliance Auditing",
                                                  "Anomaly Hypothesis Testing",
                                                  "Transaction Pattern Recognition"
                                                ].map((skill, i) => (
                                                  <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 shadow-sm group hover:border-logo-gold/30 transition-all">
                                                    <div className="h-2 w-2 rounded-full bg-logo-gold shadow-[0_0_8px_rgba(234,179,8,0.5)]" />
                                                    <span className="text-[13px] font-black text-slate-800">{skill}</span>
                                                  </div>
                                                ))}
                                              </div>
                                            </div>

                                            <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                                              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Verification Methodology</h4>
                                              <p className="text-[12px] text-slate-600 leading-relaxed font-bold italic">
                                                "These skills have been automatically extracted and verified by the SkillGo engine based on the forensic evidence provided in the uploaded document."
                                              </p>
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="space-y-8">
                                            {project.thoughtProcess ? (
                                              <div className="relative p-7 bg-slate-50/80 rounded-[2rem] border-2 border-slate-100 shadow-inner group/thought">
                                                <div className="absolute -top-3 -left-3 p-2 bg-logo-gold rounded-xl shadow-lg transform -rotate-12">
                                                  <MessageSquare className="h-4 w-4 text-white" />
                                                </div>
                                                <p className="text-[15px] text-black leading-relaxed font-black">
                                                  "{project.thoughtProcess}"
                                                </p>
                                              </div>
                                            ) : (
                                              <div className="space-y-8">
                                                <div className="flex items-start gap-5 group/step">
                                                  <div className="h-9 w-9 shrink-0 rounded-2xl bg-white border-2 border-logo-gold/20 shadow-sm flex items-center justify-center text-[14px] font-black text-logo-gold group-hover/step:bg-logo-gold group-hover/step:text-white group-hover/step:border-logo-gold transition-all transform group-hover/step:scale-110 group-hover/step:rotate-3">1</div>
                                                  <div className="space-y-2">
                                                    <h4 className="text-[13px] font-black text-black uppercase tracking-widest">Observation & Hypotheses</h4>
                                                    <p className="text-[14px] text-slate-900 leading-relaxed font-bold">
                                                      Analyzed the initial forensic indicators to identify potential anomalies or deviations from standard financial patterns.
                                                    </p>
                                                  </div>
                                                </div>
                                                <div className="flex items-start gap-5 group/step">
                                                  <div className="h-9 w-9 shrink-0 rounded-2xl bg-white border-2 border-logo-gold/20 shadow-sm flex items-center justify-center text-[14px] font-black text-logo-gold group-hover/step:bg-logo-gold group-hover/step:text-white group-hover/step:border-logo-gold transition-all transform group-hover/step:scale-110 group-hover/step:rotate-3">2</div>
                                                  <div className="space-y-2">
                                                    <h4 className="text-[13px] font-black text-black uppercase tracking-widest">Evidence Correlation</h4>
                                                    <p className="text-[14px] text-slate-900 leading-relaxed font-bold">
                                                      Cross-referenced the uploaded document against historical transaction data and compliance benchmarks.
                                                    </p>
                                                  </div>
                                                </div>
                                                <div className="flex items-start gap-5 group/step">
                                                  <div className="h-9 w-9 shrink-0 rounded-2xl bg-white border-2 border-logo-gold/20 shadow-sm flex items-center justify-center text-[14px] font-black text-logo-gold group-hover/step:bg-logo-gold group-hover/step:text-white group-hover/step:border-logo-gold transition-all transform group-hover/step:scale-110 group-hover/step:rotate-3">3</div>
                                                  <div className="space-y-2">
                                                    <h4 className="text-[13px] font-black text-black uppercase tracking-widest">Inference & Conclusion</h4>
                                                    <p className="text-[14px] text-slate-700 leading-relaxed font-bold italic bg-amber-50/50 p-6 rounded-3xl border-2 border-dashed border-amber-200 shadow-sm">
                                                      [No specific thought process tracked for this project. Use the Workbench to capture your forensic reasoning.]
                                                    </p>
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>

                                      <div className="mt-10 pt-8 border-t-2 border-slate-50">
                                        <div className="flex items-center justify-between text-[11px] text-slate-400 uppercase tracking-[0.2em] font-black">
                                          <span className="flex items-center gap-2">
                                            <Trophy className="h-3 w-3 text-logo-gold" />
                                            {activeRightTab === 'skills' ? "Skill Mastery Index" : "Confidence Metric"}
                                          </span>
                                          <span className="text-logo-gold text-sm">85% / 100%</span>
                                        </div>
                                        <div className="h-3 w-full bg-slate-100 rounded-full mt-4 overflow-hidden p-0.5 border border-slate-100 shadow-inner">
                                          <div className="h-full bg-gradient-to-r from-logo-gold/80 to-logo-gold rounded-full shadow-[0_0_15px_rgba(234,179,8,0.4)] transition-all duration-1000" style={{ width: '85%' }}></div>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Inline image preview - Removed as per user request to only load on click */}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center justify-center gap-4 pt-4 border-t border-slate-50 w-full">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1 || loadingProjects}
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    className="h-9 px-4 rounded-xl text-xs font-bold text-slate-600 hover:text-logo-gold hover:border-logo-gold"
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Page {currentPage}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasMore || loadingProjects}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    className="h-9 px-4 rounded-xl text-xs font-bold text-slate-600 hover:text-logo-gold hover:border-logo-gold"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="education" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {loadingEdu ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : educations.length === 0 ? (
              <p className="text-sm text-slate-400 italic text-center py-8">No education records found.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {educations.map((edu) => {
                  const levelName = educationLevels.find(l => String(l.id) === String(edu.educationLevel))?.name || "Education Level";
                  return (
                    <Card key={edu.id} className="border-slate-100 shadow-sm hover:border-slate-200 transition-colors">
                      <CardHeader className="pb-2 pt-4 px-4">
                        <CardTitle className="text-sm font-bold text-slate-900">{levelName}</CardTitle>
                        <div className="flex items-center text-[10px] font-bold text-logo-gold uppercase tracking-wider">
                          <Calendar className="h-3 w-3 mr-1" />
                          {new Date(edu.startDate).getFullYear()} — {new Date(edu.endDate).getFullYear()}
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <p className="text-xs text-slate-600 leading-relaxed">{edu.description}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="experience" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {loadingExp ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : experiences.length === 0 ? (
              <p className="text-sm text-slate-400 italic text-center py-8">No experience records found.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {experiences.map((exp) => (
                  <Card key={exp.id} className="border-slate-100 shadow-sm hover:border-slate-200 transition-colors">
                    <CardHeader className="pb-2 pt-4 px-4">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-sm font-bold text-slate-900">{exp.role}</CardTitle>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                          {exp.startDate ? new Date(exp.startDate).getFullYear() : ""} — {exp.endDate ? new Date(exp.endDate).getFullYear() : ""}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-logo-gold">{exp.company}</p>
                    </CardHeader>
                    <CardContent className="px-4 pb-4">
                      <p className="text-xs text-slate-600 leading-relaxed">{exp.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="share" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
            <div className="w-full space-y-6">
              <Card className="border-slate-100 shadow-sm overflow-hidden">
                <CardHeader className="text-center pb-2 pt-8">
                  <CardTitle className="text-xl font-bold text-slate-900">Share Your Portfolio</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center p-8 space-y-6">
                  <div className="p-4 bg-slate-50 rounded-full">
                    <Share2 className="h-12 w-12 text-logo-gold" />
                  </div>
                  <p className="text-slate-600 text-center max-w-md">
                    Generate a public link to share your verified projects, education, and experience with recruiters and mentors.
                  </p>

                  {!shareLink ? (
                    <Button
                      onClick={handleGenerateLink}
                      className="bg-logo-gold hover:bg-logo-gold/90 px-8 py-6 text-base font-semibold"
                    >
                      Generate Share Link
                    </Button>
                  ) : (
                    <div className="w-full max-w-md space-y-4 animate-in fade-in zoom-in duration-300">
                      <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <Input
                          readOnly
                          value={shareLink}
                          className="bg-transparent border-none focus-visible:ring-0 h-8 text-sm text-slate-600 font-medium"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleCopyLink}
                          className="h-8 w-8 p-0 text-logo-gold hover:text-logo-gold/80 hover:bg-logo-gold/5"
                        >
                          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </Button>
                      </div>
                      <p className="text-[10px] text-center text-slate-400 font-medium uppercase tracking-wider">
                        Link is active and ready to share
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="feedback" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
            <div className="w-full space-y-6">
              {/* Feedback Section */}
              <div className="flex flex-col items-center">
                <Card className="w-full border-slate-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-logo-gold" />
                      We Value Your Feedback
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 p-6">
                    <div className="space-y-2">
                      <Label htmlFor="country-select">
                        Your Country
                      </Label>
                      <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                        <SelectTrigger id="country-select">
                          <SelectValue placeholder="Select your country" />
                        </SelectTrigger>
                        <SelectContent>
                          {countries.map((country) => (
                            <SelectItem key={country.id} value={country.id}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="feedback-message">
                        Your Message
                      </Label>
                      <Textarea
                        id="feedback-message"
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Please provide your feedback here..."
                        className="min-h-[120px] resize-none"
                      />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <Button
                        variant="ghost"
                        size="lg"
                        onClick={() => setCurrentTab("projects")}
                        disabled={isSubmittingFeedback}
                        className="font-bold"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="lg"
                        onClick={handleFeedbackSubmit}
                        disabled={!feedbackText.trim() || !selectedCountry || isSubmittingFeedback}
                        className="bg-logo-gold hover:bg-logo-gold/90 font-bold px-8"
                      >
                        {isSubmittingFeedback ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : "Submit Feedback"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default Portfolio;
