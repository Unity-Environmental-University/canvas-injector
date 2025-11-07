/**
 * HALE9000 Canvas Injector: Transformation Functions
 *
 * Self-documenting transformation pipeline:
 *   Markdown → HTML → Canvas objects
 *   Canvas HTML → Markdown (reverse)
 *
 * Each function documents the exact transformation rules via its signature and types.
 */

import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import type {
  FrontmatterData,
  ParsedMarkdownFile,
  RubricCriterion,
  CanvasRubric,
  HtmlTemplate,
  ExtractedTemplate,
  CanvasHtmlAnalysis,
  ReverseExtractionResult,
  TransformResult,
} from '../types/index.js';

const md = new MarkdownIt();

// ============================================================================
// PARSING: Extract structured data from markdown
// ============================================================================

/**
 * Read YAML frontmatter + markdown body from markdown source
 *
 * @param content Markdown string with optional frontmatter
 * @returns Parsed frontmatter data + body
 */
export function parseMarkdown(content: string): ParsedMarkdownFile {
  try {
    const { data, content: body } = matter(content);
    return { data: data as FrontmatterData, body };
  } catch (err) {
    return { data: {}, body: content };
  }
}

/**
 * Convert markdown body to HTML
 *
 * @param markdown Markdown source
 * @returns HTML string
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown) return '';
  return md.render(markdown);
}

/**
 * Extract HTML template from frontmatter
 *
 * @param frontmatter YAML frontmatter data
 * @returns Template object or null
 */
export function extractHtmlTemplate(frontmatter: FrontmatterData): ExtractedTemplate {
  const template = frontmatter.html_template;

  if (!template) return { type: null };

  if (typeof template === 'object' && 'full' in template && template.full) {
    return {
      type: 'full',
      template: template.full,
      placeholder: '{{ content }}',
    };
  }

  if (typeof template === 'object' && ('header' in template || 'footer' in template)) {
    return {
      type: 'wrapped',
      header: template.header,
      footer: template.footer,
    };
  }

  return { type: null };
}

/**
 * Apply HTML template to content
 *
 * @param content HTML content
 * @param template Extracted template
 * @returns Wrapped HTML or original content
 */
export function applyHtmlTemplate(content: string, template: ExtractedTemplate): string {
  if (!template || template.type === null) return content;

  if (template.type === 'full' && template.template && template.placeholder) {
    return template.template.replace(template.placeholder, content);
  }

  if (template.type === 'wrapped') {
    const header = template.header || '';
    const footer = template.footer || '';
    return header + content + footer;
  }

  return content;
}

/**
 * Extract rubric from frontmatter
 *
 * @param frontmatter YAML frontmatter data
 * @param title Assignment title
 * @returns Canvas rubric object
 */
export function extractRubric(frontmatter: FrontmatterData, title: string): CanvasRubric {
  const rubric = frontmatter.rubric || [];

  if (!Array.isArray(rubric) || rubric.length === 0) {
    // Fallback rubric
    return {
      title: frontmatter.rubric_title || `${title} Rubric`,
      criteria: [
        {
          description: 'Content Quality',
          points: frontmatter.points || 100,
          long_description: 'See assignment instructions for detailed rubric.',
        },
      ],
    };
  }

  return {
    title: frontmatter.rubric_title || `${title} Rubric`,
    criteria: rubric.map((crit: RubricCriterion) => ({
      description: crit.criterion,
      points: crit.points,
      long_description: crit.description || '',
    })),
  };
}

// ============================================================================
// REVERSE EXTRACTION: Canvas HTML → Markdown
// ============================================================================

/**
 * Decode HTML entities in text
 */
