import { useState, useCallback, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import {
  executeRequest,
  parseHttpFile,
  saveToHistory,
  getHistory,
  clearHistory,
  isHttpFile,
  formatResponseBody,
  getDefaultHeaders,
  getSampleHttpContent,
} from '@/extensions/restClient';
import type { HttpMethod, HttpRequest, HttpResponse, RequestHistory } from '@/extensions/restClient';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET: '#89D185',
  POST: '#75BEFF',
  PUT: '#CE9178',
  DELETE: '#F14C4C',
  PATCH: '#CCA700',
  HEAD: '#569CD6',
  OPTIONS: '#B5CEA8',
};

const STATUS_COLORS: Record<number, string> = {
  200: '#89D185',
  201: '#89D185',
  204: '#89D185',
  301: '#75BEFF',
  302: '#75BEFF',
  304: '#75BEFF',
  400: '#CCA700',
  401: '#CCA700',
  403: '#CCA700',
  404: '#CCA700',
  500: '#F14C4C',
  502: '#F14C4C',
  503: '#F14C4C',
};

function getStatusColor(status: number): string {
  if (status >= 200 && status < 300) return STATUS_COLORS[200];
  if (status >= 300 && status < 400) return STATUS_COLORS[301];
  if (status >= 400 && status < 500) return STATUS_COLORS[400];
  if (status >= 500) return STATUS_COLORS[500];
  return '#858585';
}

