import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { minimatch } from 'minimatch';

interface SearchMatch {
  line: number;
  text: string;
  start: number;
  end: number;
}

interface FileResult {
  path: string;
  name: string;
  matches: SearchMatch[];
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: 'codicon-file-code', ts: 'codicon-file-code', jsx: 'codicon-file-code', js: 'codicon-file-code',
    html: 'codicon-file-html', css: 'codicon-file-css', json: 'codicon-file-json',
    md: 'codicon-file-text', py: 'codicon-file-code', go: 'codicon-file-code',
    rs: 'codicon-file-code', java: 'codicon-file-code', cpp: 'codicon-file-code',
    yaml: 'codicon-file-text', yml: 'codicon-file-text', sql: 'codicon-file-code',
    sh: 'codicon-file-code', dockerfile: 'codicon-file-code', http: 'codicon-file-code',
  };
  return map[ext] || 'codicon-file';
}

function getFileIconColor(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: '#3178C6', ts: '#3178C6', jsx: '#F7DF1E', js: '#F7DF1E',
    html: '#E34C26', css: '#563D7C', json: '#858585', md: '#083FA1',
    py: '#3776AB', go: '#00ADD8', rs: '#DEA584', java: '#B07219', cpp: '#5584A4',
  };
  return map[ext] || '#858585';
}

