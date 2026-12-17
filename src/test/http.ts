const originalFetch = global.fetch;
export const mockFetch = jest.fn();

beforeEach(() => {
  global.fetch = mockFetch;
});

afterEach(() => {
  global.fetch = originalFetch;
  mockFetch.mockReset();
});

function response(status: number, body: unknown) {
  return {ok: status >= 200 && status < 300, status, json: async () => body};
}

export function respond(status: number, body: unknown) {
  mockFetch.mockResolvedValueOnce(response(status, body));
}

export function deferResponse() {
  let finish!: (status: number, body: unknown) => void;
  mockFetch.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = (status, body) => resolve(response(status, body));
    })
  );
  return finish;
}
