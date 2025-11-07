/**
 * HALE9000 Canvas Injector: Type Definitions
 *
 * Self-documenting types that serve as the API contract.
 * These types define the complete data model for course transformation.
 */

// ============================================================================
// FRONTMATTER & METADATA
// ============================================================================

/**
 * YAML frontmatter parsed from markdown files
 * Format: ---\nkey: value\n---\n
 */
export interface FrontmatterData {
  title?: string;
  points?: number;
  due_at?: string;
  rubric?: RubricCriterion[];
  html_template?: HtmlTemplate;
  canvas_css?: string;
  canvas_js?: string;
  page_title?: string;
  front_page?: boolean;
  published?: boolean;
  module_title?: string;
  rubric_title?: string;
  [key: string]: unknown;
}

/**
 * Parsed markdown file: frontmatter + body
 */
export interface ParsedMarkdownFile {
  data: FrontmatterData;
  body: string;
}

// ============================================================================
// RUBRIC DEFINITIONS
// ============================================================================

/**
 * Single rubric criterion with concrete description
 * NOT: vague descriptions
 * YES: specific, observable outcomes with NOT/YES examples
 */
export interface RubricCriterion {
  criterion: string;
  points: number;
  description: string;
}

/**
 * Canvas rubric object (as output)
 */
export interface CanvasRubric {
  title: string;
  criteria: {
    description: string;
    points: number;
    long_description: string;
  }[];
}

// ============================================================================
// HTML TEMPLATES
// ============================================================================

/**
 * HTML template stored in markdown frontmatter
 * Two formats:
 *   1. full: Complete template with {{ content }} placeholder
 *   2. header/footer: Separate header and footer pieces
 */
export interface HtmlTemplate {
  full?: string;
  header?: string;
  footer?: string;
}

/**
 * Extracted template information (analysis)
 */
export interface ExtractedTemplate {
  type: 'full' | 'wrapped' | null;
  template?: string;
  placeholder?: string;
  header?: string;
  footer?: string;
}

/**
 * Canvas theming analysis from HTML
 */
export interface CanvasHtmlAnalysis {
  theme: 'cbt' | 'unknown';
  hasHeader: boolean;
  hasFooter: boolean;
  headerHtml: string | null;
  footerHtml: string | null;
  contentHtml: string | null;
  cssUrl: string | null;
  jsUrl: string | null;
  title: string | null;
  points: number | null;
  dueAt: string | null;
}

// ============================================================================
// CANVAS OBJECTS
// ============================================================================

/**
 * Canvas course learning objective (CLO)
 * Linked to Bloom's taxonomy level
 */
export interface CanvasLearningObjective {
  id: string;
  verb: string;
  domain: 'Cognitive' | 'Affective' | 'Psychomotor';
  bloom_level: string;
  description: string;
}

/**
 * Canvas module (top-level container)
 */
export interface CanvasModule {
  id: string;
  name: string;
  position: number;
  items: (CanvasPage | CanvasAssignmentRef)[];
}

/**
 * Canvas page (content)
 */
export interface CanvasPage {
  title: string;
  body: string;
  front_page?: boolean;
  published?: boolean;
  template?: {
    type: 'full' | 'wrapped';
    stored: boolean;
  } | null;
}

/**
 * Canvas assignment reference (in module items)
 */
export interface CanvasAssignmentRef {
  type: 'Assignment';
  title: string;
  assignment_id: string;
}

/**
 * Canvas assignment (full definition)
 */
export interface CanvasAssignment {
  id: string;
  name: string;
  module_id: string;
  points_possible: number;
  due_at: string | null;
  description: string;
  rubric: CanvasRubric;
  submission_types: string[];
  grading_type: 'points' | 'percent' | 'letter_grade' | 'gpa_scale';
}

/**
 * Canvas course object
 */
export interface CanvasCourse {
  name: string;
  course_code: string;
  credits: number;
  term_id: string | null;
  is_public: boolean;
  description: string;
  default_view: 'feed' | 'wiki' | 'modules' | 'syllabus' | 'assignments';
  public_syllabus: boolean;
  public_syllabus_to_auth: boolean;
  course_color: string | null;
  course_image: string | null;
  friendly_name: string | null;
}

/**
 * Complete Canvas course structure (injectable)
 */
export interface CanvasCourseData {
  course: CanvasCourse;
  learning_objectives: CanvasLearningObjective[];
  modules: CanvasModule[];
  assignments: CanvasAssignment[];
  pages: CanvasPage[];
}

// ============================================================================
// COURSE STRUCTURE
// ============================================================================

/**
 * Self-documenting course metadata (.course.json)
 */
export interface CourseJson {
  course_code: string;
  title: string;
  credits: number;
  weeks?: number;
  canvas_id?: string | null;
  status: 'draft' | 'review' | 'published';
  subject_area: string;
  prerequisites: string[];
  ai_budget_usd: number;
  created: string;
  team: {
    sme?: string;
    lxd?: string;
    reviewer?: string;
  };
  description: string;
  learning_objectives: CanvasLearningObjective[];
  notes?: string;
  canvas?: {
    default_view?: string;
    public_syllabus?: boolean;
    public_syllabus_to_auth?: boolean;
    theming?: {
      course_color?: string;
      course_image?: string | null;
      friendly_name?: string;
    };
  };
}

// ============================================================================
// VALIDATION & RESULTS
// ============================================================================

/**
 * Validation result for course structure
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Points validation result
 */
export interface PointsValidationResult extends ValidationResult {
  total: number;
  expected: number;
  byModule?: Record<string, number>;
}

/**
 * Transformation operation result
 */
export interface TransformResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  warnings: string[];
}

/**
 * Reverse extraction result (Canvas HTML → Markdown)
 */
export interface ReverseExtractionResult {
  markdown: string;
  analysis: CanvasHtmlAnalysis;
  rubric: RubricCriterion[] | null;
}

// ============================================================================
// API CLIENT OPTIONS
// ============================================================================

/**
 * Canvas API configuration
 */
export interface CanvasApiConfig {
  baseUrl: string; // https://university.instructure.com
  token: string; // API authentication token
  timeout?: number; // ms, default 30000
}

/**
 * Canvas API request options
 */
export interface CanvasApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  data?: unknown;
  params?: Record<string, string | number | boolean>;
  timeout?: number;
}

/**
 * Canvas API response wrapper
 */
export interface CanvasApiResponse<T = unknown> {
  status: number;
  data: T;
  headers: Record<string, string>;
}

// ============================================================================
// CONTEXT-SPECIFIC OPTIONS
// ============================================================================

/**
 * Chrome extension context
 */
export interface ChromeExtensionContext {
  type: 'chrome-extension';
  storageKey: string;
  messagePort?: unknown; // chrome.runtime.Port
}

/**
 * Obsidian plugin context
 */
export interface ObsidianPluginContext {
  type: 'obsidian';
  vault: unknown; // Obsidian Vault object
  app: unknown; // Obsidian App object
}

/**
 * VS Code extension context
 */
export interface VsCodeExtensionContext {
  type: 'vscode';
  context: unknown; // vscode.ExtensionContext
  workspaceFolders?: unknown[];
}

/**
 * Node.js CLI context
 */
export interface NodeCliContext {
  type: 'node-cli';
  cwd: string;
  args: string[];
  env: Record<string, string>;
}

/**
 * Union of all plugin contexts
 */
export type PluginContext = ChromeExtensionContext | ObsidianPluginContext | VsCodeExtensionContext | NodeCliContext;
