import assert from 'node:assert/strict';
import test from 'node:test';
import { CanvasApiClient } from './index.ts';

const baseUrl = 'https://canvas.example';
const client = new CanvasApiClient({ baseUrl, token: 'fixture' });
const course = '/api/v1/courses/7';

test('a backup follows absolute and relative next links for all three lists in order', async t => {
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const { pathname, search } = new URL(url);
    requests.push(url);
    if (pathname === course) return Response.json({ name: 'Ecology' });
    const page = search === '' ? 1 : search === '?cursor=abc%2Bdef' ? 2 : 3;
    const first = `<${baseUrl}${pathname}>; rel="first"`;
    const next = page === 1 ? `${baseUrl}${pathname}?cursor=abc%2Bdef` : '?page=3';
    const link = page === 3 ? first : `${first}, <${next}>; rel="next"`;
    return Response.json([{ id: page }], { headers: { Link: link } });
  });

  const backup = await client.exportCourseData(7);
  for (const items of [backup.modules, backup.assignments, backup.pages]) {
    assert.deepEqual(items, [{ id: 1 }, { id: 2 }, { id: 3 }]);
  }
  assert.equal(requests.length, 10);
});

test('a failed second page stops the export without reporting partial results', async t => {
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.endsWith('/assignments')) {
      return Response.json([{ id: 1 }], { headers: { Link: '<?page=2>; rel="next"' } });
    }
    if (url.endsWith('?page=2')) return Response.json({ errors: [] }, { status: 503 });
    return Response.json(url.endsWith(course) ? {} : []);
  });
  await assert.rejects(client.exportCourseData(7), /assignments.*503/);
});

test('a failed course detail request stops the backup', async t => {
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.endsWith(course) ? Response.json({ errors: [] }, { status: 404 }) : Response.json([]),
  );
  await assert.rejects(client.exportCourseData(7), /course.*404/);
});

for (const next of ['https://other.example/page', `${baseUrl}${course}/modules`]) {
  test(`does not request an off-origin or repeated next URL: ${next}`, async t => {
    const calls = t.mock.method(globalThis, 'fetch', async () =>
      Response.json([], { headers: { Link: `<${next}>; rel="next"` } }),
    );
    await assert.rejects(client.getModules(7), /pagination/);
    assert.equal(calls.mock.callCount(), 1);
  });
}
