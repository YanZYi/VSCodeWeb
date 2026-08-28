/**
 * Live Server Extension - HTML preview in iframe
 */

export interface LiveServerState {
  isRunning: boolean;
  port: number;
  url: string;
  htmlContent: string;
  filePath: string | null;
  lastUpdated: number;
}

const DEFAULT_PORT = 5500;

let serverState: LiveServerState = {
  isRunning: false,
  port: DEFAULT_PORT,
  url: `http://localhost:${DEFAULT_PORT}`,
  htmlContent: '',
  filePath: null,
  lastUpdated: 0,
};

/**
 * Check if a file is an HTML file
 */
export function isHTMLFile(filePath: string): boolean {
  return filePath.endsWith('.html') || filePath.endsWith('.htm');
}

/**
 * Start the Live Server with given HTML content
 */
export function startLiveServer(filePath: string, htmlContent: string): LiveServerState {
  serverState = {
    isRunning: true,
    port: DEFAULT_PORT,
    url: `http://localhost:${DEFAULT_PORT}/${filePath.split('/').pop() || 'index.html'}`,
    htmlContent,
    filePath,
    lastUpdated: Date.now(),
  };
  return serverState;
}

/**
 * Stop the Live Server
 */
export function stopLiveServer(): LiveServerState {
  serverState = {
    ...serverState,
    isRunning: false,
    url: '',
    lastUpdated: Date.now(),
  };
  return serverState;
}

/**
 * Update the HTML content (e.g., on save)
 */
export function updateLiveServerContent(htmlContent: string): LiveServerState {
  serverState = {
    ...serverState,
    htmlContent,
    lastUpdated: Date.now(),
  };
  return serverState;
}

/**
 * Get current Live Server state
 */
export function getLiveServerState(): LiveServerState {
  return { ...serverState };
}

/**
 * Wrap HTML content for iframe preview with console capture
 */
export function wrapHTMLForPreview(
  htmlContent: string,
  _baseUrl: string
): string {
  const consoleCaptureScript = `
<script>
(function() {
  var originalLog = console.log;
  var originalError = console.error;
  var originalWarn = console.warn;
  console.log = function() {
    var args = Array.prototype.slice.call(arguments);
    originalLog.apply(console, args);
    window.parent.postMessage({ type: 'console-log', args: args.map(function(a) {
      return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a);
    }).join(' ') }, '*');
  };
  console.error = function() {
    var args = Array.prototype.slice.call(arguments);
    originalError.apply(console, args);
    window.parent.postMessage({ type: 'console-error', args: args.map(function(a) {
      return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a);
    }).join(' ') }, '*');
  };
  console.warn = function() {
    var args = Array.prototype.slice.call(arguments);
    originalWarn.apply(console, args);
    window.parent.postMessage({ type: 'console-warn', args: args.map(function(a) {
      return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a);
    }).join(' ') }, '*');
  };
  window.onerror = function(msg, url, line) {
    window.parent.postMessage({ type: 'console-error', args: msg + ' (line ' + line + ')' }, '*');
  };
})();
</script>`;

  // Inject console capture before closing </head> or at the start
  if (htmlContent.includes('</head>')) {
    return htmlContent.replace('</head>', consoleCaptureScript + '\n</head>');
  } else if (htmlContent.includes('<html>')) {
    return htmlContent.replace('<html>', '<html>\n<head>' + consoleCaptureScript + '\n</head>');
  } else {
    return `<!DOCTYPE html>\n<html>\n<head>${consoleCaptureScript}\n<meta charset="UTF-8">\n</head>\n<body>\n${htmlContent}\n</body>\n</html>`;
  }
}

/**
 * Extract CSS and JS errors from HTML content (mock linting)
 */
export function extractPreviewIssues(htmlContent: string): {
  type: 'css' | 'js';
  message: string;
  line: number;
}[] {
  const issues: { type: 'css' | 'js'; message: string; line: number }[] = [];
  const lines = htmlContent.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    // Check for common CSS issues
    if (line.includes('style=')) {
      const styleMatch = line.match(/style="([^"]*)"/);
      if (styleMatch) {
        const value = styleMatch[1];
        if (!value.includes(':') && value.trim()) {
          issues.push({ type: 'css', message: `Invalid inline style: "${value}"`, line: lineNum });
        }
      }
    }

    // Check for unclosed tags (simple heuristic)
    const voidElements = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr'];
    const tagMatch = line.match(/<(\w+)(?!.*\/>).*?>/g);
    if (tagMatch) {
      for (const tag of tagMatch) {
        const tagName = tag.match(/<(\w+)/)?.[1];
        if (tagName && !voidElements.includes(tagName) && !line.includes(`</${tagName}>`)) {
          // Might be unclosed - only flag if on same line
          if (!htmlContent.split('\n').some((l) => l.includes(`</${tagName}>`))) {
            issues.push({ type: 'js', message: `Possible unclosed <${tagName}> tag`, line: lineNum });
          }
        }
      }
    }
  }

  return issues;
}
