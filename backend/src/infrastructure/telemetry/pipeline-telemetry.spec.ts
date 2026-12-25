import { readTelemetry } from './pipeline-telemetry';

const mockLoad = jest.fn<Promise<string>, [string]>();
jest.mock('node:fs/promises', () => ({
  readFile: (file: string) => mockLoad(file),
}));

describe('pipeline observations', () => {
  it('keeps the completed backfill while expiring old workers', async () => {
    mockLoad.mockImplementation((file) =>
      Promise.resolve(
        JSON.stringify({
          state: file.endsWith('backfill.json') ? 'completed' : 'running',
          heartbeat: Date.now() - 20000,
        }),
      ),
    );
    const result = await readTelemetry();
    expect(result.backfill.state).toBe('completed');
    expect(result.producer.state).toBe('stale');
    expect(result.processor.state).toBe('stale');
  });

  it('isolates unreadable services and exposes only allowed measurements', async () => {
    mockLoad
      .mockRejectedValueOnce(new Error('missing'))
      .mockResolvedValueOnce('{')
      .mockResolvedValueOnce(
        JSON.stringify({
          state: 'waiting',
          heartbeat: Date.now(),
          attempt: 2,
          secret: 'private',
          symbols: -1,
        }),
      );
    const result = await readTelemetry();
    expect(result.producer).toBeNull();
    expect(result.processor).toBeNull();
    expect(result.backfill).toMatchObject({ state: 'waiting', attempt: 2 });
    expect(result.backfill).not.toHaveProperty('secret');
    expect(result.backfill).not.toHaveProperty('symbols');
  });
});
