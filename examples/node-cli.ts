/**
 * Example: Node.js CLI Usage
 *
 * This example shows how to use the Canvas Injector library in a Node.js CLI context.
 * Run with: npx ts-node examples/node-cli.ts
 */

import {
  parseMarkdown,
  reverseExtractFromCanvasHtml,
  validateCourseStructure,
} from '../src/index.js';
import { CanvasApiClient, uploadCourseWithProgress } from '../src/api/index.js';
import { generateValidationReport } from '../src/validators/index.js';

// ============================================================================
// EXAMPLE 1: Parse markdown and extract metadata
// ============================================================================

async function example1_parseMarkdown() {
  console.log('📝 EXAMPLE 1: Parse Markdown\n');

  const markdown = `---
title: "Module 1 Assignment"
points: 100
due_at: "2025-12-31"
rubric:
  - criterion: "Theoretical Grounding"
    points: 30
    description: "NOT: student mentions theory / YES: student applies theory with specific examples"
  - criterion: "Analysis Depth"
    points: 40
    description: "NOT: surface-level summary / YES: critical examination of assumptions"
  - criterion: "Writing Quality"
    points: 30
    description: "NOT: informal tone / YES: academic register with clear transitions"
---

# Assignment Instructions

Analyze how Skinner's behavioral theory applies to dark patterns in AI products.

## Requirements

1. Select one AI product (ChatGPT, Netflix, TikTok, etc.)
2. Identify 3 dark patterns that exploit behavioral psychology
3. Explain using Skinner's reinforcement schedule concepts
4. Propose redesign that respects user agency
`;

  const parsed = parseMarkdown(markdown);

  console.log('Title:', parsed.data.title);
  console.log('Points:', parsed.data.points);
  console.log('Due:', parsed.data.due_at);
  console.log('Rubric Criteria:', parsed.data.rubric?.length);
  console.log('Body preview:', parsed.body.substring(0, 50) + '...');
  console.log();
}

// ============================================================================
// EXAMPLE 2: Reverse-extract Canvas HTML
// ============================================================================

async function example2_reverseExtract() {
  console.log('🔄 EXAMPLE 2: Reverse-Extract Canvas HTML\n');

  const canvasHtml = `
<link rel="stylesheet" href="https://instructure-uploads.s3.amazonaws.com/account_98244/attachments/278512517/UTC_Template2023_Mobile.css">

<div class="scaffold-media-box cbt-banner cbt-image-banner cbt-home-banner">
  <div class="cbt-banner-inner flexbox v">
    <div class="cbt-banner-header flexbox">
      <div>
        <p>Module 1</p>
        <h1>B.F. Skinner & Behaviorism</h1>
      </div>
    </div>
    <div class="cbt-banner-image">
      <img src="https://example.com/banner.jpg" alt="">
    </div>
  </div>
</div>

<div class="scaffold-media-box cbt-content">
  <h2>Analyze Dark Patterns Using Behavioral Theory</h2>
  <p>Select an AI product and identify dark patterns...</p>
</div>

<script src="https://instructure-uploads.s3.amazonaws.com/account_98244/attachments/279604482/UTC_Template2023_Mobile.js"></script>
`;

  const result = reverseExtractFromCanvasHtml(canvasHtml);

  if (result.success && result.data) {
    console.log('✅ Extraction successful');
    console.log('Theme detected:', result.data.analysis.theme);
    console.log('CSS URL:', result.data.analysis.cssUrl?.substring(0, 50) + '...');
    console.log('JS URL:', result.data.analysis.jsUrl?.substring(0, 50) + '...');
    console.log('Has header:', result.data.analysis.hasHeader);
    console.log('Title extracted:', result.data.analysis.title);
    console.log('\nMarkdown preview (first 200 chars):');
    console.log(result.data.markdown.substring(0, 200) + '...');
  } else {
    console.log('❌ Extraction failed:', result.error);
  }
  console.log();
}

// ============================================================================
// EXAMPLE 3: Validate course structure
// ============================================================================

async function example3_validateCourse() {
  console.log('✅ EXAMPLE 3: Validate Course Structure\n');

  const assignments = [
    {
      id: 'assign_m1_assignment',
      name: 'Module 1: Skinner Analysis',
      points_possible: 100,
      module_id: 'module_1',
      rubric: {
        title: 'Module 1 Rubric',
        criteria: [
          {
            description: 'Theoretical Grounding',
            points: 30,
            long_description: 'NOT: mentions Skinner / YES: applies reinforcement schedule concepts',
          },
          {
            description: 'Product Analysis',
            points: 40,
            long_description: 'NOT: surface description / YES: identifies specific dark pattern mechanisms',
          },
          {
            description: 'Writing Quality',
            points: 30,
            long_description: 'NOT: informal / YES: academic register with clear structure',
          },
        ],
      },
    } as any,
    {
      id: 'assign_m2_assignment',
      name: 'Module 2: Piaget Analysis',
      points_possible: 100,
      module_id: 'module_2',
      rubric: {
        title: 'Module 2 Rubric',
        criteria: [
          { description: 'Cognitive Development', points: 50, long_description: '...' },
          { description: 'Design Application', points: 50, long_description: '...' },
        ],
      },
    } as any,
  ];

  const result = validateCourseStructure(assignments, 200);

  console.log('Report:');
  console.log(generateValidationReport(result));
}

// ============================================================================
// EXAMPLE 4: Use Canvas API Client
// ============================================================================

async function example4_canvasApi() {
  console.log('🔌 EXAMPLE 4: Canvas API Client\n');

  // Note: This requires real credentials
  const canvasUrl = process.env.CANVAS_URL;
  const canvasToken = process.env.CANVAS_TOKEN;

  if (!canvasUrl || !canvasToken) {
    console.log('⚠️  Skipping Canvas API example (requires CANVAS_URL and CANVAS_TOKEN env vars)');
    return;
  }

  const client = new CanvasApiClient({
    baseUrl: canvasUrl,
    token: canvasToken,
  });

  // Example: Get course
  try {
    const courseId = 123; // Replace with real course ID
    const course = await client.getCourse(courseId);
    console.log('✅ Retrieved course:', (course.data as any).name);
  } catch (err) {
    console.log('❌ API call failed (expected if course ID is invalid)');
  }

  console.log('\nAPI Client is ready for:');
  console.log('  - client.getCourse(courseId)');
  console.log('  - client.createModule(courseId, module)');
  console.log('  - client.createAssignment(courseId, assignment)');
  console.log('  - client.uploadCourseData(courseId, courseData)');
}

// ============================================================================
// RUN ALL EXAMPLES
// ============================================================================

async function main() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║ HALE9000 Canvas Injector Library Examples                       ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  await example1_parseMarkdown();
  await example2_reverseExtract();
  await example3_validateCourse();
  await example4_canvasApi();

  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║ Examples complete! Read the source for more use cases.          ║');
  console.log('╚════════════════════════════════════════════════════════════════╝');
}

main().catch(console.error);