function decodeHtmlEntities(text: string): string {
  if (!text) return '';
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
    '&mdash;': '—',
    '&ndash;': '–',
  };
  return text.replace(/&[a-zA-Z0-9#]+;/g, (match) => entities[match] || match);
}

/**
 * Strip HTML tags and clean whitespace
 */
export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Convert HTML to Markdown
 * Handles: h1-h6, p, ul/ol, strong, em, a, blockquote
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return '';

  let markdown = html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '\n# $1\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '\n## $1\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '\n### $1\n')
    .replace(/<h4[^>]*>(.*?)<\/h4>/gi, '\n#### $1\n')
    .replace(/<h5[^>]*>(.*?)<\/h5>/gi, '\n##### $1\n')
    .replace(/<h6[^>]*>(.*?)<\/h6>/gi, '\n###### $1\n')
    .replace(/<p[^>]*>(.*?)<\/p>/gi, '\n$1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (match, content) => {
      return '\n' + content.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n') + '\n';
    })
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (match, content) => {
      let counter = 1;
      return (
        '\n' +
        content.replace(/<li[^>]*>(.*?)<\/li>/gi, () => `${counter++}. $1\n`) +
        '\n'
      );
    })
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (match, content) => {
      return '\n> ' + content.trim().replace(/\n/g, '\n> ') + '\n';
    })
    .replace(/\n\n\n+/g, '\n\n');

  return decodeHtmlEntities(markdown).trim();
}

/**
 * Analyze Canvas HTML to detect theme and extract components
 * Detects Canvas Banner Template (CBT) / Curio theming
 */
export function analyzeCanvasHtml(htmlContent: string): CanvasHtmlAnalysis {
  const analysis: CanvasHtmlAnalysis = {
    theme: 'unknown',
    hasHeader: false,
    hasFooter: false,
    headerHtml: null,
    footerHtml: null,
    contentHtml: null,
    cssUrl: null,
    jsUrl: null,
    title: null,
    points: null,
    dueAt: null,
  };

  if (!htmlContent) return analysis;

  // Detect Canvas Banner Template (CBT) / Curio
  const cbcCssMatch = htmlContent.match(/<link[^>]*href="([^"]*UTC_Template[^"]*)"/i);
  const cbcScriptMatch = htmlContent.match(/<script[^>]*src="([^"]*UTC_Template[^"]*)"/i);
  const cbtBannerMatch = htmlContent.match(/<div[^>]*class="[^"]*cbt-banner[^"]*"[^>]*>[\s\S]*?<\/div>/i);

  if (cbcCssMatch || cbcScriptMatch || cbtBannerMatch) {
    analysis.theme = 'cbt';
    analysis.cssUrl = cbcCssMatch ? cbcCssMatch[1] : null;
    analysis.jsUrl = cbcScriptMatch ? cbcScriptMatch[1] : null;

    if (cbtBannerMatch) {
      analysis.hasHeader = true;
      analysis.headerHtml = cbtBannerMatch[0];
      const headerEnd = htmlContent.indexOf(cbtBannerMatch[0]) + cbtBannerMatch[0].length;
      analysis.contentHtml = htmlContent.substring(headerEnd);
    } else {
      analysis.contentHtml = htmlContent;
    }
  } else {
    // Fallback: look for generic header/footer divs
    const headerMatch = htmlContent.match(/<div[^>]*class="[^"]*header[^"]*"[^>]*>[\s\S]*?<\/div>/i);
    const footerMatch = htmlContent.match(/<div[^>]*class="[^"]*footer[^"]*"[^>]*>[\s\S]*?<\/div>/i);

    if (headerMatch) {
      analysis.hasHeader = true;
      analysis.headerHtml = headerMatch[0];
    }

    if (footerMatch) {
      analysis.hasFooter = true;
      analysis.footerHtml = footerMatch[0];
    }

    analysis.contentHtml = htmlContent;
  }

  // Extract title
  const h1Match = htmlContent.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  const titleMatch = htmlContent.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (h1Match) analysis.title = stripHtml(h1Match[1]);
  else if (titleMatch) analysis.title = stripHtml(titleMatch[1]);

  // Extract points
  const pointsMatch = htmlContent.match(/(\d+)\s*points?/i);
  if (pointsMatch) analysis.points = parseInt(pointsMatch[1]);

  // Extract due date
  const dueMatch = htmlContent.match(/due\s*at?:?\s*(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/i);
  if (dueMatch) analysis.dueAt = dueMatch[1];

  return analysis;
}

/**
 * Extract rubric from Canvas HTML (rubric table)
 */
export function extractRubricFromHtml(htmlContent: string): RubricCriterion[] | null {
  if (!htmlContent) return null;

  const rubric: RubricCriterion[] = [];
  const rubricTableMatch = htmlContent.match(/<table[^>]*class="[^"]*rubric[^"]*"[^>]*>[\s\S]*?<\/table>/i);

  if (!rubricTableMatch) return null;

  const tableHtml = rubricTableMatch[0];
  const rowMatches = [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  let isHeaderRow = true;

  for (const rowMatch of rowMatches) {
    if (isHeaderRow) {
      isHeaderRow = false;
      continue;
    }

    const rowHtml = rowMatch[1];
    const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)];

    if (cells.length >= 2) {
      const criterion = stripHtml(cells[0][1]);
      const pointsText = stripHtml(cells[1][1]);
      const pointsMatch = pointsText.match(/(\d+)/);
      const points = pointsMatch ? parseInt(pointsMatch[1]) : 0;
      const description = cells.length > 2 ? stripHtml(cells[2][1]) : '';

      rubric.push({
        criterion,
        points,
        description,
      });
    }
  }

  return rubric.length > 0 ? rubric : null;
}