export default function SearchPanel() {
  const files = useAppStore((s) => s.files);
  const fileContents = useAppStore((s) => s.fileContents);
  const openTab = useAppStore((s) => s.openTab);

  const [query, setQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [includePattern, setIncludePattern] = useState('');
  const [excludePattern, setExcludePattern] = useState('node_modules/');
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set());
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => { if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current); };
  }, [query]);

  const allFilePaths = useMemo(() => {
    const paths: { path: string; name: string }[] = [];
    function collect(nodes: any[]) {
      for (const node of nodes) {
        if (node.type === 'file') {
          paths.push({ path: node.path, name: node.name });
        } else if (node.children) {
          collect(node.children);
        }
      }
    }
    collect(files);
    return paths;
  }, [files]);

  const searchResults = useMemo((): FileResult[] => {
    if (!debouncedQuery.trim()) return [];

    let regex: RegExp;
    try {
      if (useRegex) {
        const flags = matchCase ? 'g' : 'gi';
        regex = new RegExp(debouncedQuery, flags);
      } else {
        const escaped = debouncedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const flags = matchCase ? 'g' : 'gi';
        regex = new RegExp(escaped, flags);
      }
    } catch {
      return [];
    }

    const results: FileResult[] = [];

    for (const { path, name } of allFilePaths) {
      const content = fileContents[path];
      if (content === undefined) continue;

      if (includePattern && !minimatch(path, includePattern, { dot: true })) continue;
      if (excludePattern) {
        const excludes = excludePattern.split(',').map(s => s.trim()).filter(Boolean);
        if (excludes.some(p => minimatch(path, p, { dot: true }) || path.includes(p))) continue;
      }

      const lines = content.split('\n');
      const matches: SearchMatch[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        regex.lastIndex = 0;

        if (wholeWord) {
          const words = line.split(/\\b/);
          let charIdx = 0;
          for (let w = 0; w < words.length; w++) {
            const word = words[w];
            const wordRegex = useRegex ? new RegExp(`^(?:${debouncedQuery})$`, matchCase ? '' : 'i') : null;
            if (wordRegex ? wordRegex.test(word) : (matchCase ? word === debouncedQuery : word.toLowerCase() === debouncedQuery.toLowerCase())) {
              matches.push({ line: i + 1, text: line, start: charIdx, end: charIdx + word.length });
            }
            charIdx += word.length;
          }
        } else {
          let match;
          while ((match = regex.exec(line)) !== null) {
            matches.push({ line: i + 1, text: line, start: match.index, end: match.index + match[0].length });
            if (match.index === regex.lastIndex) regex.lastIndex++;
          }
        }
      }

      if (matches.length > 0) {
        results.push({ path, name, matches });
      }
    }

    return results;
  }, [debouncedQuery, allFilePaths, fileContents, matchCase, wholeWord, useRegex, includePattern, excludePattern]);

  const toggleExpanded = useCallback((path: string) => {
    setExpandedFiles(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const handleReplaceAll = useCallback(() => {
    // Simulated replace all - shows toast
    const totalMatches = searchResults.reduce((sum, r) => sum + r.matches.length, 0);
    if (totalMatches > 0) {
      useAppStore.getState().showToast(`Replaced ${totalMatches} matches in ${searchResults.length} files`);
    }
  }, [searchResults]);

  const handleOpenFile = useCallback((path: string, line: number) => {
    openTab(path);
    // Set cursor position after a short delay for editor to load
    setTimeout(() => {
      const editor = (window as any).monacoEditorInstance;
      if (editor) {
        editor.revealLineInCenter(line);
        editor.setPosition({ lineNumber: line, column: 1 });
        editor.focus();
      }
    }, 100);
  }, [openTab]);

  const totalResults = searchResults.reduce((sum, r) => sum + r.matches.length, 0);
  const totalFiles = searchResults.length;

  const toggleButtonStyle = (active: boolean): React.CSSProperties => ({
    width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: active ? 'var(--bg-quaternary)' : 'transparent',
    border: 'none', cursor: 'pointer', color: active ? 'var(--fg-primary)' : 'var(--fg-secondary)',
    borderRadius: 3, fontSize: 12, fontWeight: active ? 700 : 400,
    transition: 'background 80ms, color 80ms',
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div
        className="flex items-center justify-between shrink-0"
        style={{ height: 35, padding: '0 12px 0 20px' }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Search
        </span>
      </div>

      <div className="flex-1 overflow-auto" style={{ padding: '0 12px 8px' }}>
        {/* Search Input Row */}
        <div style={{ position: 'relative', marginBottom: 4 }}>
          <input
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: '100%', height: 26, background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--fg-primary)', fontSize: 13, padding: '0 74px 0 8px', outline: 'none',
              fontFamily: 'inherit', transition: 'border-color 150ms',
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--border-light)'; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          />
          <div className="flex items-center" style={{ position: 'absolute', right: 2, top: 2, gap: 1 }}>
            <button title="Match Case" onClick={() => setMatchCase(!matchCase)} style={toggleButtonStyle(matchCase)}>Aa</button>
            <button title="Match Whole Word" onClick={() => setWholeWord(!wholeWord)} style={toggleButtonStyle(wholeWord)}>\\b</button>
            <button title="Use Regular Expression" onClick={() => setUseRegex(!useRegex)} style={toggleButtonStyle(useRegex)}>.*</button>
          </div>
        </div>

        {/* Replace toggle + input */}
        <div className="flex items-center" style={{ marginBottom: 4, gap: 4 }}>
          <button
            onClick={() => setShowReplace(!showReplace)}
            className={`codicon ${showReplace ? 'codicon-chevron-down' : 'codicon-chevron-right'}`}
            style={{ fontSize: 12, color: 'var(--fg-secondary)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          />
          <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>Replace</span>
        </div>
        {showReplace && (
          <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
            <input
              placeholder="Replace"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              style={{
                flex: 1, height: 26, background: 'var(--bg-primary)', border: '1px solid var(--border)',
                color: 'var(--fg-primary)', fontSize: 13, padding: '0 8px', outline: 'none', fontFamily: 'inherit',
              }}
            />
            <button
              onClick={handleReplaceAll}
              disabled={!replaceQuery.trim() || totalResults === 0}
              style={{
                padding: '2px 10px', background: 'var(--accent-blue)', color: '#FFFFFF', border: 'none',
                fontSize: 11, cursor: totalResults > 0 ? 'pointer' : 'not-allowed', borderRadius: 3,
                fontFamily: 'inherit', opacity: totalResults > 0 ? 1 : 0.4, whiteSpace: 'nowrap',
              }}
            >
              Replace All
            </button>
          </div>
        )}

        {/* Include/Exclude patterns */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
          <input
            placeholder="Include: *.tsx"
            value={includePattern}
            onChange={(e) => setIncludePattern(e.target.value)}
            style={{
              flex: 1, height: 24, background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--fg-primary)', fontSize: 11, padding: '0 6px', outline: 'none', fontFamily: 'inherit',
            }}
          />
          <input
            placeholder="Exclude"
            value={excludePattern}
            onChange={(e) => setExcludePattern(e.target.value)}
            style={{
              flex: 1, height: 24, background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--fg-primary)', fontSize: 11, padding: '0 6px', outline: 'none', fontFamily: 'inherit',
            }}
          />
        </div>

        {/* Results */}
        {debouncedQuery.trim() && (
          <>
            {totalResults > 0 && (
              <div style={{ fontSize: 11, color: 'var(--fg-secondary)', marginBottom: 4, padding: '2px 0' }}>
                {totalResults} result{totalResults !== 1 ? 's' : ''} in {totalFiles} file{totalFiles !== 1 ? 's' : ''}
              </div>
            )}

            {totalResults === 0 && debouncedQuery && (
              <div style={{ fontSize: 13, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 40 }}>
                No results found for &quot;{debouncedQuery}&quot;
              </div>
            )}

            {searchResults.map((result) => (
              <div key={result.path}>
                {/* File header */}
                <div
                  className="flex items-center"
                  style={{
                    height: 22, paddingLeft: 4, cursor: 'pointer', gap: 4,
                    background: 'transparent', transition: 'background 80ms',
                  }}
                  onClick={() => toggleExpanded(result.path)}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight-hover)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <span
                    className={`codicon ${expandedFiles.has(result.path) ? 'codicon-chevron-down' : 'codicon-chevron-right'}`}
                    style={{ fontSize: 12, color: 'var(--fg-secondary)', width: 12 }}
                  />
                  <span className={`codicon ${getFileIcon(result.name)}`} style={{ fontSize: 14, color: getFileIconColor(result.name) }} />
                  <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {result.path}
                  </span>
                  <span style={{
                    fontSize: 10, color: 'var(--fg-secondary)', background: 'var(--bg-quaternary)',
                    padding: '0 4px', borderRadius: 8, minWidth: 18, textAlign: 'center',
                  }}>
                    {result.matches.length}
                  </span>
                </div>

                {/* Match lines */}
                {expandedFiles.has(result.path) && result.matches.map((match, idx) => (
                  <div
                    key={idx}
                    className="flex items-center"
                    style={{
                      height: 20, paddingLeft: 28, paddingRight: 4, cursor: 'pointer',
                      transition: 'background 80ms',
                    }}
                    onClick={() => handleOpenFile(result.path, match.line)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight-hover)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <span style={{
                      fontSize: 11, color: 'var(--fg-muted)', width: 32, textAlign: 'right',
                      marginRight: 8, flexShrink: 0, fontVariantNumeric: 'tabular-nums',
                    }}>
                      {match.line}
                    </span>
                    <span style={{
                      fontSize: 12, color: 'var(--fg-secondary)', flex: 1, overflow: 'hidden',
                      textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono, monospace)',
                    }}>
                      <HighlightedText text={match.text} start={match.start} end={match.end} />
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </>
        )}

        {!debouncedQuery.trim() && (
          <div style={{ fontSize: 13, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 40 }}>
            Search for something
          </div>
        )}
      </div>
    </div>
  );
}

function HighlightedText({ text, start, end }: { text: string; start: number; end: number }) {
  const before = text.slice(0, start);
  const highlight = text.slice(start, end);
  const after = text.slice(end);

  return (
    <>
      {before}
      <span style={{ background: '#613214', color: '#FFF' }}>{highlight}</span>
      {after}
    </>
  );
}
