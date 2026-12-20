/**
 * HALE9000 Canvas Injector: Canvas API Client
 *
 * Self-documenting Canvas REST API client.
 * Works in both Node.js and browser contexts (via axios or fetch).
 *
 * The prototype documents the API contract:
 *   - What endpoints are called
 *   - What data is sent
 *   - What responses are expected
 *   - What errors can occur
 */

import type {
  CanvasApiConfig,
  CanvasApiRequestOptions,
  CanvasApiResponse,
  CanvasCourseData,
  CanvasModule,
  CanvasAssignment,
  CanvasPage,
} from '../types/index.js';

// ============================================================================
// HTTP CLIENT ABSTRACTION
// ============================================================================

/**
 * HTTP client interface (works with fetch or axios)
 */
interface HttpClient {
  get<T>(url: string, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>>;
  post<T>(url: string, data: unknown, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>>;
  put<T>(url: string, data: unknown, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>>;
  delete<T>(url: string, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>>;
  patch<T>(url: string, data: unknown, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>>;
}

/**
 * Convert Headers to plain object
 */
function headersToObject(headers: Headers): Record<string, string> {
  const obj: Record<string, string> = {};
  headers.forEach((value, key) => {
    obj[key] = value;
  });
  return obj;
}

/**
 * Create HTTP client for Node.js environment (using fetch)
 */
function createNodeHttpClient(config: CanvasApiConfig): HttpClient {
  return {
    async get<T>(url: string, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>> {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      });
      return {
        status: response.status,
        data: (await response.json()) as T,
        headers: headersToObject(response.headers),
      };
    },

    async post<T>(url: string, data: unknown, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>> {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        body: JSON.stringify(data),
      });
      return {
        status: response.status,
        data: (await response.json()) as T,
        headers: headersToObject(response.headers),
      };
    },

    async put<T>(url: string, data: unknown, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>> {
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        body: JSON.stringify(data),
      });
      return {
        status: response.status,
        data: (await response.json()) as T,
        headers: headersToObject(response.headers),
      };
    },

    async delete<T>(url: string, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>> {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      });
      return {
        status: response.status,
        data: (await response.json()) as T,
        headers: headersToObject(response.headers),
      };
    },

    async patch<T>(url: string, data: unknown, options?: CanvasApiRequestOptions): Promise<CanvasApiResponse<T>> {
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        body: JSON.stringify(data),
      });
      return {
        status: response.status,
        data: (await response.json()) as T,
        headers: headersToObject(response.headers),
      };
    },
  };
}

// ============================================================================
// CANVAS API CLIENT
// ============================================================================

/**
 * Canvas REST API client
 *
 * Implements the Canvas API v1 for course management.
 * Reference: https://canvas.instructure.com/doc/api/
 */
export class CanvasApiClient {
  private config: CanvasApiConfig;
  private http: HttpClient;

  constructor(config: CanvasApiConfig) {
    this.config = config;
    this.http = createNodeHttpClient(config);
  }

  /**
   * Build Canvas API URL from resource path
   *
   * @param path API path (e.g., "/courses/123")
   * @returns Full URL
   */
  private buildUrl(path: string): string {
    const base = this.config.baseUrl.replace(/\/$/, '');
    return `${base}/api/v1${path}`;
  }

  /** Follow Canvas's opaque next links, preserving order and the final response metadata. */
  private async getCollection(path: string): Promise<CanvasApiResponse<unknown[]>> {
    let page = new URL(this.buildUrl(path), globalThis.location?.href);
    const origin = page.origin;
    const seen = new Set<string>();
    const items: unknown[] = [];

    for (;;) {
      page.hash = '';
      if (page.origin !== origin || page.username || page.password || seen.has(page.href)) {
        throw new Error('Invalid Canvas pagination link');
      }
      seen.add(page.href);
      const response = await this.http.get<unknown[]>(page.href);
      // Surface the failed response to direct callers instead of returning a partial list.
      if (response.status < 200 || response.status >= 300) return response;
      if (!Array.isArray(response.data)) throw new Error('Expected a Canvas collection');
      items.push(...response.data);

      const next = response.headers.link?.match(/<([^>]+)>\s*;\s*rel\s*=\s*(?:"next"|next)\s*(?:[,;]|$)/i);
      if (!next) return { ...response, data: items };
      page = new URL(next[1], page);
    }
  }

