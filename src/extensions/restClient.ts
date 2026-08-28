/**
 * REST Client Extension - HTTP request executor
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers: Record<string, string>;
  body: string;
}

export interface HttpResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  time: number; // ms
  error?: string;
}

export interface RequestHistory {
  id: string;
  timestamp: number;
  request: HttpRequest;
  response: HttpResponse;
}

const HISTORY_KEY = 'rest-client-history';

/**
 * Parse HTTP request from .http file content
 */
export function parseHttpFile(content: string): HttpRequest[] {
  const requests: HttpRequest[] = [];
  const lines = content.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    // Skip empty lines and comments
    if (!line || line.startsWith('#') || line.startsWith('//')) {
      i++;
      continue;
    }

    // Skip separators
    if (line.startsWith('###')) {
      i++;
      continue;
    }

    // Try to parse a request line
    const requestMatch = line.match(/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\s+(.+)$/i);
    if (requestMatch) {
      const method = requestMatch[1].toUpperCase() as HttpMethod;
      const url = requestMatch[2].trim();
      const headers: Record<string, string> = {};
      let body = '';
      i++;

      // Parse headers
      while (i < lines.length && lines[i].trim() && !lines[i].trim().startsWith('#') && lines[i].trim().startsWith('//') === false) {
        const headerMatch = lines[i].match(/^([A-Za-z-]+):\s*(.+)$/);
        if (headerMatch) {
          headers[headerMatch[1]] = headerMatch[2];
          i++;
        } else {
          break;
        }
      }

      // Skip empty line after headers
      if (i < lines.length && lines[i].trim() === '') {
        i++;
      }

      // Parse body
      const bodyLines: string[] = [];
      while (i < lines.length && lines[i].trim() && !lines[i].trim().match(/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\s+/) && !lines[i].trim().startsWith('###')) {
        bodyLines.push(lines[i]);
        i++;
      }
      body = bodyLines.join('\n').trim();

      requests.push({ method, url, headers, body });
    } else {
      i++;
    }
  }

  return requests;
}

/**
 * Execute a real HTTP request using fetch()
 */
export async function executeRequest(request: HttpRequest): Promise<HttpResponse> {
  const startTime = performance.now();

  try {
    const options: RequestInit = {
      method: request.method,
      headers: request.headers,
    };

    if (request.method !== 'GET' && request.method !== 'HEAD' && request.body) {
      options.body = request.body;
    }

    const response = await fetch(request.url, options);
    const time = Math.round(performance.now() - startTime);

    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    const contentType = response.headers.get('content-type') || '';
    let body = '';

    if (contentType.includes('application/json')) {
      const json = await response.json();
      body = JSON.stringify(json, null, 2);
    } else {
      body = await response.text();
    }

    return {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      body,
      time,
    };
  } catch (err) {
    const time = Math.round(performance.now() - startTime);
    return {
      status: 0,
      statusText: 'Network Error',
      headers: {},
      body: '',
      time,
      error: (err as Error).message,
    };
  }
}

/**
 * Save request to history
 */
export function saveToHistory(request: HttpRequest, response: HttpResponse): RequestHistory {
  const entry: RequestHistory = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    timestamp: Date.now(),
    request,
    response,
  };

  try {
    const existing = getHistory();
    const updated = [entry, ...existing].slice(0, 50); // Keep last 50
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }

  return entry;
}

/**
 * Get request history
 */
export function getHistory(): RequestHistory[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore parse errors
  }
  return [];
}

/**
 * Clear request history
 */
export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Check if a file is an .http file
 */
export function isHttpFile(filePath: string): boolean {
  return filePath.endsWith('.http');
}

/**
 * Format response body with syntax highlighting
 */
export function formatResponseBody(body: string, contentType: string): string {
  if (contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(body);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return body;
    }
  }
  return body;
}

/**
 * Get default headers for a request
 */
export function getDefaultHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'VSCode-Web-REST-Client/1.0',
  };
}

/**
 * Create a sample .http file content for demo
 */
export function getSampleHttpContent(): string {
  return `### GitHub API - Get user
GET https://api.github.com/users/github

### JSONPlaceholder - Get posts
GET https://jsonplaceholder.typicode.com/posts?_limit=5

### JSONPlaceholder - Create post
POST https://jsonplaceholder.typicode.com/posts
Content-Type: application/json

{
  "title": "foo",
  "body": "bar",
  "userId": 1
}

### HTTPBin - Test headers
GET https://httpbin.org/get

### HTTPBin - POST test
POST https://httpbin.org/post
Content-Type: application/json

{
  "message": "Hello from VS Code: Web REST Client"
}
`;
}
