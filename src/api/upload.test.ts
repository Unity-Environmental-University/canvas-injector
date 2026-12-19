import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { CanvasApiClient, uploadCourseWithProgress } from './index.ts';
import type { CanvasCourseData } from '../types/index.ts';

const course: CanvasCourseData = {
  course: {
    name: 'Ecology', course_code: 'BIO', credits: 3, term_id: null, is_public: false,
    description: '', default_view: 'modules', public_syllabus: false,
    public_syllabus_to_auth: false, course_color: null, course_image: null, friendly_name: null,
  },
  modules: [{ id: 'm1', name: 'Forest', position: 1, items: [] }],
  assignments: [{
    id: 'a1', name: 'Survey', module_id: 'm1', points_possible: 10, due_at: null,
    description: '', rubric: { title: 'Survey', criteria: [] },
    submission_types: ['online_text_entry'], grading_type: 'points',
  }],
  pages: [{ title: 'Field notes', body: 'Record your observations.' }],
  learning_objectives: [],
};

function mockCanvas(t: TestContext, statuses: number[]) {
  const calls = t.mock.method(globalThis, 'fetch', async () => {
    const status = statuses.shift() ?? 201;
    const body = status >= 400 ? { errors: [{ message: 'Rejected' }] } : { id: 1 };
    return Response.json(body, { status });
  });
  const client = new CanvasApiClient({ baseUrl: 'https://canvas.example', token: 'test' });
  return { calls, client };
}

test('stops on a rejected course update before creating any content', async t => {
  const { client, calls } = mockCanvas(t, [403]);
  const result = await client.uploadCourseData(1, course);
  assert.equal(result.success, false);
  assert.match(result.errors[0], /403/);
  assert.deepEqual(result.created, { modules: 0, assignments: 0, pages: 0 });
  assert.equal(calls.mock.callCount(), 1);
});

test('counts only confirmed creations and stops after a failed assignment', async t => {
  const { client, calls } = mockCanvas(t, [200, 201, 422]);
  const result = await client.uploadCourseData(1, course);
  assert.equal(result.success, false);
  assert.match(result.errors[0], /Survey.*422/);
  assert.deepEqual(result.created, { modules: 1, assignments: 0, pages: 0 });
  assert.equal(calls.mock.callCount(), 3);
});

test('does not announce completion when a page upload fails', async t => {
  const { client } = mockCanvas(t, [201, 201, 503]);
  const progress: string[] = [];
  const result = await uploadCourseWithProgress(client, 1, course, p => progress.push(p.status));
  assert.equal(result.success, false);
  assert.match(result.errors[0], /Field notes.*503/);
  assert.ok(!progress.includes('Upload complete'));
});

test('accepts 200 and 201 responses in both upload paths', async t => {
  const { client } = mockCanvas(t, [200, 201, 201, 201]);
  const result = await client.uploadCourseData(1, course);
  assert.equal(result.success, true);
  assert.deepEqual(result.created, { modules: 1, assignments: 1, pages: 1 });
  const progress: string[] = [];
  const batch = await uploadCourseWithProgress(client, 1, course, p => progress.push(p.status));
  assert.equal(batch.success, true);
  assert.equal(progress.at(-1), 'Upload complete');
});