/**
 * Reverse-extract Canvas HTML into markdown with template preservation
 *
 * @param htmlContent Canvas HTML (potentially with CBT theming)
 * @returns Markdown with YAML frontmatter + analysis
 */
export function reverseExtractFromCanvasHtml(htmlContent: string): TransformResult<ReverseExtractionResult> {
  try {
    const analysis = analyzeCanvasHtml(htmlContent);
    const rubric = extractRubricFromHtml(htmlContent);
    const contentHtml = analysis.contentHtml || htmlContent;
    const bodyMarkdown = htmlToMarkdown(contentHtml);

    // Build YAML frontmatter
    const frontmatter: Record<string, unknown> = {
      title: analysis.title || 'Assignment Title',
    };

    if (analysis.points) {
      frontmatter.points = analysis.points;
    }

    if (analysis.dueAt) {
      frontmatter.due_at = analysis.dueAt;
    }

    if (rubric && rubric.length > 0) {
      frontmatter.rubric = rubric;
    }

    if (analysis.theme === 'cbt') {
      frontmatter.html_template = {
        header: analysis.headerHtml || null,
      };
      if (analysis.cssUrl) {
        frontmatter.canvas_css = analysis.cssUrl;
      }
      if (analysis.jsUrl) {
        frontmatter.canvas_js = analysis.jsUrl;
      }
    } else if (analysis.hasHeader || analysis.hasFooter) {
      frontmatter.html_template = {
        header: analysis.headerHtml || null,
        footer: analysis.footerHtml || null,
      };
    }

    // Build YAML string
    const yamlStr = Object.entries(frontmatter)
      .map(([key, value]) => {
        if (value === null) return null;

        if (typeof value === 'string') {
          const escaped = value.replace(/"/g, '\\"');
          return `${key}: "${escaped}"`;
        }

        if (Array.isArray(value)) {
          const items = value
            .map((item: RubricCriterion) => {
              let yamlItem = `  - criterion: "${item.criterion.replace(/"/g, '\\"')}"`;
              yamlItem += `\n    points: ${item.points}`;
              yamlItem += `\n    description: "${item.description.replace(/"/g, '\\"')}"`;
              return yamlItem;
            })
            .join('\n');
          return `${key}:\n${items}`;
        }

        if (typeof value === 'object') {
          let yamlObj = `${key}:`;
          Object.entries(value).forEach(([k, v]) => {
            if (v !== null) {
              yamlObj += `\n  ${k}: "${String(v).replace(/"/g, '\\"')}"`;
            }
          });
          return yamlObj;
        }

        return `${key}: ${value}`;
      })
      .filter((x) => x)
      .join('\n');

    const markdown = `---\n${yamlStr}\n---\n\n${bodyMarkdown}\n`;

    return {
      success: true,
      data: {
        markdown,
        analysis,
        rubric,
      },
      warnings: [],
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
      warnings: [],
    };
  }
}

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

/**
 * Batch transform markdown files to Canvas objects
 */
export function transformMarkdownToHtml(files: Map<string, string>): Map<string, string> {
  const results = new Map<string, string>();
  for (const [path, content] of files) {
    const parsed = parseMarkdown(content);
    const html = markdownToHtml(parsed.body);
    const template = extractHtmlTemplate(parsed.data);
    const wrapped = applyHtmlTemplate(html, template);
    results.set(path, wrapped);
  }
  return results;
}
