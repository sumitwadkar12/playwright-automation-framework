import * as fs from 'fs';
import * as path from 'path';
import { Page } from '@playwright/test';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4,
}

export interface LoggerConfig {
  level?: LogLevel;
  logToFile?: boolean;
  logToConsole?: boolean;
  logDir?: string;
  screenshotDir?: string;
  reportDir?: string;
  maxFileSize?: number;
  maxFiles?: number;
  dateFormat?: string;
  includeTimestamp?: boolean;
  includeLevel?: boolean;
  colorize?: boolean;
  flushInterval?: number;
}

interface LogEntry {
  level: LogLevel;
  levelName: string;
  message: string;
  data?: any;
  timestamp: Date;
  screenshotPath?: string;
}

interface TestResult {
  testName: string;
  status: 'PASSED' | 'FAILED' | 'SKIPPED';
  startTime: Date;
  endTime?: Date;
  duration?: number;
  steps: LogEntry[];
  screenshots: string[];
  errors: LogEntry[];
}

class LogQueue {
  private queue: LogEntry[] = [];
  private processing = false;
  private writeCallback: (entry: LogEntry) => void;

  constructor(writeCallback: (entry: LogEntry) => void) {
    this.writeCallback = writeCallback;
  }

  enqueue(entry: LogEntry): void {
    this.queue.push(entry);
    if (!this.processing) {
      this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;
    while (this.queue.length > 0) {
      const entry = this.queue.shift();
      if (entry) {
        try {
          this.writeCallback(entry);
        } catch (error) {
          console.error('Error processing log entry:', error);
        }
      }
    }
    this.processing = false;
  }

  async flush(): Promise<void> {
    return new Promise((resolve) => {
      const checkQueue = () => {
        if (this.queue.length === 0 && !this.processing) {
          resolve();
        } else {
          setTimeout(checkQueue, 10);
        }
      };
      checkQueue();
    });
  }

  size(): number {
    return this.queue.length;
  }

  clear(): void {
    this.queue = [];
  }
}

class Logger {
  private level: LogLevel;
  private logToFile: boolean;
  private logToConsole: boolean;
  private logDir: string;
  private screenshotDir: string;
  private reportDir: string;
  private maxFileSize: number;
  private maxFiles: number;
  private includeTimestamp: boolean;
  private includeLevel: boolean;
  private colorize: boolean;
  private currentLogFile: string;
  private logQueue: LogQueue;
  private flushInterval: number;
  private flushTimer?: NodeJS.Timeout;
  private currentPage?: Page;
  private screenshotCounter: number = 0;
  private testResults: TestResult[] = [];
  private currentTest?: TestResult;
  private folderName: string;

  private readonly colors = {
    DEBUG: '\x1b[36m',
    INFO: '\x1b[32m',
    WARN: '\x1b[33m',
    ERROR: '\x1b[31m',
    FATAL: '\x1b[35m',
    RESET: '\x1b[0m',
  };

  constructor(config: LoggerConfig = {}) {
    this.folderName = generateFolderString();
    this.level = config.level ?? LogLevel.INFO;
    this.logToFile = config.logToFile ?? true;
    this.logToConsole = config.logToConsole ?? true;
    this.logDir = config.logDir ?? path.join(process.cwd(), `suite-reports/Log_${this.folderName}/logs`);
    this.screenshotDir = config.screenshotDir ?? path.join(process.cwd(), `suite-reports/Log_${this.folderName}/screenshots`);
    this.reportDir = config.reportDir ?? path.join(process.cwd(), `suite-reports/Log_${this.folderName}`);
    this.maxFileSize = config.maxFileSize ?? 10 * 1024 * 1024;
    this.maxFiles = config.maxFiles ?? 5;
    this.includeTimestamp = config.includeTimestamp ?? true;
    this.includeLevel = config.includeLevel ?? true;
    this.colorize = config.colorize ?? true;
    this.flushInterval = config.flushInterval ?? 100;
    this.currentLogFile = '';
    this.logQueue = new LogQueue((entry) => this.processLogEntry(entry));

    if (this.logToFile) {
      this.ensureLogDirectory();
      this.currentLogFile = this.generateLogFileName();
    }

    this.ensureScreenshotDirectory();
    this.ensureReportDirectory();
    this.startPeriodicFlush();
    this.setupExitHandlers();
  }

