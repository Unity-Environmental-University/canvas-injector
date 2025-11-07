/**
 * HALE9000 Canvas Injector: Validators
 *
 * Self-documenting validation functions.
 * Each validator documents exactly what it checks and why.
 */

import type {
  CanvasAssignment,
  CanvasRubric,
  RubricCriterion,
  ValidationResult,
  PointsValidationResult,
} from '../types/index.js';

// ============================================================================
// POINTS VALIDATION
// ============================================================================

/**
 * Validate that all assignments sum to expected total
 *
 * @param assignments Canvas assignments
 * @param expectedTotal Expected total points (default: 800 for HALE9000)
 * @returns Validation result with point breakdown
 */
export function validatePointsTotal(
  assignments: CanvasAssignment[],
  expectedTotal: number = 800,
): PointsValidationResult {
  const result: PointsValidationResult = {
    isValid: true,
    total: 0,
    expected: expectedTotal,
    errors: [],
    warnings: [],
    byModule: {},
  };

  for (const assignment of assignments) {
    const moduleId = assignment.module_id;
    const points = assignment.points_possible || 0;

    result.total += points;

    if (!result.byModule) result.byModule = {};
    result.byModule[moduleId] = (result.byModule[moduleId] || 0) + points;

    // Check for missing points
    if (points === 0) {
      result.warnings.push(`⚠️  Assignment "${assignment.name}" has 0 points`);
    }

    // Check for unexpectedly high points
    if (points > 200) {
      result.warnings.push(
        `⚠️  Assignment "${assignment.name}" has ${points} points (unusually high)`,
      );
    }
  }

  if (result.total !== expectedTotal) {
    result.isValid = false;
    result.errors.push(
      `❌ Points total mismatch: expected ${expectedTotal}, got ${result.total} (diff: ${result.total - expectedTotal})`,
    );
  }

  return result;
}

/**
 * Validate individual assignment points consistency
 *
 * @param assignment Canvas assignment
 * @param rubric Assignment rubric
 * @returns Validation result
 */