export default function RestClientPanel() {
  const activeTab = useAppStore((s) => s.tabs.find((t) => t.id === s.activeTabId));
  const fileContents = useAppStore((s) => s.fileContents);

  const isHttp = activeTab ? isHttpFile(activeTab.path) : false;
  const httpContent = isHttp && activeTab
    ? (fileContents[activeTab.path] || activeTab.content || '')
    : '';

  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState<Record<string, string>>(getDefaultHeaders());
  const [body, setBody] = useState('');
  const [response, setResponse] = useState<HttpResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHeaders, setShowHeaders] = useState(false);
  const [history, setHistory] = useState<RequestHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [parsedRequests, setParsedRequests] = useState<HttpRequest[]>([]);
  const [selectedRequestIndex, setSelectedRequestIndex] = useState(0);

  // Load history
  useEffect(() => {
    setHistory(getHistory());
  }, []);

  // Parse .http file if active
  useEffect(() => {
    if (isHttp && httpContent) {
      const requests = parseHttpFile(httpContent);
      setParsedRequests(requests);
      if (requests.length > 0) {
        const req = requests[0];
        setMethod(req.method);
        setUrl(req.url);
        setHeaders({ ...getDefaultHeaders(), ...req.headers });
        setBody(req.body);
        setSelectedRequestIndex(0);
      }
    }
  }, [isHttp, httpContent]);

  const handleSend = useCallback(async () => {
    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);

    const request: HttpRequest = {
      method,
      url: url.trim(),
      headers,
      body,
    };

    try {
      const resp = await executeRequest(request);

      if (resp.error) {
        setError(resp.error);
      } else {
        setResponse(resp);
      }

      saveToHistory(request, resp);
      setHistory(getHistory());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [method, url, headers, body]);

  const handleLoadFromHistory = useCallback((entry: RequestHistory) => {
    setMethod(entry.request.method);
    setUrl(entry.request.url);
    setHeaders(entry.request.headers);
    setBody(entry.request.body);
    setResponse(entry.response);
    setError(null);
    setShowHistory(false);
  }, []);

  const handleSelectParsedRequest = useCallback(
    (index: number) => {
      if (index < parsedRequests.length) {
        setSelectedRequestIndex(index);
        const req = parsedRequests[index];
        setMethod(req.method);
        setUrl(req.url);
        setHeaders({ ...getDefaultHeaders(), ...req.headers });
        setBody(req.body);
      }
    },
    [parsedRequests]
  );

  const handleAddHeader = useCallback(() => {
    setHeaders((prev) => ({ ...prev, '': '' }));
  }, []);

  const handleUpdateHeader = useCallback((oldKey: string, newKey: string, value: string) => {
    setHeaders((prev) => {
      const next = { ...prev };
      if (oldKey !== newKey) delete next[oldKey];
      next[newKey] = value;
      return next;
    });
  }, []);

  const handleRemoveHeader = useCallback((key: string) => {
    setHeaders((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleLoadSample = useCallback(() => {
    const sample = getSampleHttpContent();
    const requests = parseHttpFile(sample);
    setParsedRequests(requests);
    if (requests.length > 0) {
      handleSelectParsedRequest(0);
    }
    setShowHistory(false);
  }, [handleSelectParsedRequest]);

  // Sidebar component for parsed requests / history
  const Sidebar = () => (
    <div
      className="shrink-0 overflow-auto"
      style={{
        width: 200,
        borderRight: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
      }}
    >
      {/* Tabs */}
      <div className="flex" style={{ borderBottom: '1px solid var(--border)' }}>
        <button
          onClick={() => setShowHistory(false)}
          className="flex-1"
          style={{
            padding: '6px 8px',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase' as const,
            background: !showHistory ? 'var(--bg-primary)' : 'transparent',
            color: !showHistory ? 'var(--fg-primary)' : 'var(--fg-secondary)',
            border: 'none',
            borderBottom: !showHistory ? '1px solid var(--fg-primary)' : 'none',
            cursor: 'pointer',
            letterSpacing: '0.05em',
          }}
        >
          Requests
        </button>
        <button
          onClick={() => setShowHistory(true)}
          className="flex-1"
          style={{
            padding: '6px 8px',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase' as const,
            background: showHistory ? 'var(--bg-primary)' : 'transparent',
            color: showHistory ? 'var(--fg-primary)' : 'var(--fg-secondary)',
            border: 'none',
            borderBottom: showHistory ? '1px solid var(--fg-primary)' : 'none',
            cursor: 'pointer',
            letterSpacing: '0.05em',
          }}
        >
          History
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: 4 }}>
        {showHistory ? (
          <>
            {history.length === 0 ? (
              <div style={{ padding: 12, fontSize: 11, color: 'var(--fg-muted)', textAlign: 'center' }}>
                No history yet
              </div>
            ) : (
              <>
                <button
                  onClick={() => {
                    clearHistory();
                    setHistory([]);
                  }}
                  style={{
                    width: '100%',
                    padding: '4px 8px',
                    fontSize: 11,
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    color: 'var(--fg-secondary)',
                    cursor: 'pointer',
                    marginBottom: 4,
                    fontFamily: 'inherit',
                    borderRadius: 3,
                  }}
                >
                  Clear All
                </button>
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    onClick={() => handleLoadFromHistory(entry)}
                    className="flex flex-col"
                    style={{
                      padding: '4px 6px',
                      cursor: 'pointer',
                      borderRadius: 3,
                      marginBottom: 2,
                      fontSize: 11,
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background = 'var(--highlight-hover)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span
                        style={{
                          color: METHOD_COLORS[entry.request.method as HttpMethod] || '#858585',
                          fontWeight: 700,
                          fontSize: 10,
                        }}
                      >
                        {entry.request.method}
                      </span>
                      <span
                        style={{
                          color: 'var(--fg-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          flex: 1,
                        }}
                      >
                        {entry.request.url}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span style={{ color: getStatusColor(entry.response.status), fontSize: 10 }}>
                        {entry.response.status} {entry.response.statusText}
                      </span>
                      <span style={{ color: 'var(--fg-muted)', fontSize: 10 }}>{entry.response.time}ms</span>
                    </div>
                  </div>
                ))}
              </>
            )}
          </>
        ) : (
          <>
            {/* Parsed requests or sample */}
            {parsedRequests.length === 0 ? (
              <div style={{ padding: 12, textAlign: 'center' }}>
                <p style={{ fontSize: 11, color: 'var(--fg-muted)', marginBottom: 8 }}>
                  {isHttp
                    ? 'No requests found in file'
                    : 'Open a .http file or load sample'}
                </p>
                <button
                  onClick={handleLoadSample}
                  style={{
                    padding: '4px 12px',
                    fontSize: 11,
                    background: 'var(--accent-blue)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 3,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Load Sample
                </button>
              </div>
            ) : (
              parsedRequests.map((req, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectParsedRequest(i)}
                  className="flex flex-col"
                  style={{
                    padding: '4px 6px',
                    cursor: 'pointer',
                    borderRadius: 3,
                    marginBottom: 2,
                    background: i === selectedRequestIndex ? 'var(--highlight-active)' : 'transparent',
                    fontSize: 11,
                  }}
                  onMouseEnter={(e) => {
                    if (i !== selectedRequestIndex) {
                      (e.currentTarget as HTMLElement).style.background = 'var(--highlight-hover)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (i !== selectedRequestIndex) {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }
                  }}
                >
                  <div className="flex items-center gap-1">
                    <span
                      style={{
                        color: METHOD_COLORS[req.method] || '#858585',
                        fontWeight: 700,
                        fontSize: 10,
                      }}
                    >
                      {req.method}
                    </span>
                    <span
                      style={{
                        color: 'var(--fg-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1,
                      }}
                    >
                      {req.url}
                    </span>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-full" style={{ background: 'var(--bg-primary)' }}>
      <Sidebar />

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-auto">
        {/* Request section */}
        <div className="shrink-0" style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>
          {/* Method + URL + Send */}
          <div className="flex items-center gap-2" style={{ marginBottom: 8 }}>
            {/* Method dropdown */}
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as HttpMethod)}
              style={{
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                color: METHOD_COLORS[method],
                fontSize: 12,
                fontWeight: 700,
                padding: '4px 8px',
                fontFamily: 'inherit',
                borderRadius: 3,
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {/* URL input */}
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://api.example.com/endpoint"
              style={{
                flex: 1,
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                color: 'var(--fg-primary)',
                fontSize: 12,
                padding: '4px 8px',
                fontFamily: "'Cascadia Code', monospace",
                borderRadius: 3,
                outline: 'none',
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              spellCheck={false}
            />

            {/* Send button */}
            <button
              onClick={handleSend}
              disabled={loading}
              className="flex items-center gap-1"
              style={{
                padding: '4px 14px',
                fontSize: 12,
                fontWeight: 700,
                background: loading ? 'var(--fg-muted)' : '#28A745',
                color: '#fff',
                border: 'none',
                borderRadius: 3,
                cursor: loading ? 'default' : 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {loading ? (
                <>
                  <span className="codicon codicon-loading codicon-modifier-spin" style={{ fontSize: 12 }} />
                  Sending...
                </>
              ) : (
                <>
                  <span className="codicon codicon-play" style={{ fontSize: 12 }} />
                  Send
                </>
              )}
            </button>
          </div>

          {/* Headers toggle */}
          <button
            onClick={() => setShowHeaders(!showHeaders)}
            className="flex items-center gap-1"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--fg-secondary)',
              fontSize: 11,
              cursor: 'pointer',
              fontFamily: 'inherit',
              padding: '2px 0',
              marginBottom: 4,
            }}
          >
            <span className={`codicon codicon-chevron-${showHeaders ? 'down' : 'right'}`} style={{ fontSize: 10 }} />
            Headers ({Object.keys(headers).length})
          </button>

          {/* Headers editor */}
          {showHeaders && (
            <div className="flex flex-col gap-1" style={{ paddingLeft: 12 }}>
              {Object.entries(headers).map(([key, value]) => (
                <div key={key} className="flex items-center gap-1">
                  <input
                    type="text"
                    defaultValue={key}
                    onBlur={(e) => handleUpdateHeader(key, e.target.value, value)}
                    placeholder="Header"
                    style={{
                      width: 160,
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg-primary)',
                      fontSize: 11,
                      padding: '2px 6px',
                      fontFamily: "'Cascadia Code', monospace",
                      borderRadius: 3,
                      outline: 'none',
                    }}
                    spellCheck={false}
                  />
                  <span style={{ color: 'var(--fg-muted)', fontSize: 11 }}>:</span>
                  <input
                    type="text"
                    defaultValue={value}
                    onBlur={(e) => handleUpdateHeader(key, key, e.target.value)}
                    placeholder="Value"
                    style={{
                      flex: 1,
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg-primary)',
                      fontSize: 11,
                      padding: '2px 6px',
                      fontFamily: "'Cascadia Code', monospace",
                      borderRadius: 3,
                      outline: 'none',
                    }}
                    spellCheck={false}
                  />
                  <button
                    onClick={() => handleRemoveHeader(key)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--fg-muted)',
                      cursor: 'pointer',
                      padding: 2,
                    }}
                  >
                    <span className="codicon codicon-close" style={{ fontSize: 10 }} />
                  </button>
                </div>
              ))}
              <button
                onClick={handleAddHeader}
                style={{
                  background: 'transparent',
                  border: '1px dashed var(--border)',
                  color: 'var(--fg-muted)',
                  fontSize: 11,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  padding: '2px 8px',
                  borderRadius: 3,
                  textAlign: 'left',
                }}
              >
                + Add Header
              </button>
            </div>
          )}

          {/* Body editor (for POST/PUT/PATCH) */}
          {(method === 'POST' || method === 'PUT' || method === 'PATCH') && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 11, color: 'var(--fg-secondary)', marginBottom: 4 }}>Body</div>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder='{"key": "value"}'
                style={{
                  width: '100%',
                  minHeight: 80,
                  maxHeight: 150,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg-primary)',
                  fontSize: 12,
                  padding: '6px 8px',
                  fontFamily: "'Cascadia Code', monospace",
                  borderRadius: 3,
                  outline: 'none',
                  resize: 'vertical',
                }}
                spellCheck={false}
              />
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div
            className="shrink-0 flex items-center gap-2"
            style={{
              padding: '8px 12px',
              background: 'rgba(241, 76, 76, 0.1)',
              borderBottom: '1px solid var(--border)',
              color: '#F14C4C',
              fontSize: 12,
            }}
          >
            <span className="codicon codicon-error" style={{ fontSize: 14, flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Response section */}
        {response && (
          <div className="flex-1 overflow-auto" style={{ padding: 12 }}>
            {/* Status line */}
            <div
              className="flex items-center gap-3"
              style={{ marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: getStatusColor(response.status),
                }}
              >
                HTTP/1.1 {response.status} {response.statusText}
              </span>
              <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                {response.time}ms
              </span>
              <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                {response.body.length} bytes
              </span>
            </div>

            {/* Response headers */}
            <div style={{ marginBottom: 12 }}>
              <button
                onClick={() => setShowHeaders(!showHeaders)}
                className="flex items-center gap-1"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--fg-secondary)',
                  fontSize: 11,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  padding: '2px 0',
                }}
              >
                <span className={`codicon codicon-chevron-${showHeaders ? 'down' : 'right'}`} style={{ fontSize: 10 }} />
                Response Headers ({Object.keys(response.headers).length})
              </button>
              {showHeaders && (
                <div
                  className="flex flex-col"
                  style={{
                    marginTop: 4,
                    padding: '4px 8px',
                    background: 'var(--bg-secondary)',
                    borderRadius: 3,
                    fontSize: 11,
                    fontFamily: "'Cascadia Code', monospace",
                  }}
                >
                  {Object.entries(response.headers).map(([key, value]) => (
                    <div key={key} className="flex" style={{ gap: 4 }}>
                      <span style={{ color: 'var(--fg-secondary)' }}>{key}:</span>
                      <span style={{ color: 'var(--fg-primary)' }}>{value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Response body */}
            <div>
              <div style={{ fontSize: 11, color: 'var(--fg-secondary)', marginBottom: 4, fontWeight: 700 }}>
                Body
              </div>
              <pre
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 3,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontFamily: "'Cascadia Code', monospace",
                  color: 'var(--fg-primary)',
                  overflow: 'auto',
                  maxHeight: '60vh',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {formatResponseBody(response.body, response.headers['content-type'] || '')}
              </pre>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!response && !error && (
          <div
            className="flex flex-col items-center justify-center h-full"
            style={{ color: 'var(--fg-secondary)', gap: 12 }}
          >
            <span className="codicon codicon-globe" style={{ fontSize: 48, opacity: 0.15 }} />
            <p style={{ fontSize: 13 }}>Send a request to see the response</p>
          </div>
        )}
      </div>
    </div>
  );
}