  private ensureLogDirectory(): void {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private ensureScreenshotDirectory(): void {
    if (!fs.existsSync(this.screenshotDir)) {
      fs.mkdirSync(this.screenshotDir, { recursive: true });
    }
  }

  private ensureReportDirectory(): void {
    if (!fs.existsSync(this.reportDir)) {
      fs.mkdirSync(this.reportDir, { recursive: true });
    }
  }

  private generateLogFileName(): string {
    const date = new Date().toISOString().split('T')[0];
    const timestamp = new Date().getTime();
    return path.join(this.logDir, `test-${date}-${timestamp}.log`);
  }

  private generateScreenshotFileName(prefix: string = 'screenshot'): string {
    const date = new Date().toISOString().split('T')[0];
    const timestamp = new Date().getTime();
    this.screenshotCounter++;
    return path.join(this.screenshotDir, `${prefix}-${date}-${timestamp}-${this.screenshotCounter}.png`);
  }

  private getTimestamp(date: Date): string {
    return date.toISOString();
  }

  private formatMessage(entry: LogEntry): string {
    let formatted = '';
    if (this.includeTimestamp) {
      formatted += `[${this.getTimestamp(entry.timestamp)}] `;
    }
    if (this.includeLevel) {
      formatted += `[${entry.levelName}] `;
    }
    formatted += entry.message;

    if (entry.screenshotPath) {
      formatted += `\n📸 Screenshot: ${entry.screenshotPath}`;
    }

    if (entry.data !== undefined) {
      if (typeof entry.data === 'object') {
        formatted += `\n${JSON.stringify(entry.data, null, 2)}`;
      } else {
        formatted += ` ${entry.data}`;
      }
    }
    return formatted;
  }

  private colorizeMessage(level: string, message: string): string {
    if (!this.colorize) return message;
    const color = this.colors[level as keyof typeof this.colors] || '';
    return `${color}${message}${this.colors.RESET}`;
  }

  private writeToFile(message: string): void {
    if (!this.logToFile) return;
    try {
      if (fs.existsSync(this.currentLogFile)) {
        const stats = fs.statSync(this.currentLogFile);
        if (stats.size >= this.maxFileSize) {
          this.rotateLogFiles();
        }
      }
      fs.appendFileSync(this.currentLogFile, message + '\n', 'utf8');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  private rotateLogFiles(): void {
    const logFiles = fs
      .readdirSync(this.logDir)
      .filter((file) => file.startsWith('test-') && file.endsWith('.log'))
      .map((file) => ({
        name: file,
        path: path.join(this.logDir, file),
        time: fs.statSync(path.join(this.logDir, file)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);

    if (logFiles.length >= this.maxFiles) {
      const filesToDelete = logFiles.slice(this.maxFiles - 1);
      filesToDelete.forEach((file) => {
        try {
          fs.unlinkSync(file.path);
        } catch (error) {
          console.error(`Failed to delete old log file ${file.name}:`, error);
        }
      });
    }
    this.currentLogFile = this.generateLogFileName();
  }

  private processLogEntry(entry: LogEntry): void {
    const formattedMessage = this.formatMessage(entry);
    if (this.logToConsole) {
      const colorizedMessage = this.colorizeMessage(entry.levelName, formattedMessage);
      console.log(colorizedMessage);
    }
    if (this.logToFile) {
      this.writeToFile(formattedMessage);
    }

    // Track test data for HTML report
    if (this.currentTest) {
      if (entry.message.includes('STEP:')) {
        this.currentTest.steps.push(entry);
      }
      if (entry.screenshotPath) {
        this.currentTest.screenshots.push(entry.screenshotPath);
      }
      if (entry.level >= LogLevel.ERROR) {
        this.currentTest.errors.push(entry);
      }
    }
  }

  private async captureScreenshot(prefix: string = 'screenshot'): Promise<string | null> {
    if (!this.currentPage) {
      console.warn('No page instance set. Call setPage(page) before taking screenshots.');
      return null;
    }

    try {
      const screenshotPath = this.generateScreenshotFileName(prefix);
      await this.currentPage.screenshot({ path: screenshotPath, fullPage: true });
      return screenshotPath;
    } catch (error) {
      console.error('Failed to capture screenshot:', error);
      return null;
    }
  }

  private async log(
    level: LogLevel,
    levelName: string,
    message: string,
    captureScreenshot: boolean = false
  ): Promise<void> {
    if (level < this.level) return;

    let screenshotPath: string | undefined;

    if (captureScreenshot) {
      const path = await this.captureScreenshot(levelName.toLowerCase());
      screenshotPath = path || undefined;
    }

    const entry: LogEntry = {
      level,
      levelName,
      message,
      timestamp: new Date(),
      screenshotPath,
    };

    this.logQueue.enqueue(entry);
  }

  private startPeriodicFlush(): void {
    this.flushTimer = setInterval(() => {
    }, this.flushInterval);
  }

  private setupExitHandlers(): void {
    const exitHandler = async (signal: string) => {
      await this.flush();
      await this.generateHTMLReport();
      if (this.flushTimer) {
        clearInterval(this.flushTimer);
      }
    };
    process.on('exit', () => exitHandler('exit'));
    process.on('SIGINT', () => exitHandler('SIGINT').then(() => process.exit(0)));
    process.on('SIGTERM', () => exitHandler('SIGTERM').then(() => process.exit(0)));
    process.on('uncaughtException', (error) => {
      this.fatal('Uncaught Exception', true);
      exitHandler('uncaughtException').then(() => process.exit(1));
    });
  }

  private generateHTMLReport(): void {
    const reportPath = path.join(this.reportDir, 'test-report.html');
    const html = this.buildHTMLReport();
    
    try {
      fs.writeFileSync(reportPath, html, 'utf8');
      console.log(`\n✅ HTML Report generated: ${reportPath}`);
    } catch (error) {
      console.error('Failed to generate HTML report:', error);
    }
  }

  private buildHTMLReport(): string {
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(t => t.status === 'PASSED').length;
    const failedTests = this.testResults.filter(t => t.status === 'FAILED').length;
    const skippedTests = this.testResults.filter(t => t.status === 'SKIPPED').length;
    const passRate = totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(2) : '0.00';

    const testRows = this.testResults.map((test, index) => {
      const statusClass = test.status.toLowerCase();
      const statusEmoji = test.status === 'PASSED' ? '✅' : test.status === 'FAILED' ? '❌' : '⏭️';
      const duration = test.duration ? `${(test.duration / 1000).toFixed(2)}s` : 'N/A';
      
      return `
        <tr class="test-row ${statusClass}" onclick="toggleDetails('test-${index}')">
          <td>${statusEmoji} ${test.testName}</td>
          <td><span class="status-badge ${statusClass}">${test.status}</span></td>
          <td>${duration}</td>
          <td>${test.startTime.toLocaleString()}</td>
          <td class="expand-icon">▼</td>
        </tr>
        <tr id="test-${index}" class="test-details" style="display: none;">
          <td colspan="5">
            <div class="details-container">
              ${this.generateTestDetails(test)}
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Execution Report</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            min-height: 100vh;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
        }

        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }

        .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
        }

        .header .subtitle {
            font-size: 1.1em;
            opacity: 0.9;
        }

        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px 40px;
            background: #f8f9fa;
        }

        .stat-card {
            background: white;
            padding: 25px;
            border-radius: 15px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            text-align: center;
            transition: transform 0.3s ease;
        }

        .stat-card:hover {
            transform: translateY(-5px);
        }

        .stat-card .number {
            font-size: 2.5em;
            font-weight: bold;
            margin-bottom: 10px;
        }

        .stat-card .label {
            color: #6c757d;
            font-size: 0.9em;
            text-transform: uppercase;
            letter-spacing: 1px;
        }

        .stat-card.total .number { color: #667eea; }
        .stat-card.passed .number { color: #10b981; }
        .stat-card.failed .number { color: #ef4444; }
        .stat-card.skipped .number { color: #f59e0b; }

        .progress-bar {
            margin: 30px 40px;
            background: #e5e7eb;
            height: 30px;
            border-radius: 15px;
            overflow: hidden;
            position: relative;
        }

        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #10b981 0%, #059669 100%);
            transition: width 1s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
        }

        .tests-table {
            margin: 20px 40px 40px 40px;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }

        thead {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }

        th {
            padding: 15px;
            text-align: left;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 0.85em;
            letter-spacing: 1px;
        }

        .test-row {
            cursor: pointer;
            transition: background 0.2s ease;
        }

        .test-row:hover {
            background: #f3f4f6;
        }

        .test-row td {
            padding: 15px;
            border-bottom: 1px solid #e5e7eb;
        }

        .status-badge {
            padding: 5px 15px;
            border-radius: 20px;
            font-size: 0.85em;
            font-weight: 600;
            text-transform: uppercase;
        }

        .status-badge.passed {
            background: #d1fae5;
            color: #065f46;
        }

        .status-badge.failed {
            background: #fee2e2;
            color: #991b1b;
        }

        .status-badge.skipped {
            background: #fef3c7;
            color: #92400e;
        }

        .expand-icon {
            text-align: center;
            font-weight: bold;
            color: #667eea;
        }

        .test-details {
            background: #f9fafb;
        }

        .details-container {
            padding: 30px;
        }

        .section {
            margin-bottom: 25px;
        }

        .section-title {
            font-size: 1.2em;
            font-weight: 600;
            color: #667eea;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .step-item, .error-item {
            background: white;
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 10px;
            border-left: 4px solid #667eea;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }

        .error-item {
            border-left-color: #ef4444;
            background: #fef2f2;
        }

        .timestamp {
            font-size: 0.85em;
            color: #6c757d;
            margin-bottom: 5px;
        }

        .screenshots {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
            gap: 15px;
            margin-top: 10px;
        }

        .screenshot-card {
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            transition: transform 0.3s ease;
        }

        .screenshot-card:hover {
            transform: scale(1.05);
        }

        .screenshot-card img {
            width: 100%;
            height: 200px;
            object-fit: cover;
            cursor: pointer;
        }

        .screenshot-card .caption {
            padding: 10px;
            text-align: center;
            font-size: 0.9em;
            color: #6c757d;
        }

        .footer {
            background: #1f2937;
            color: white;
            text-align: center;
            padding: 20px;
            font-size: 0.9em;
        }

        @media (max-width: 768px) {
            .stats {
                grid-template-columns: 1fr;
            }
            
            .screenshots {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎭 Test Execution Report</h1>
            <p class="subtitle">Process ID: ${process.pid} | Generated: ${new Date().toLocaleString()}</p>
        </div>

        <div class="stats">
            <div class="stat-card total">
                <div class="number">${totalTests}</div>
                <div class="label">Total Tests</div>
            </div>
            <div class="stat-card passed">
                <div class="number">${passedTests}</div>
                <div class="label">Passed</div>
            </div>
            <div class="stat-card failed">
                <div class="number">${failedTests}</div>
                <div class="label">Failed</div>
            </div>
            <div class="stat-card skipped">
                <div class="number">${skippedTests}</div>
                <div class="label">Skipped</div>
            </div>
        </div>

        <div class="progress-bar">
            <div class="progress-fill" style="width: ${passRate}%">
                ${passRate}% Pass Rate
            </div>
        </div>

        <div class="tests-table">
            <table>
                <thead>
                    <tr>
                        <th>Test Name</th>
                        <th>Status</th>
                        <th>Duration</th>
                        <th>Start Time</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    ${testRows}
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p>Generated by Playwright Test Framework | Folder: Log_${this.folderName}</p>
        </div>
    </div>

    <script>
        function toggleDetails(id) {
            const element = document.getElementById(id);
            const isVisible = element.style.display !== 'none';
            element.style.display = isVisible ? 'none' : 'table-row';
        }

        function viewScreenshot(path) {
            window.open(path, '_blank');
        }
    </script>
</body>
</html>`;
  }

  private generateTestDetails(test: TestResult): string {
    let html = '';

    // Steps section
    if (test.steps.length > 0) {
      html += `
        <div class="section">
          <div class="section-title">📋 Test Steps</div>
          ${test.steps.map(step => `
            <div class="step-item">
              <div class="timestamp">${step.timestamp.toLocaleTimeString()}</div>
              <div>${step.message}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Errors section
    if (test.errors.length > 0) {
      html += `
        <div class="section">
          <div class="section-title">❌ Errors</div>
          ${test.errors.map(error => `
            <div class="error-item">
              <div class="timestamp">${error.timestamp.toLocaleTimeString()}</div>
              <div><strong>${error.message}</strong></div>
              ${error.data ? `<pre>${JSON.stringify(error.data, null, 2)}</pre>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }

    // Screenshots section
    if (test.screenshots.length > 0) {
      html += `
        <div class="section">
          <div class="section-title">📸 Screenshots</div>
          <div class="screenshots">
            ${test.screenshots.map((screenshot, idx) => {
              const relativePath = path.relative(this.reportDir, screenshot);
              const fileName = path.basename(screenshot);
              return `
                <div class="screenshot-card">
                  <img src="${relativePath}" alt="Screenshot ${idx + 1}" onclick="viewScreenshot('${relativePath}')">
                  <div class="caption">${fileName}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    return html || '<p>No additional details available.</p>';
  }

  public setPage(page: Page): void {
    this.currentPage = page;
  }

  public async flush(): Promise<void> {
    await this.logQueue.flush();
  }

  public debug(message: string, captureScreenshot: boolean = false): void {
    this.log(LogLevel.DEBUG, 'DEBUG', message, captureScreenshot);
  }

  public info(message: string, captureScreenshot: boolean = false): void {
    this.log(LogLevel.INFO, 'INFO', message, captureScreenshot);
  }

  public warn(message: string, captureScreenshot: boolean = false): void {
    this.log(LogLevel.WARN, 'WARN', message, captureScreenshot);
  }

  public error(message: string, captureScreenshot: boolean = false): void {
    this.log(LogLevel.ERROR, 'ERROR', message, captureScreenshot);
  }

  public fatal(message: string, captureScreenshot: boolean = false): void {
    this.log(LogLevel.FATAL, 'FATAL', message, captureScreenshot);
  }

  public step(stepName: string, captureScreenshot: boolean = false): void {
    this.info(`STEP: ${stepName}`, captureScreenshot);
  }

  public testStart(testName: string, captureScreenshot: boolean = false): void {
    this.screenshotCounter = 0;
    
    // Create new test result
    this.currentTest = {
      testName,
      status: 'PASSED', // Default, will be updated on testEnd
      startTime: new Date(),
      steps: [],
      screenshots: [],
      errors: []
    };
    
    this.info(`\n${'='.repeat(80)}\n▶️  TEST STARTED: ${testName}\n${'='.repeat(80)}`, captureScreenshot);
  }

  public testEnd(testName: string, status: 'PASSED' | 'FAILED' | 'SKIPPED', captureScreenshot: boolean = false): void {
    const emoji = status === 'PASSED' ? '✅' : status === 'FAILED' ? '❌' : '⏭️';
    
    // Update current test result
    if (this.currentTest) {
      this.currentTest.status = status;
      this.currentTest.endTime = new Date();
      this.currentTest.duration = this.currentTest.endTime.getTime() - this.currentTest.startTime.getTime();
      this.testResults.push(this.currentTest);
      this.currentTest = undefined;
    }
    
    this.info(`${emoji} TEST ${status}: ${testName}\n${'='.repeat(80)}\n`, captureScreenshot);
  }

  public async screenshot(screenshotName: string = 'manual'): Promise<void> {
    const screenshotPath = await this.captureScreenshot(screenshotName);
    if (screenshotPath) {
      this.info(`Screenshot captured: ${screenshotName}`, false);
    }
  }

  public setLevel(level: LogLevel): void {
    this.level = level;
  }

  public getCurrentLogFile(): string {
    return this.currentLogFile;
  }

  public getScreenshotDir(): string {
    return this.screenshotDir;
  }

  public getReportPath(): string {
    return path.join(this.reportDir, 'test-report.html');
  }

  public getQueueSize(): number {
    return this.logQueue.size();
  }

  public async clearLogs(): Promise<void> {
    await this.flush();
    if (!this.logToFile) return;
    try {
      const logFiles = fs
        .readdirSync(this.logDir)
        .filter((file) => file.startsWith('test-') && file.endsWith('.log'));
      logFiles.forEach((file) => {
        fs.unlinkSync(path.join(this.logDir, file));
      });
      this.currentLogFile = this.generateLogFileName();
      this.info('Log files cleared');
    } catch (error) {
      console.error('Failed to clear log files:', error);
    }
  }

  public async clearScreenshots(): Promise<void> {
    try {
      const screenshots = fs
        .readdirSync(this.screenshotDir)
        .filter((file) => file.endsWith('.png'));
      screenshots.forEach((file) => {
        fs.unlinkSync(path.join(this.screenshotDir, file));
      });
      this.info('Screenshots cleared');
    } catch (error) {
      console.error('Failed to clear screenshots:', error);
    }
  }

  public async destroy(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    await this.flush();
    await this.generateHTMLReport();
    this.logQueue.clear();
  }
}

let loggerInstance: Logger | null = null;

export function getLogger(config?: LoggerConfig): Logger {
  if (!loggerInstance) {
    loggerInstance = new Logger(config);
  }
  return loggerInstance;
}

export async function resetLogger(): Promise<void> {
  if (loggerInstance) {
    await loggerInstance.flush();
    await loggerInstance.destroy();
    loggerInstance = null;
  }
}

function generateFolderString(): string {
  const processId = process.pid;
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}_${processId}`;
}

export default Logger;