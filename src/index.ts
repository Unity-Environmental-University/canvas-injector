/**
 * HALE9000 Canvas Injector Library
 *
 * Self-documenting Canvas course transformation library.
 * The code IS the specification.
 *
 * Use in:
 *   - Chrome extensions
 *   - Obsidian plugins
 *   - VS Code extensions
 *   - Node.js CLI scripts
 *   - Browser applications
 *
 * ARCHITECTURE:
 *   types/     - All type definitions (API contract)
 *   transforms/ - Markdown ↔ Canvas transformations
 *   validators/ - Validation functions
 *   api/       - Canvas REST API client
 *
 * USAGE:
 *   import { parseMarkdown, markdownToHtml, reverseExtractFromCanvasHtml } from '@hale9000/canvas-injector/transforms';
 *   import { validateCourseStructure } from '@hale9000/canvas-injector/validators';
 *   import { CanvasApiClient } from '@hale9000/canvas-injector/api';
 */

// Re-export types
export * from './types/index.js';

// Re-export transforms
export {
  parseMarkdown,
  markdownToHtml,
  extractHtmlTemplate,
  applyHtmlTemplate,
  extractRubric,
  stripHtml,
  htmlToMarkdown,
  analyzeCanvasHtml,
  extractRubricFromHtml,
  reverseExtractFromCanvasHtml,
  transformMarkdownToHtml,
} from './transforms/index.js';

// Re-export validators
export {
  validatePointsTotal,
  validateAssignmentRubric,
  validateRubricCriterion,
  validateRubric,
  validateCourseMetadata,
  validateModule,
  validateCourseStructure,
  generateValidationReport,
} from './validators/index.js';

// Re-export API client
export { CanvasApiClient, uploadCourseWithProgress } from './api/index.js';

// ============================================================================
// LIBRARY VERSION
// ============================================================================

export const VERSION = '0.1.0';
export const LIBRARY_NAME = '@hale9000/canvas-injector';

/**
 * Get library info
 */
export function getLibraryInfo(): {
  name: string;
  version: string;
  modules: string[];
  description: string;
} {
  return {
    name: LIBRARY_NAME,
    version: VERSION,
    modules: ['types', 'transforms', 'validators', 'api'],
    description: 'Self-documenting Canvas course transformation library',
  };
}