  /**
   * Get course by ID
   *
   * @param courseId Canvas course ID
   * @returns Course data
   */
  async getCourse(courseId: string | number): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.get(this.buildUrl(`/courses/${courseId}`));
  }

  /**
   * Update course settings
   *
   * @param courseId Canvas course ID
   * @param data Course data to update
   * @returns Updated course
   */
  async updateCourse(
    courseId: string | number,
    data: Record<string, unknown>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.put(this.buildUrl(`/courses/${courseId}`), { course: data });
  }

  /**
   * Get all modules in course
   *
   * @param courseId Canvas course ID
   * @returns List of modules
   */
  async getModules(courseId: string | number): Promise<CanvasApiResponse<unknown[]>> {
    return this.getCollection(`/courses/${courseId}/modules`);
  }

  /**
   * Create a module
   *
   * @param courseId Canvas course ID
   * @param module Module data
   * @returns Created module
   */
  async createModule(
    courseId: string | number,
    module: Partial<CanvasModule>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.post(this.buildUrl(`/courses/${courseId}/modules`), {
      module: {
        name: module.name,
        position: module.position,
      },
    });
  }

  /**
   * Get all assignments in course
   *
   * @param courseId Canvas course ID
   * @returns List of assignments
   */
  async getAssignments(courseId: string | number): Promise<CanvasApiResponse<unknown[]>> {
    return this.getCollection(`/courses/${courseId}/assignments`);
  }

  /**
   * Create an assignment
   *
   * @param courseId Canvas course ID
   * @param assignment Assignment data
   * @returns Created assignment
   */
  async createAssignment(
    courseId: string | number,
    assignment: Partial<CanvasAssignment>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.post(this.buildUrl(`/courses/${courseId}/assignments`), {
      assignment: {
        name: assignment.name,
        points_possible: assignment.points_possible,
        due_at: assignment.due_at,
        description: assignment.description,
        submission_types: assignment.submission_types,
        grading_type: assignment.grading_type,
      },
    });
  }

  /**
   * Update an assignment
   *
   * @param courseId Canvas course ID
   * @param assignmentId Assignment ID
   * @param assignment Assignment data to update
   * @returns Updated assignment
   */
  async updateAssignment(
    courseId: string | number,
    assignmentId: string | number,
    assignment: Partial<CanvasAssignment>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.put(this.buildUrl(`/courses/${courseId}/assignments/${assignmentId}`), {
      assignment,
    });
  }

  /**
   * Get all pages in course
   *
   * @param courseId Canvas course ID
   * @returns List of pages
   */
  async getPages(courseId: string | number): Promise<CanvasApiResponse<unknown[]>> {
    return this.getCollection(`/courses/${courseId}/pages`);
  }

  /**
   * Create a page
   *
   * @param courseId Canvas course ID
   * @param page Page data
   * @returns Created page
   */
  async createPage(
    courseId: string | number,
    page: Partial<CanvasPage>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.post(this.buildUrl(`/courses/${courseId}/pages`), {
      wiki_page: {
        title: page.title,
        body: page.body,
        published: page.published,
        front_page: page.front_page,
      },
    });
  }

  /**
   * Update a page
   *
   * @param courseId Canvas course ID
   * @param pageUrl Page URL (slug)
   * @param page Page data to update
   * @returns Updated page
   */
  async updatePage(
    courseId: string | number,
    pageUrl: string,
    page: Partial<CanvasPage>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.put(this.buildUrl(`/courses/${courseId}/pages/${pageUrl}`), {
      wiki_page: {
        title: page.title,
        body: page.body,
        published: page.published,
      },
    });
  }

  /**
   * Create a rubric
   *
   * @param courseId Canvas course ID
   * @param rubric Rubric data
   * @returns Created rubric
   */
  async createRubric(
    courseId: string | number,
    rubric: Record<string, unknown>,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.post(this.buildUrl(`/courses/${courseId}/rubrics`), {
      rubric,
    });
  }

  /**
   * Associate rubric with assignment
   *
   * @param courseId Canvas course ID
   * @param assignmentId Assignment ID
   * @param rubricId Rubric ID
   * @returns Result
   */
  async associateRubricWithAssignment(
    courseId: string | number,
    assignmentId: string | number,
    rubricId: string | number,
  ): Promise<CanvasApiResponse<Record<string, unknown>>> {
    return this.http.post(this.buildUrl(`/courses/${courseId}/assignments/${assignmentId}/rubric_association`), {
      rubric_association: {
        rubric_id: rubricId,
        association_type: 'Assignment',
        association_id: assignmentId,
      },
    });
  }

  /**
   * Upload course data (all modules, assignments, pages)
   *
   * @param courseId Canvas course ID
   * @param courseData Complete course data
   * @returns Upload result
   */
  async uploadCourseData(courseId: string | number, courseData: CanvasCourseData): Promise<{
    success: boolean;
    created: { modules: number; assignments: number; pages: number };
    errors: string[];
  }> {
    const result = {
      success: true,
      created: { modules: 0, assignments: 0, pages: 0 },
      errors: [] as string[],
    };

    try {
      // Update course settings
      if (courseData.course) {
        await this.updateCourse(courseId, {
          name: courseData.course.name,
          course_code: courseData.course.course_code,
          default_view: courseData.course.default_view,
          public_syllabus: courseData.course.public_syllabus,
          is_public: courseData.course.is_public,
        });
      }

      // Create modules
      const moduleMap = new Map<string, unknown>();
      for (const module of courseData.modules) {
        const created = await this.createModule(courseId, module);
        moduleMap.set(module.id, created.data);
        result.created.modules++;
      }

      // Create assignments
      for (const assignment of courseData.assignments) {
        const created = await this.createAssignment(courseId, assignment);
        result.created.assignments++;
      }

      // Create pages
      for (const page of courseData.pages) {
        const created = await this.createPage(courseId, page);
        result.created.pages++;
      }

      return result;
    } catch (err) {
      result.success = false;
      result.errors.push(err instanceof Error ? err.message : 'Unknown error');
      return result;
    }
  }

  /**
   * Export course data as backup
   *
   * @param courseId Canvas course ID
   * @returns Course data
   */
  async exportCourseData(courseId: string | number): Promise<CanvasCourseData> {
    const [course, modules, assignments, pages] = await Promise.all([
      this.getCourse(courseId),
      this.getModules(courseId),
      this.getAssignments(courseId),
      this.getPages(courseId),
    ]);

    for (const [resource, response] of Object.entries({ course, modules, assignments, pages })) {
      if (response.status < 200 || response.status >= 300) {
        throw new Error(`Canvas ${resource} export failed (HTTP ${response.status})`);
      }
    }

    return {
      course: course.data as any,
      learning_objectives: [],
      modules: modules.data as any,
      assignments: assignments.data as any,
      pages: pages.data as any,
    };
  }
}

// ============================================================================
// BATCH OPERATIONS
// ============================================================================

/**
 * Batch upload with progress tracking
 */
export async function uploadCourseWithProgress(
  client: CanvasApiClient,
  courseId: string | number,
  courseData: CanvasCourseData,
  onProgress?: (progress: { current: number; total: number; status: string }) => void,
): Promise<{ success: boolean; errors: string[] }> {
  const total = courseData.modules.length + courseData.assignments.length + courseData.pages.length;
  let current = 0;

  const errors: string[] = [];

  try {
    // Upload modules
    for (const module of courseData.modules) {
      onProgress?.({ current: current++, total, status: `Creating module: ${module.name}` });
      await client.createModule(courseId, module);
    }

    // Upload assignments
    for (const assignment of courseData.assignments) {
      onProgress?.({ current: current++, total, status: `Creating assignment: ${assignment.name}` });
      await client.createAssignment(courseId, assignment);
    }

    // Upload pages
    for (const page of courseData.pages) {
      onProgress?.({ current: current++, total, status: `Creating page: ${page.title}` });
      await client.createPage(courseId, page);
    }

    onProgress?.({ current: total, total, status: 'Upload complete' });
    return { success: true, errors };
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Unknown error');
    return { success: false, errors };
  }
}