export function validateAssignmentRubric(
  assignment: CanvasAssignment,
  rubric: CanvasRubric,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check rubric exists
  if (!rubric || !rubric.criteria || rubric.criteria.length === 0) {
    errors.push(`Assignment "${assignment.name}" has no rubric criteria`);
    return { isValid: false, errors, warnings };
  }

  // Sum rubric points
  const rubricTotal = rubric.criteria.reduce((sum, c) => sum + c.points, 0);

  // Check if rubric points match assignment points
  if (rubricTotal !== assignment.points_possible) {
    errors.push(
      `Rubric points (${rubricTotal}) don't match assignment points (${assignment.points_possible})`,
    );
  }

  // Check all criteria have points
  for (const criterion of rubric.criteria) {
    if (criterion.points === 0) {
      warnings.push(`Criterion "${criterion.description}" has 0 points`);
    }
    if (!criterion.long_description || criterion.long_description.trim().length === 0) {
      warnings.push(`Criterion "${criterion.description}" has no description`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// RUBRIC VALIDATION
// ============================================================================

/**
 * Validate rubric criterion for specificity
 * Flags vague descriptions that don't have concrete examples
 *
 * @param criterion Rubric criterion
 * @returns Validation result
 */
export function validateRubricCriterion(criterion: RubricCriterion): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check required fields
  if (!criterion.criterion || criterion.criterion.trim().length === 0) {
    errors.push('Criterion name is missing');
  }

  if (criterion.points <= 0) {
    errors.push('Criterion points must be greater than 0');
  }

  if (!criterion.description || criterion.description.trim().length === 0) {
    errors.push('Criterion description is missing');
  }

  // Check for specificity (NOT/YES examples)
  const desc = criterion.description.toLowerCase();
  const hasNotExample = desc.includes('not:');
  const hasYesExample = desc.includes('yes:');

  if (!hasNotExample && !hasYesExample) {
    warnings.push(
      `Criterion "${criterion.criterion}" lacks NOT/YES examples (vague description)`,
    );
  }

  // Check for vague keywords
  const vagueKeywords = ['good', 'bad', 'excellent', 'poor', 'well', 'clear'];
  const hasVagueKeyword = vagueKeywords.some((keyword) => desc.includes(keyword));

  if (hasVagueKeyword && !hasNotExample && !hasYesExample) {
    warnings.push(
      `Criterion "${criterion.criterion}" uses vague language. Recommend NOT/YES examples instead.`,
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate complete rubric
 *
 * @param rubric Canvas rubric
 * @returns Validation result
 */
export function validateRubric(rubric: CanvasRubric): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rubric.criteria || rubric.criteria.length === 0) {
    errors.push('Rubric has no criteria');
    return { isValid: false, errors, warnings };
  }

  // Validate each criterion
  for (const criterion of rubric.criteria) {
    const result = validateRubricCriterion({
      criterion: criterion.description,
      points: criterion.points,
      description: criterion.long_description,
    });

    errors.push(...result.errors);
    warnings.push(...result.warnings);
  }

  // Check points sum
  const total = rubric.criteria.reduce((sum, c) => sum + c.points, 0);
  if (total === 0) {
    errors.push('Rubric total points is 0');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// COURSE STRUCTURE VALIDATION
// ============================================================================

/**
 * Validate course metadata
 *
 * @param title Course title
 * @param description Course description
 * @returns Validation result
 */
export function validateCourseMetadata(title: string, description: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!title || title.trim().length === 0) {
    errors.push('Course title is required');
  }

  if (!description || description.trim().length === 0) {
    errors.push('Course description is required');
  }

  if (title && title.length > 255) {
    warnings.push('Course title is longer than 255 characters (may be truncated in Canvas)');
  }

  if (description && description.length < 50) {
    warnings.push('Course description is very short (less than 50 characters)');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate module structure
 *
 * @param moduleId Module ID
 * @param moduleName Module name
 * @param itemCount Number of items in module
 * @returns Validation result
 */
export function validateModule(
  moduleId: string,
  moduleName: string,
  itemCount: number,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!moduleId || moduleId.trim().length === 0) {
    errors.push('Module ID is required');
  }

  if (!moduleName || moduleName.trim().length === 0) {
    errors.push('Module name is required');
  }

  if (itemCount === 0) {
    warnings.push(`Module "${moduleName}" has no items (page or assignments)`);
  }

  if (itemCount > 20) {
    warnings.push(`Module "${moduleName}" has many items (${itemCount}). Consider breaking into sub-modules.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// BATCH VALIDATION
// ============================================================================

/**
 * Validate entire course data structure
 *
 * @param assignments All assignments
 * @param expectedPoints Expected total points
 * @returns Comprehensive validation result
 */
export function validateCourseStructure(
  assignments: CanvasAssignment[],
  expectedPoints: number = 800,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate points
  const pointsResult = validatePointsTotal(assignments, expectedPoints);
  errors.push(...pointsResult.errors);
  warnings.push(...pointsResult.warnings);

  // Validate each assignment's rubric
  for (const assignment of assignments) {
    const rubricResult = validateRubric(assignment.rubric);
    errors.push(
      ...rubricResult.errors.map((e) => `[${assignment.name}] ${e}`),
    );
    warnings.push(
      ...rubricResult.warnings.map((w) => `[${assignment.name}] ${w}`),
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// REPORT GENERATION
// ============================================================================

/**
 * Generate human-readable validation report
 */
export function generateValidationReport(result: ValidationResult): string {
  let report = '';

  if (result.isValid) {
    report += '✅ VALIDATION PASSED\n\n';
  } else {
    report += '❌ VALIDATION FAILED\n\n';
  }

  if (result.errors.length > 0) {
    report += `Errors (${result.errors.length}):\n`;
    result.errors.forEach((e) => {
      report += `  ${e}\n`;
    });
    report += '\n';
  }

  if (result.warnings.length > 0) {
    report += `Warnings (${result.warnings.length}):\n`;
    result.warnings.forEach((w) => {
      report += `  ${w}\n`;
    });
    report += '\n';
  }

  return report;
}
