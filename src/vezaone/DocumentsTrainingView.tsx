import * as React from "react"
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  BookOpenIcon,
  ExternalLinkIcon,
  FileTextIcon,
  GraduationCapIcon,
  ImageIcon,
  PlusIcon,
  SaveIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { MetricStrip, RecordDialog, type MetricItem } from "@/src/wireframe"
import type { VezaOneProduct } from "@/src/vezaone/catalog-data"
import {
  INITIAL_TECHNICAL_DOCUMENTS,
  INITIAL_TRAINING_COURSES,
  NEW_COURSE_FIELDS,
  NEW_DOCUMENT_FIELDS,
  TECHNICAL_DOC_TYPES,
  type CourseStatus,
  type TechnicalDocStatus,
  type TechnicalDocType,
  type TechnicalDocumentRecord,
  type TrainingCourseRecord,
} from "@/src/vezaone/documents-data"

type DocumentsTab = "documents" | "courses"

interface DocumentsTrainingViewProps {
  products: VezaOneProduct[]
  onOpenProduct?: (productId: string) => void
}

function DocStatusBadge({ status }: { status: string }) {
  if (status === "Published" || status === "Active") {
    return (
      <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium leading-none text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400 whitespace-nowrap">
        {status}
      </span>
    )
  }
  if (status === "Needs review") {
    return (
      <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium leading-none text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400 whitespace-nowrap">
        {status}
      </span>
    )
  }
  if (status === "Missing primary") {
    return (
      <span className="inline-flex items-center rounded border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium leading-none text-destructive whitespace-nowrap">
        {status}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap">
      {status}
    </span>
  )
}

export function DocumentsTrainingView({
  products,
  onOpenProduct,
}: DocumentsTrainingViewProps) {
  const [activeTab, setActiveTab] = React.useState<DocumentsTab>("documents")
  const [documents, setDocuments] = React.useState<TechnicalDocumentRecord[]>(
    INITIAL_TECHNICAL_DOCUMENTS
  )
  const [courses, setCourses] = React.useState<TrainingCourseRecord[]>(
    INITIAL_TRAINING_COURSES
  )

  // Drill-down IDs
  const [editingDocId, setEditingDocId] = React.useState<string | null>(null)
  const [editingCourseId, setEditingCourseId] = React.useState<string | null>(
    null
  )

  // Filters
  const [docSearch, setDocSearch] = React.useState("")
  const [docTypeFilter, setDocTypeFilter] = React.useState<string>("all")
  const [docStatusFilter, setDocStatusFilter] = React.useState<string>("all")

  const [courseSearch, setCourseSearch] = React.useState("")
  const [courseStatusFilter, setCourseStatusFilter] =
    React.useState<string>("all")

  // Create dialogs
  const [createDocOpen, setCreateDocOpen] = React.useState(false)
  const [createCourseOpen, setCreateCourseOpen] = React.useState(false)

  // Unconditional drill-down lookups (Rules of Hooks safe)
  const editingDoc = React.useMemo(
    () => documents.find((d) => d.id === editingDocId) ?? null,
    [documents, editingDocId]
  )
  const editingCourse = React.useMemo(
    () => courses.find((c) => c.id === editingCourseId) ?? null,
    [courses, editingCourseId]
  )

  // Filtered lists
  const filteredDocuments = React.useMemo(() => {
    const q = docSearch.trim().toLowerCase()
    return documents.filter((d) => {
      if (docTypeFilter !== "all" && d.docType !== docTypeFilter) return false
      if (docStatusFilter !== "all" && d.status !== docStatusFilter)
        return false
      if (!q) return true
      return (
        d.title.toLowerCase().includes(q) ||
        d.productName.toLowerCase().includes(q) ||
        d.manufacturer.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q)
      )
    })
  }, [documents, docSearch, docTypeFilter, docStatusFilter])

  const filteredCourses = React.useMemo(() => {
    const q = courseSearch.trim().toLowerCase()
    return courses.filter((c) => {
      if (courseStatusFilter !== "all" && c.status !== courseStatusFilter)
        return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.level.toLowerCase().includes(q)
      )
    })
  }, [courses, courseSearch, courseStatusFilter])

  // Live KPI metrics anchored to spec baselines
  const docDelta = documents.length - INITIAL_TECHNICAL_DOCUMENTS.length
  const initialMissing = INITIAL_TECHNICAL_DOCUMENTS.filter(
    (d) => d.status === "Missing primary"
  ).length
  const currentMissing = documents.filter(
    (d) => d.status === "Missing primary"
  ).length
  const totalDocumentsDisplay = 3420 + docDelta
  const missingDatasheetsDisplay = Math.max(
    0,
    14 + (currentMissing - initialMissing)
  )
  const activeCoursesCount = courses.filter((c) => c.status === "Active").length
  const totalEnrolledLearners = courses.reduce(
    (acc, c) => acc + c.enrolledLearners,
    0
  )

  const metrics: MetricItem[] = [
    {
      id: "doc-total",
      label: "Total documents",
      value: totalDocumentsDisplay.toLocaleString(),
      helper: "Datasheets, manuals, certs & guides",
    },
    {
      id: "doc-missing",
      label: "Missing primary datasheet",
      value: missingDatasheetsDisplay,
      helper: "Active SKUs requiring a primary PDF",
    },
    {
      id: "lms-courses",
      label: "Active courses",
      value: activeCoursesCount,
      helper: "Build Skills. Work Safer. LMS library",
    },
    {
      id: "lms-learners",
      label: "Enrolled learners",
      value: totalEnrolledLearners.toLocaleString(),
      helper: "Across active safety training tracks",
    },
  ]

  // Drill-down 1: Document Detail Editor
  if (editingDoc) {
    return (
      <TechnicalDocumentEditor
        doc={editingDoc}
        products={products}
        onBack={() => setEditingDocId(null)}
        onSave={(updated) => {
          setDocuments((prev) =>
            prev.map((d) => (d.id === updated.id ? updated : d))
          )
          setEditingDocId(null)
          toast.success(`Saved document "${updated.title}"`)
        }}
        onDelete={(id) => {
          const target = documents.find((d) => d.id === id)
          setDocuments((prev) => prev.filter((d) => d.id !== id))
          setEditingDocId(null)
          if (target) toast.success(`Removed document "${target.title}"`)
        }}
        onOpenProduct={onOpenProduct}
      />
    )
  }

  // Drill-down 2: Training Course Editor
  if (editingCourse) {
    return (
      <TrainingCourseEditor
        course={editingCourse}
        products={products}
        onBack={() => setEditingCourseId(null)}
        onSave={(updated) => {
          setCourses((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c))
          )
          setEditingCourseId(null)
          toast.success(`Saved course "${updated.title}"`)
        }}
        onDelete={(id) => {
          const target = courses.find((c) => c.id === id)
          setCourses((prev) => prev.filter((c) => c.id !== id))
          setEditingCourseId(null)
          if (target) toast.success(`Removed course "${target.title}"`)
        }}
      />
    )
  }

  const hasDocFilters =
    Boolean(docSearch.trim()) ||
    docTypeFilter !== "all" ||
    docStatusFilter !== "all"
  const hasCourseFilters =
    Boolean(courseSearch.trim()) || courseStatusFilter !== "all"

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          Documents & Training
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Maintain verified technical datasheets, compliance certificates, and Build Skills. Work Safer. training courses.
        </p>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as DocumentsTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger
              value="documents"
              className="whitespace-nowrap shrink-0"
            >
              Technical documents ({documents.length})
            </TabsTrigger>
            <TabsTrigger value="courses" className="whitespace-nowrap shrink-0">
              Training courses ({courses.length})
            </TabsTrigger>
          </TabsList>

          <Button
            onClick={() =>
              activeTab === "courses"
                ? setCreateCourseOpen(true)
                : setCreateDocOpen(true)
            }
            className="self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <PlusIcon className="size-4" />
            {activeTab === "courses" ? "Create course" : "Upload document"}
          </Button>
        </div>

        {/* TAB 1: TECHNICAL DOCUMENTS */}
        <TabsContent value="documents" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search title, product, or file name..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={docTypeFilter} onValueChange={setDocTypeFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                  <SelectValue placeholder="Document type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All document types</SelectItem>
                  {TECHNICAL_DOC_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={docStatusFilter}
                onValueChange={setDocStatusFilter}
              >
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="Published">Published</SelectItem>
                  <SelectItem value="Needs review">Needs review</SelectItem>
                  <SelectItem value="Missing primary">
                    Missing primary
                  </SelectItem>
                </SelectContent>
              </Select>

              {hasDocFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDocSearch("")
                    setDocTypeFilter("all")
                    setDocStatusFilter("all")
                  }}
                >
                  <XIcon className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          <Card className="shadow-none overflow-hidden">
            {filteredDocuments.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No technical documents match the selected filters
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  Clear your search or document type filter, or upload a new technical file.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-4">Document</div>
                  <div className="col-span-2">Type</div>
                  <div className="col-span-3">Linked product</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => setEditingDocId(doc.id)}
                      className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0 lg:col-span-4">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground mt-0.5">
                          <FileTextIcon className="size-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-medium text-foreground">
                              {doc.title}
                            </span>
                            {doc.isPrimaryDatasheet && (
                              <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground whitespace-nowrap">
                                Primary
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground font-mono truncate mt-0.5">
                            {doc.fileName || "No file uploaded"} · {doc.version}
                          </span>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground lg:hidden">
                            <span>{doc.docType}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {doc.manufacturer} {doc.productName}
                            </span>
                            <DocStatusBadge status={doc.status} />
                          </div>
                        </div>
                      </div>

                      <div className="hidden lg:block lg:col-span-2 text-xs text-muted-foreground">
                        {doc.docType}
                      </div>

                      <div className="hidden lg:flex lg:col-span-3 flex-col min-w-0">
                        <span className="text-sm text-foreground truncate">
                          {doc.manufacturer} · {doc.productName}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {doc.productId} · {doc.updatedAt}
                        </span>
                      </div>

                      <div className="hidden lg:block lg:col-span-1">
                        <DocStatusBadge status={doc.status} />
                      </div>

                      <div className="lg:col-span-2 flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto whitespace-nowrap"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingDocId(doc.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 2: TRAINING COURSES */}
        <TabsContent value="courses" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Search safety courses..."
                className="pl-9"
              />
            </div>

            <Select
              value={courseStatusFilter}
              onValueChange={setCourseStatusFilter}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
              </SelectContent>
            </Select>

            {hasCourseFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCourseSearch("")
                  setCourseStatusFilter("all")
                }}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            {filteredCourses.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No training courses match your filter
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Reset your search or add a new course to Build Skills. Work Safer.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-5">Course ("Build Skills. Work Safer.")</div>
                  <div className="col-span-2">Lessons & products</div>
                  <div className="col-span-2">Enrolled learners</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredCourses.map((course) => (
                    <div
                      key={course.id}
                      onClick={() => setEditingCourseId(course.id)}
                      className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0 lg:col-span-5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground mt-0.5">
                          <GraduationCapIcon className="size-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-foreground">
                            {course.title}
                          </span>
                          <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {course.summary}
                          </span>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground lg:hidden">
                            <span>{course.lessonModules.length} lessons</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {course.enrolledLearners.toLocaleString()} learners
                            </span>
                            <DocStatusBadge status={course.status} />
                          </div>
                        </div>
                      </div>

                      <div className="hidden lg:flex lg:col-span-2 flex-col text-xs text-muted-foreground tabular-nums">
                        <span className="text-foreground font-medium">
                          {course.lessonModules.length} lesson modules
                        </span>
                        <span>
                          {course.linkedProductIds.length} linked PPE products ·{" "}
                          {course.duration}
                        </span>
                      </div>

                      <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                        {course.enrolledLearners.toLocaleString()} learners
                      </div>

                      <div className="hidden lg:block lg:col-span-1">
                        <DocStatusBadge status={course.status} />
                      </div>

                      <div className="lg:col-span-2 flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto whitespace-nowrap"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingCourseId(course.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Document Dialog */}
      <RecordDialog<TechnicalDocumentRecord>
        open={createDocOpen}
        onOpenChange={setCreateDocOpen}
        title="Add technical document"
        description="Register a datasheet, user manual, certification, or maintenance guide."
        fields={NEW_DOCUMENT_FIELDS}
        initialValues={{
          id: "",
          title: "",
          docType: "Datasheet",
          productId: products[0]?.id ?? "PRD-001",
          productName: products[0]?.name ?? "SecureFit X5000 Safety Helmet",
          manufacturer: products[0]?.manufacturer ?? "3M",
          fileName: "",
          fileSize: "1.1 MB",
          version: "v1.0",
          language: "English",
          isPrimaryDatasheet: false,
          status: "Published",
          notes: "",
          updatedAt: "Just now",
        }}
        submitLabel="Add document"
        onSubmit={(values) => {
          const nextId = `DOC-${401 + documents.length}`
          const created: TechnicalDocumentRecord = {
            ...values,
            id: nextId,
            productId: products[0]?.id ?? "PRD-001",
            productName: products[0]?.name ?? "SecureFit X5000 Safety Helmet",
            manufacturer: products[0]?.manufacturer ?? "3M",
            status: values.fileName.trim() ? "Published" : "Missing primary",
            updatedAt: "Just now",
          }
          setDocuments((prev) => [created, ...prev])
          setEditingDocId(nextId)
          toast.success(`Added document "${created.title}"`)
        }}
      />

      {/* Create Course Dialog */}
      <RecordDialog<TrainingCourseRecord>
        open={createCourseOpen}
        onOpenChange={setCreateCourseOpen}
        title="Add training course"
        description="Create a new LMS course under Build Skills. Work Safer."
        fields={NEW_COURSE_FIELDS}
        initialValues={{
          id: "",
          title: "",
          summary: "",
          level: "Foundational",
          duration: "45 min",
          enrolledLearners: 0,
          status: "Draft",
          coverFileName: "",
          lessonModules: [],
          linkedProductIds: [],
          updatedAt: "Just now",
        }}
        submitLabel="Add course"
        onSubmit={(values) => {
          const nextId = `CRS-${String(courses.length + 1).padStart(2, "0")}`
          const created: TrainingCourseRecord = {
            ...values,
            id: nextId,
            enrolledLearners: 0,
            status: "Draft",
            lessonModules: [
              {
                id: `m-${Date.now()}`,
                title: "Introduction and hazard overview",
                duration: "10 min",
              },
            ],
            linkedProductIds: [],
            updatedAt: "Just now",
          }
          setCourses((prev) => [created, ...prev])
          setEditingCourseId(nextId)
          toast.success(`Added course "${created.title}"`)
        }}
      />
    </div>
  )
}

/* ==================== SUB-VIEW 1: TECHNICAL DOCUMENT EDITOR ==================== */

function TechnicalDocumentEditor({
  doc,
  products,
  onBack,
  onSave,
  onDelete,
  onOpenProduct,
}: {
  doc: TechnicalDocumentRecord
  products: VezaOneProduct[]
  onBack: () => void
  onSave: (updated: TechnicalDocumentRecord) => void
  onDelete: (id: string) => void
  onOpenProduct?: (productId: string) => void
}) {
  const [draft, setDraft] = React.useState<TechnicalDocumentRecord>(doc)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(doc)
  }, [doc])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.title.trim()) {
      toast.error("Enter a document title")
      return
    }
    onSave({
      ...draft,
      title: draft.title.trim(),
      updatedAt: "Just now",
    })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to documents & training</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.docType}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.status}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive whitespace-nowrap"
              >
                <Trash2Icon className="size-4" />
                <span>Delete</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete document?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes &ldquo;{draft.title}&rdquo; from the technical document library.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(draft.id)}>
                  Delete document
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="shadow-none lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Document details
            </CardTitle>
            <CardDescription>
              Metadata, classification, and PDF source attached to the catalog item.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="doc-title">Document title</Label>
              <Input
                id="doc-title"
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Document type</Label>
                <Select
                  value={draft.docType}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      docType: v as TechnicalDocType,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TECHNICAL_DOC_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label>Document status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: v as TechnicalDocStatus,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Published">Published</SelectItem>
                    <SelectItem value="Needs review">Needs review</SelectItem>
                    <SelectItem value="Missing primary">
                      Missing primary
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="doc-version">Revision / version</Label>
                <Input
                  id="doc-version"
                  value={draft.version}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, version: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="doc-lang">Language</Label>
                <Input
                  id="doc-lang"
                  value={draft.language}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, language: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="doc-notes">Verification notes</Label>
              <Textarea
                id="doc-notes"
                rows={3}
                value={draft.notes}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, notes: e.target.value }))
                }
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-2.5">
              <Label>Attached file</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const kb = Math.max(1, Math.round(file.size / 1024))
                  const sizeLabel =
                    kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`
                  setDraft((prev) => ({
                    ...prev,
                    fileName: file.name,
                    fileSize: sizeLabel,
                    status:
                      prev.status === "Missing primary"
                        ? "Published"
                        : prev.status,
                  }))
                  toast.success(`Attached "${file.name}"`)
                }}
              />
              <div className="flex flex-col gap-3 rounded-md border border-dashed bg-muted/25 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
                    <FileTextIcon className="size-4" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium font-mono truncate">
                      {draft.fileName || "No file uploaded"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PDF up to 25 MB · Current size: {draft.fileSize}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0"
                >
                  <UploadIcon className="size-3.5" />
                  Upload PDF
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Product linkage
            </CardTitle>
            <CardDescription>
              Associate this file with a catalog product and designate primary datasheet status.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Linked catalog product</Label>
              <Select
                value={draft.productId}
                onValueChange={(id) => {
                  const found = products.find((p) => p.id === id)
                  if (!found) return
                  setDraft((prev) => ({
                    ...prev,
                    productId: found.id,
                    productName: found.name,
                    manufacturer: found.manufacturer,
                  }))
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.manufacturer} · {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {onOpenProduct && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() => onOpenProduct(draft.productId)}
              >
                <ExternalLinkIcon className="size-3.5" />
                Open linked product
              </Button>
            )}

            <Separator />

            <div className="flex items-start justify-between gap-4 rounded-md border p-3">
              <div className="flex flex-col">
                <Label htmlFor="primary-ds-toggle" className="text-sm font-medium">
                  Primary product datasheet
                </Label>
                <span className="text-xs text-muted-foreground mt-0.5">
                  Shown as the main download CTA on the public product page.
                </span>
              </div>
              <Switch
                id="primary-ds-toggle"
                checked={draft.isPrimaryDatasheet}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, isPrimaryDatasheet: checked }))
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  )
}

/* ==================== SUB-VIEW 2: TRAINING COURSE EDITOR ==================== */

function TrainingCourseEditor({
  course,
  products,
  onBack,
  onSave,
  onDelete,
}: {
  course: TrainingCourseRecord
  products: VezaOneProduct[]
  onBack: () => void
  onSave: (updated: TrainingCourseRecord) => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = React.useState<TrainingCourseRecord>(course)
  const [newLessonTitle, setNewLessonTitle] = React.useState("")
  const [newLessonDuration, setNewLessonDuration] = React.useState("10 min")
  const coverInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(course)
  }, [course])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.title.trim()) {
      toast.error("Enter a course title")
      return
    }
    onSave({
      ...draft,
      title: draft.title.trim(),
      updatedAt: "Just now",
    })
  }

  function handleAddLesson() {
    if (!newLessonTitle.trim()) {
      toast.error("Enter a lesson module title")
      return
    }
    setDraft((prev) => ({
      ...prev,
      lessonModules: [
        ...prev.lessonModules,
        {
          id: `m-${Date.now()}`,
          title: newLessonTitle.trim(),
          duration: newLessonDuration.trim() || "10 min",
        },
      ],
    }))
    setNewLessonTitle("")
    setNewLessonDuration("10 min")
  }

  function moveLesson(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= draft.lessonModules.length) return
    setDraft((prev) => {
      const copy = [...prev.lessonModules]
      const [item] = copy.splice(index, 1)
      copy.splice(target, 0, item)
      return { ...prev, lessonModules: copy }
    })
  }

  function toggleLinkedProduct(productId: string) {
    setDraft((prev) => {
      const exists = prev.linkedProductIds.includes(productId)
      return {
        ...prev,
        linkedProductIds: exists
          ? prev.linkedProductIds.filter((id) => id !== productId)
          : [...prev.linkedProductIds, productId],
      }
    })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to documents & training</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>Build Skills. Work Safer.</span>
              <span aria-hidden="true">·</span>
              <span>{draft.enrolledLearners.toLocaleString()} learners</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive whitespace-nowrap"
              >
                <Trash2Icon className="size-4" />
                <span>Delete</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete course?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes &ldquo;{draft.title}&rdquo; from the LMS course catalog.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(draft.id)}>
                  Delete course
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Course details + Lesson modules */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Course details
              </CardTitle>
              <CardDescription>
                Title, learner summary, cover artwork, and publication status.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="course-title">Course title</Label>
                <Input
                  id="course-title"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, title: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="course-summary">Course summary</Label>
                <Textarea
                  id="course-summary"
                  rows={3}
                  value={draft.summary}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, summary: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label>Skill level</Label>
                  <Select
                    value={draft.level}
                    onValueChange={(v) =>
                      setDraft((prev) => ({
                        ...prev,
                        level: v as TrainingCourseRecord["level"],
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Foundational">Foundational</SelectItem>
                      <SelectItem value="Intermediate">Intermediate</SelectItem>
                      <SelectItem value="Advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="course-duration">Estimated duration</Label>
                  <Input
                    id="course-duration"
                    value={draft.duration}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, duration: e.target.value }))
                    }
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Course status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(v) =>
                      setDraft((prev) => ({
                        ...prev,
                        status: v as CourseStatus,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              {/* Cover image placeholder */}
              <div className="flex flex-col gap-2.5">
                <Label>Cover image</Label>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setDraft((prev) => ({
                      ...prev,
                      coverFileName: file.name,
                      coverPreviewUrl: URL.createObjectURL(file),
                    }))
                    toast.success(`Selected cover "${file.name}"`)
                  }}
                />
                <div className="flex flex-col gap-3 rounded-md border border-dashed bg-muted/25 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-md border bg-background overflow-hidden">
                      {draft.coverPreviewUrl ? (
                        <img
                          src={draft.coverPreviewUrl}
                          alt={`${draft.title} cover`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="size-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium truncate">
                        {draft.coverFileName || "No cover image uploaded"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Recommended 16:9 ratio · JPG or WebP
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => coverInputRef.current?.click()}
                    className="shrink-0"
                  >
                    <UploadIcon className="size-3.5" />
                    Upload cover
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Lesson modules list */}
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Lesson modules ({draft.lessonModules.length})
              </CardTitle>
              <CardDescription>
                Structured learning sequence delivered inside the VezaOne LMS player.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {draft.lessonModules.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center border border-dashed rounded-md">
                  No lesson modules yet. Add your first module below.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {draft.lessonModules.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground shrink-0">
                        <BookOpenIcon className="size-3.5" />
                        <span>{String(idx + 1).padStart(2, "0")}</span>
                      </div>
                      <Input
                        value={mod.title}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            lessonModules: prev.lessonModules.map((item) =>
                              item.id === mod.id
                                ? { ...item, title: e.target.value }
                                : item
                            ),
                          }))
                        }
                        className="flex-1"
                        aria-label="Lesson title"
                      />
                      <Input
                        value={mod.duration}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            lessonModules: prev.lessonModules.map((item) =>
                              item.id === mod.id
                                ? { ...item, duration: e.target.value }
                                : item
                            ),
                          }))
                        }
                        className="w-full sm:w-24 font-mono text-xs"
                        aria-label="Lesson duration"
                      />
                      <div className="flex items-center gap-1 shrink-0 justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          disabled={idx === 0}
                          onClick={() => moveLesson(idx, -1)}
                          aria-label="Move lesson up"
                        >
                          <ArrowUpIcon className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          disabled={idx === draft.lessonModules.length - 1}
                          onClick={() => moveLesson(idx, 1)}
                          aria-label="Move lesson down"
                        >
                          <ArrowDownIcon className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 text-muted-foreground hover:text-destructive"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              lessonModules: prev.lessonModules.filter(
                                (item) => item.id !== mod.id
                              ),
                            }))
                          }
                          aria-label="Remove lesson"
                        >
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Separator className="my-1" />

              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  placeholder="Add new lesson module title..."
                  className="flex-1"
                />
                <Input
                  value={newLessonDuration}
                  onChange={(e) => setNewLessonDuration(e.target.value)}
                  placeholder="10 min"
                  className="w-full sm:w-24 font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddLesson}
                  className="whitespace-nowrap shrink-0"
                >
                  <PlusIcon className="size-4" />
                  Add module
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Linked PPE products */}
        <Card className="shadow-none lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Linked PPE products ({draft.linkedProductIds.length})
            </CardTitle>
            <CardDescription>
              Products recommended alongside this training course on VezaOne product pages.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
            {products.map((product) => {
              const checked = draft.linkedProductIds.includes(product.id)
              return (
                <label
                  key={product.id}
                  className="flex items-start gap-3 rounded-md border p-3 cursor-pointer hover:bg-muted/35 transition-colors"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleLinkedProduct(product.id)}
                    className="mt-0.5"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-foreground">
                      {product.manufacturer} · {product.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {product.category} ·{" "}
                      <span className="font-mono">{product.sku}</span>
                    </span>
                  </div>
                </label>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </form>
  )
}
